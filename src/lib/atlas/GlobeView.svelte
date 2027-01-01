<script lang="ts">
  /*
   * The globe on screen: the canvas, its labels and the buttons that move it. It is told what to show and reports what
   * the person picked; it decides nothing. Three.js loads on demand; when it cannot draw, the parent says so and the
   * tables still answer.
   */
  import { onMount } from "svelte";
  import { readChartTheme } from "../charts/chartTheme";
  import { painted } from "../theme/painted.svelte";
  import { t } from "../i18n/runtime";
  import {
    GLOW,
    HOVER,
    MARK_EDGE,
    overlayColours,
    SEA_DEEP,
    SEA_SHALLOW,
    STAR,
    viewColours,
  } from "./colours";
  import {
    loadPictures,
    meanBrightness,
    resample,
    scatterSprites,
    stackLayers,
    tileLayers,
    type Pictures,
  } from "./art";
  import type { CameraPlace, GlobeScene } from "./globeScene";
  import { lineStyles, type LayerLines } from "./layers";
  import {
    placeLabels,
    regionLook,
    type LabelCandidate,
    type PlacedLabel,
  } from "./labels";
  import { buildRibbons } from "./paths";
  import { decodeArray, seaDepths } from "./planet";
  import {
    drawsSeas,
    elevationOf,
    placeMarkScale,
    placeMarks,
    waterTiles,
    type Atlas,
  } from "./presentation";
  import { thisPage } from "../shell/thisPage.svelte";

  const { inFront, whileShown } = thisPage();

  type Props = {
    atlas: Atlas;
    /** Lines added plugins put on it (0.140.0); they come and go while the globe is drawn. */
    lines?: LayerLines[];
    view: string;
    overlay: string | null;
    shown: Record<string, boolean>;
    selected: number | null;
    focus: { tile: number; request: number } | null;
    onselect: (tile: number) => void;
    onfailed: () => void;
  };

  let {
    atlas,
    lines: addedLines = [],
    view,
    overlay,
    shown,
    selected,
    focus,
    onselect,
    onfailed,
  }: Props = $props();

  const TEXTURE_WIDTH = 2048;
  const LINE_COLOURS = { river: "#5fa8e8", road: "#d9c38f" };
  const LABEL_LIMIT = 60;
  const PLACE_LABEL_RISE_PX = 14;
  const ALL_PLACES_FROM_PX = 5;
  const REGION_FROM_PX = 50;
  const REGION_UNTIL_PX = 900;
  /** How far above the ground rivers and roads lie, in planet radii: roads over rivers, as the game draws them. */
  const LIFT = { river: 0.0004, road: 0.0006 };
  /** What a plugin put on it lies over both. */
  const ADDED_LIFT = 0.0008;
  const ADDED_ORDER = 40;
  /** Noise seeds: the game's own first seed for each, so they bend apart from each other. */
  const SEEDS = { river: 84905524, road: 74173887 };

  /** Pictures are resampled to this size to share one texture array (agent choice, 0.128.0). */
  const PICTURE_SIZE = 256;
  /** Hills lie just above the ground and under rivers and roads, as the game draws them. */
  const SPRITE_LIFT = 0.0002;

  let canvas = $state<HTMLCanvasElement | null>(null);
  let marks: HTMLCanvasElement;
  /** The game's pictures once they arrive (0.128.0); until then the globe is drawn in plain colours. */
  let pictures = $state.raw<Pictures>(new Map());
  const tinted = new Map<string, HTMLCanvasElement | null>();
  let frame: HTMLDivElement;
  let scene = $state.raw<GlobeScene | null>(null);
  let labels = $state<PlacedLabel[]>([]);
  let ready = $state(false);
  const colourCache = new Map<string, Uint8Array>();
  const viewLayer = $derived(
    atlas.globe.layers.find((layer) => layer.key === view) ?? null,
  );

  function coloursFor(key: string, asOverlay: boolean): Uint8Array | null {
    const cached = colourCache.get(key);
    if (cached) return cached;
    const layer = atlas.globe.layers.find((l) => l.key === key);
    const values = atlas.values.get(key);
    if (!layer || !values) return null;
    const made = asOverlay
      ? overlayColours(layer, values, TEXTURE_WIDTH)
      : viewColours(layer, values, TEXTURE_WIDTH);
    colourCache.set(key, made);
    return made;
  }

  /** Recomputes the labels after each drawing: places, and region names at a size that suits the zoom. */
  function relabel() {
    const drawn = scene;
    if (!drawn || !canvas) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const tilePixels = drawn.tilePixels;
    const roles = readChartTheme().roles;
    const candidates: LabelCandidate[] = [];
    if (shown.places) {
      const p = atlas.planet.positions;
      atlas.globe.places.forEach((place, index) => {
        const important = place.priority >= 30 || place.tile === selected;
        if (!important && tilePixels < ALL_PLACES_FROM_PX) return;
        const at = drawn.project(
          p[place.tile * 3],
          p[place.tile * 3 + 1],
          p[place.tile * 3 + 2],
        );
        if (!at.facing) return;
        candidates.push({
          key: `place-${index}`,
          text: place.label,
          x: at.x,
          y: at.y - PLACE_LABEL_RISE_PX,
          priority: place.priority + (place.tile === selected ? 100 : 0),
          kind: "place",
          colour: roles[place.role],
        });
      });
    }
    if (shown.regions) {
      atlas.globe.labels.forEach((label, index) => {
        const across = label.size * tilePixels;
        if (across < REGION_FROM_PX || across > REGION_UNTIL_PX) return;
        const [x, y, z] = label.position;
        const at = drawn.project(x, y, z);
        if (!at.facing) return;
        candidates.push({
          key: `region-${index}`,
          text: label.label,
          x: at.x,
          y: at.y,
          priority: -1,
          kind: "region",
          ...regionLook(across, REGION_FROM_PX, REGION_UNTIL_PX),
        });
      });
    }
    labels = placeLabels(candidates, width, height, LABEL_LIMIT);
    drawPlaces(drawn, width, height, roles);
  }

  /**
   * Every place as a mark over the globe, as the game draws its icons far out: its own colour, ringed by how its
   * faction stands with you. The most important are drawn last, on top.
   */
  function drawPlaces(
    drawn: GlobeScene,
    width: number,
    height: number,
    roles: Record<string, string>,
  ) {
    const ratio = window.devicePixelRatio || 1;
    const wide = Math.round(width * ratio);
    const high = Math.round(height * ratio);
    if (marks.width !== wide) marks.width = wide;
    if (marks.height !== high) marks.height = high;
    const context = marks.getContext("2d");
    if (!context) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    if (!(shown.places ?? true)) return;
    const p = atlas.planet.positions;
    const scale = placeMarkScale(drawn.tilePixels);
    for (const mark of placeMarks(atlas.globe.places, roles, selected, scale)) {
      const at = drawn.project(
        p[mark.tile * 3],
        p[mark.tile * 3 + 1],
        p[mark.tile * 3 + 2],
      );
      if (!at.facing) continue;
      const icon = mark.icon ? tintedIcon(mark.icon, mark.fill) : null;
      context.beginPath();
      context.arc(at.x, at.y, mark.radius, 0, Math.PI * 2);
      if (icon) {
        // The game's icon in its own colour, inside the ring of how it stands with you.
        const side = mark.radius * 2.6;
        context.drawImage(icon, at.x - side / 2, at.y - side / 2, side, side);
        context.beginPath();
        context.arc(at.x, at.y, mark.radius * 1.5, 0, Math.PI * 2);
      } else {
        context.fillStyle = mark.fill;
        context.fill();
      }
      context.lineWidth = 2.5;
      context.strokeStyle = mark.ring;
      context.stroke();
      context.beginPath();
      context.arc(
        at.x,
        at.y,
        (icon ? mark.radius * 1.5 : mark.radius) + 1.6,
        0,
        Math.PI * 2,
      );
      context.lineWidth = 1;
      context.strokeStyle = MARK_EDGE;
      context.stroke();
    }
  }

  /** A game icon tinted as the game tints it (its white multiplied by the colour), kept once made. */
  function tintedIcon(path: string, colour: string): HTMLCanvasElement | null {
    const key = `${path}|${colour}`;
    if (tinted.has(key)) return tinted.get(key)!;
    const picture = pictures.get(path);
    if (!picture) return null;
    const base = document.createElement("canvas");
    base.width = picture.width;
    base.height = picture.height;
    const made = document.createElement("canvas");
    made.width = picture.width;
    made.height = picture.height;
    const baseContext = base.getContext("2d");
    const context = made.getContext("2d");
    if (!baseContext || !context) {
      tinted.set(key, null);
      return null;
    }
    baseContext.putImageData(
      new ImageData(
        new Uint8ClampedArray(picture.pixels),
        picture.width,
        picture.height,
      ),
      0,
      0,
    );
    context.drawImage(base, 0, 0);
    context.globalCompositeOperation = "multiply";
    context.fillStyle = colour;
    context.fillRect(0, 0, made.width, made.height);
    context.globalCompositeOperation = "destination-in";
    context.drawImage(base, 0, 0);
    tinted.set(key, made);
    return made;
  }

  /** The game's pictures on the globe, once they have loaded: biome textures, the land's large-scale texture, sprites. */
  function drawPictures(made: GlobeScene, found: Pictures) {
    const biome = atlas.globe.layers.find(
      (layer) =>
        layer.kind === "categories" &&
        layer.categories.some((category) => category.texture),
    );
    if (biome) {
      const layers = stackLayers(
        biome.categories.map((category) => category.texture ?? ""),
        found,
        PICTURE_SIZE,
      );
      const surfacePath = atlas.globe.light?.surface ?? "";
      const surface = surfacePath ? found.get(surfacePath) : undefined;
      made.setTextures(
        layers,
        tileLayers(
          biome,
          atlas.values.get(biome.key)!,
          layers.layerOf,
          TEXTURE_WIDTH,
        ),
        surface
          ? {
              pixels: resample(surface, PICTURE_SIZE),
              size: PICTURE_SIZE,
              mean: meanBrightness(surface),
            }
          : null,
      );
    }
    for (const sprites of atlas.globe.sprites ?? []) {
      const values = atlas.values.get(sprites.layer);
      if (!values) continue;
      const sheets = stackLayers(sprites.textures, found, PICTURE_SIZE);
      if (sheets.layerOf.every((layer) => layer < 0)) continue;
      made.setSprites(
        sprites.key,
        scatterSprites(
          atlas.planet,
          sprites,
          values,
          sheets.layerOf,
          SPRITE_LIFT,
        ),
        sheets,
      );
    }
  }

  function linesOf(key: string) {
    const lines = atlas.globe.lines.find((l) => l.key === key)!;
    const pairs = decodeArray(lines.pairs);
    const widths = decodeArray(lines.widths) as Uint8Array;
    const p = atlas.planet.positions;
    const segments = new Float32Array(pairs.length * 3);
    for (let i = 0; i < pairs.length; i++)
      segments.set(p.subarray(pairs[i] * 3, pairs[i] * 3 + 3), i * 3);
    return { key, segments, widths, colour: LINE_COLOURS[lines.style] };
  }

  /** Rivers and roads as the game's ribbons when the kit styles them; as plain lines for an older kit. */
  function drawLines(made: GlobeScene) {
    const water = waterTiles(atlas);
    atlas.globe.lines.forEach((lines, order) => {
      if (!lines.styles?.length) return made.setLines(linesOf(lines.key));
      made.setRibbons(
        lines.key,
        buildRibbons({
          planet: atlas.planet,
          pairs: decodeArray(lines.pairs),
          kinds: lines.kinds ? decodeArray(lines.kinds) : null,
          styles: lines.styles,
          water,
          lift: LIFT[lines.style],
          seed: SEEDS[lines.style],
        }),
        lines.style === "road" ? 10 + order : order,
      );
    });
  }

  /** What the globe takes from the theme: what it is drawn on, and the chosen place's edge. */
  function themeColours(): [string, string] {
    const style = getComputedStyle(document.documentElement);
    const colour = (name: string) =>
      style.getPropertyValue(`--colour-${name}`).trim();
    return [colour("canvas") || "#150a1f", colour("accent") || "#f2a93b"];
  }

  // The scene is the heaviest thing the window holds: a hidden page gives it up, and it is drawn again on return, seen from where
  // it was left. Its canvas goes with it, since a canvas keeps the graphics it was first given.
  let seenFrom: CameraPlace | null = null;
  whileShown(() => {
    let cancelled = false;
    let made: GlobeScene | null = null;
    const drawnOn = canvas;
    const observer = new ResizeObserver(() =>
      made?.resize(frame.clientWidth, frame.clientHeight),
    );
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    import("./globeScene")
      .then(({ GlobeScene }) => {
        if (cancelled || !drawnOn) return;
        const [background, selection] = themeColours();
        const base = coloursFor(view, false);
        if (!base) throw new Error("no view to draw");
        made = new GlobeScene(drawnOn, atlas.planet, base, {
          background,
          glow: GLOW,
          selection,
          hover: HOVER,
          seaShallow: SEA_SHALLOW,
          seaDeep: SEA_DEEP,
          star: STAR,
          mirrored: atlas.globe.handedness === "left",
          reducedMotion: motion.matches,
          onPick: (tile) => onselect(tile),
          onChange: relabel,
        });
        drawLines(made);
        made.setSea(
          seaDepths(atlas.planet, elevationOf(atlas), waterTiles(atlas)),
          drawsSeas(viewLayer),
        );
        made.setSun(atlas.globe.light?.sun ?? null, shown.daynight ?? false);
        made.resize(frame.clientWidth, frame.clientHeight);
        if (seenFrom) made.lookFrom(seenFrom);
        observer.observe(frame);
        scene = made;
        const textures = atlas.globe.textures ?? {};
        if (Object.keys(textures).length)
          loadPictures(textures).then((found) => {
            if (cancelled || !made) return;
            pictures = found;
            tinted.clear();
            drawPictures(made, found);
          });
        ready = true;
      })
      .catch(() => {
        if (!cancelled) onfailed();
      });
    return () => {
      cancelled = true;
      observer.disconnect();
      seenFrom = made?.lookedFrom() ?? seenFrom;
      made?.dispose();
      scene = null;
      ready = false;
    };
  });

  $effect(() => {
    const colours = coloursFor(view, false);
    if (scene && colours) scene.setBase(colours);
    scene?.setSea(null, drawsSeas(viewLayer));
  });

  // The theme may change while the globe is on screen (0.254.0).
  $effect(() => {
    void painted();
    const [background, selection] = themeColours();
    scene?.setTheme(background, selection);
  });

  // The game's look belongs to the biome view: its textures and hills, as long as the person shows them.
  $effect(() => {
    if (!scene) return;
    const gameView = drawsSeas(viewLayer);
    scene.setTexturesShown(gameView && (shown.textures ?? true));
    for (const sprites of atlas.globe.sprites ?? [])
      scene.showSprites(sprites.key, gameView && (shown[sprites.key] ?? true));
    void pictures;
    relabel();
  });

  $effect(() => {
    scene?.setOverlay(overlay ? coloursFor(overlay, true) : null);
  });

  $effect(() => {
    if (!scene) return;
    for (const lines of atlas.globe.lines)
      scene.showLines(lines.key, shown[lines.key] ?? true);
    scene.setEdges(shown.edges ?? false);
    scene.setSun(atlas.globe.light?.sun ?? null, shown.daynight ?? false);
    relabel();
  });

  // What plugins put on it comes and goes under the same camera (0.140.0).
  $effect(() => {
    if (!scene) return;
    const made = scene;
    const styles = lineStyles(readChartTheme().roles);
    const none = new Uint8Array(atlas.planet.tiles);
    const keys = addedLines.map((lines) => `added ${lines.key}`);
    addedLines.forEach((lines, index) =>
      made.setRibbons(
        keys[index],
        buildRibbons({
          planet: atlas.planet,
          pairs: lines.pairs,
          kinds: lines.kinds,
          styles,
          water: none,
          lift: ADDED_LIFT,
          seed: 0,
        }),
        ADDED_ORDER + index,
      ),
    );
    return () => keys.forEach((key) => made.removeLines(key));
  });

  $effect(() => {
    scene?.select(selected);
  });

  // Flown to once: coming back to the page keeps the view it was left with.
  let flownTo: typeof focus = null;
  $effect(() => {
    if (!scene || !focus || focus === flownTo) return;
    flownTo = focus;
    scene.flyTo(focus.tile);
  });

  function keydown(event: KeyboardEvent) {
    if (!scene) return;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => scene!.turn(-1, 0),
      ArrowRight: () => scene!.turn(1, 0),
      ArrowUp: () => scene!.turn(0, 1),
      ArrowDown: () => scene!.turn(0, -1),
      "+": () => scene!.zoom(true),
      "=": () => scene!.zoom(true),
      "-": () => scene!.zoom(false),
      Enter: () => onselect(scene!.middleTile()),
      " ": () => onselect(scene!.middleTile()),
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      move();
    }
  }
</script>

<div class="globe" bind:this={frame}>
  <!-- An application in ARIA's sense: it takes the arrow keys, + and - and Enter itself, which Svelte's list of
       interactive roles leaves out. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    class="surface"
    tabindex="0"
    role="application"
    aria-label={t("atlas-picture", {
      tiles: atlas.globe.tiles,
      places: atlas.globe.places.length,
    })}
    onkeydown={keydown}
  >
    {#if inFront()}
      <canvas bind:this={canvas} aria-hidden="true"></canvas>
    {/if}
  </div>
  <canvas class="marks" bind:this={marks} aria-hidden="true"></canvas>
  <div class="labels" aria-hidden="true">
    {#each labels as label (label.key)}
      <span
        class="label {label.kind}"
        style:left={`${label.x}px`}
        style:top={`${label.y}px`}
        style:color={label.colour ?? null}
        style:font-size={label.size ? `${label.size}px` : null}
        style:opacity={label.opacity ?? null}>{label.text}</span
      >
    {/each}
  </div>
  <div class="crosshair" aria-hidden="true"></div>
  {#if !ready}
    <p class="drawing" role="status" data-picture-wait>{t("atlas-drawing")}</p>
  {/if}
  <div class="controls" role="group" aria-label={t("atlas-controls")}>
    <button
      type="button"
      class="control"
      aria-label={t("atlas-turn-north")}
      title={t("atlas-turn-north")}
      disabled={!ready}
      onclick={() => scene?.turn(0, 1)}>▲</button
    >
    <div class="row">
      <button
        type="button"
        class="control"
        aria-label={t("atlas-turn-west")}
        title={t("atlas-turn-west")}
        disabled={!ready}
        onclick={() => scene?.turn(-1, 0)}>◀</button
      >
      <button
        type="button"
        class="control"
        aria-label={t("atlas-pick-middle")}
        title={t("atlas-pick-middle")}
        disabled={!ready}
        onclick={() => scene && onselect(scene.middleTile())}>◎</button
      >
      <button
        type="button"
        class="control"
        aria-label={t("atlas-turn-east")}
        title={t("atlas-turn-east")}
        disabled={!ready}
        onclick={() => scene?.turn(1, 0)}>▶</button
      >
    </div>
    <button
      type="button"
      class="control"
      aria-label={t("atlas-turn-south")}
      title={t("atlas-turn-south")}
      disabled={!ready}
      onclick={() => scene?.turn(0, -1)}>▼</button
    >
    <div class="row">
      <button
        type="button"
        class="control"
        aria-label={t("atlas-zoom-in")}
        title={t("atlas-zoom-in")}
        disabled={!ready}
        onclick={() => scene?.zoom(true)}>+</button
      >
      <button
        type="button"
        class="control"
        aria-label={t("atlas-zoom-out")}
        title={t("atlas-zoom-out")}
        disabled={!ready}
        onclick={() => scene?.zoom(false)}>−</button
      >
    </div>
    <button
      type="button"
      class="control wide"
      disabled={!ready}
      onclick={() => scene?.reset()}>{t("atlas-whole-planet")}</button
    >
  </div>
</div>

<style>
  .globe {
    position: relative;
    width: 100%;
    height: min(72vh, 760px);
    min-height: 360px;
    overflow: hidden;
    background: var(--colour-canvas);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
  }

  .surface {
    width: 100%;
    height: 100%;
  }

  .surface:focus-visible {
    outline: 3px solid var(--colour-accent);
    outline-offset: -3px;
  }

  canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    touch-action: none;
  }

  .marks {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .labels {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .label {
    position: absolute;
    transform: translate(-50%, -50%);
    white-space: nowrap;
    font-size: var(--type-caption);
    font-weight: 600;
    color: var(--colour-text);
    text-shadow:
      0 0 3px #000,
      0 0 2px #000,
      0 1px 1px #000;
  }

  /* Region names as the game writes them: plain over the land, larger for larger regions, fading in and out with the
     zoom (0.127.0). Brighter than the game's 30 % white, so they pass the contrast rule. */
  .label.region {
    font-family: var(--font-display);
    font-weight: 400;
    font-size: var(--type-small);
    color: var(--colour-text);
    letter-spacing: 0.06em;
    transition: opacity 0.2s;
  }

  .crosshair {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 14px;
    height: 14px;
    transform: translate(-50%, -50%);
    border: 1px solid var(--colour-text-muted);
    border-radius: 50%;
    opacity: 0.6;
    pointer-events: none;
  }

  .drawing {
    position: absolute;
    left: 16px;
    top: 12px;
    margin: 0;
    color: var(--colour-comparison);
    font-weight: 600;
  }

  .controls {
    position: absolute;
    right: 10px;
    bottom: 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 6px;
    background: color-mix(in srgb, var(--colour-surface) 88%, transparent);
    border: 1px solid var(--colour-line);
    border-radius: 6px;
  }

  .row {
    display: flex;
    gap: 4px;
  }

  .control {
    min-width: 44px;
    min-height: 44px;
    font: inherit;
    font-size: 1.1rem;
    color: var(--colour-text);
    background: var(--colour-surface-raised);
    border: 1px solid var(--colour-line);
    border-radius: 4px;
    cursor: pointer;
  }

  .control.wide {
    padding-inline: 10px;
    font-size: var(--type-small);
  }

  .control:hover:not(:disabled) {
    border-color: var(--colour-comparison);
  }

  .control:disabled {
    opacity: 0.5;
    cursor: default;
  }
</style>
