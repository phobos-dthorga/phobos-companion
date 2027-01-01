/*
 * The one module that talks to Three.js (as charts/CompanionChart.svelte is the one that talks to ECharts). It is given
 * a planet and colours and draws them; it decides nothing. Loaded on demand by GlobeView, so a page without a globe
 * never downloads it.
 *
 * Every tile is a flat-coloured fan of triangles; one texture holds every tile's colour and another the overlay, so
 * changing the view rewrites a texture, never the geometry. The picture is drawn only when something changes.
 *
 * Since 0.127.0 it draws as the game's world view does (docs/design-record.md, "The atlas as the game draws it"): a
 * left-handed game's planet is mirrored into three.js's right-handed space so it is not its own mirror image; seas shade
 * from their coasts out to their depths; the sun can light one side; stars stand behind; rivers and roads are soft
 * ribbons. Everything the scene is told about is in the planet's own coordinates; `world` turns them into the scene's.
 */
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataArrayTexture,
  DataTexture,
  DoubleSide,
  GLSL3,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Line,
  LineBasicMaterial,
  Mesh,
  NearestFilter,
  PerspectiveCamera,
  Points,
  RGBAFormat,
  Raycaster,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  Sphere,
  SphereGeometry,
  Spherical,
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import type { Layers, Sprites } from "./art";
import { seeded } from "./noise";
import type { Ribbons } from "./paths";
import { buildMesh, cornersOf, makeFinder, type Planet } from "./planet";

export const TEXTURE_WIDTH = 2048;
const NEAREST = 1.08;
const FARTHEST = 4.6;
const OPENING_DISTANCE = 3.4;
const CLOSE_LOOK = 1.45;
const LINE_LIFT = 1.0015;
const FLY_MS = 650;
const CLICK_SLOP_PX = 5;
const STARS = 2400;
const STAR_RADIUS = 12;
const STAR_SEED = 20261130;
/** Seas are at their deepest colour from this depth down, in metres. */
const SEA_FULL_DEPTH = 3500;
/** How many tiles one repeat of a biome's texture and of the large-scale texture spans (agent choices, 0.128.0). */
const TEXTURE_TILES = 6;
const SURFACE_TILES = 60;
/** How strongly the large-scale texture darkens and lightens the land, 0 to 1. */
const SURFACE_STRENGTH = 0.55;

export type LineSet = {
  key: string;
  /** x, y, z pairs, one pair per piece. */
  segments: Float32Array;
  widths: Uint8Array;
  colour: string;
};

export type ScreenPoint = { x: number; y: number; facing: boolean };

export type SceneOptions = {
  background: string;
  glow: string;
  selection: string;
  hover: string;
  seaShallow: string;
  seaDeep: string;
  star: string;
  /** True for a left-handed game's planet: drawn mirrored so east lies to the right, as in the game. */
  mirrored: boolean;
  reducedMotion: boolean;
  onPick: (tile: number) => void;
  onChange: () => void;
};

/** The light the surface and the ribbons share: the sun when it is on, else a soft light from over the viewer's shoulder. */
const LIGHT = /* glsl */ `
uniform float sunOn;
uniform vec3 sunDirection;
float lightAt(vec3 worldNormal, vec3 viewNormal) {
  float view = 0.64 + 0.36 * max(dot(normalize(viewNormal), normalize(vec3(-0.35, 0.45, 1.0))), 0.0);
  float sun = 0.2 + 0.85 * smoothstep(-0.12, 0.4, dot(normalize(worldNormal), sunDirection));
  return mix(view, sun, sunOn);
}`;

const VERTEX = /* glsl */ `
in float tile;
in float rim;
in float depth;
flat out int vTile;
out float vRim;
out float vDepth;
out vec3 vNormal;
out vec3 vWorldNormal;
out vec3 vPlanet;
void main() {
  vPlanet = position;
  vTile = int(tile + 0.5);
  vRim = rim;
  vDepth = depth;
  vNormal = normalize(normalMatrix * position);
  vWorldNormal = normalize(mat3(modelMatrix) * position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
precision highp int;
uniform sampler2D baseColours;
uniform sampler2D overlayColours;
uniform int textureWidth;
uniform float overlayOn;
uniform float edgeStrength;
uniform int selectedTile;
uniform int hoverTile;
uniform vec3 selectColour;
uniform vec3 hoverColour;
uniform float seaOn;
uniform vec3 seaShallow;
uniform vec3 seaDeep;
uniform float seaFullDepth;
uniform highp sampler2DArray biomeTextures;
uniform sampler2D tileTextures;
uniform float texturesOn;
uniform float textureScale;
uniform sampler2D surfaceTexture;
uniform float surfaceOn;
uniform float surfaceScale;
uniform float surfaceMean;
uniform float surfaceStrength;
${LIGHT}
flat in int vTile;
in float vRim;
in float vDepth;
in vec3 vNormal;
in vec3 vWorldNormal;
in vec3 vPlanet;
out highp vec4 outColour;
// A texture laid over the sphere from three sides at once, so it has no seams or stretched poles.
vec3 weights() {
  vec3 w = pow(abs(normalize(vPlanet)), vec3(4.0));
  return w / (w.x + w.y + w.z);
}
vec3 biomeAt(float layer, float scale) {
  vec3 w = weights();
  vec3 q = vPlanet * scale;
  return texture(biomeTextures, vec3(q.yz, layer)).rgb * w.x
    + texture(biomeTextures, vec3(q.xz, layer)).rgb * w.y
    + texture(biomeTextures, vec3(q.xy, layer)).rgb * w.z;
}
float surfaceAt(float scale) {
  vec3 w = weights();
  vec3 q = vPlanet * scale;
  vec3 c = texture(surfaceTexture, q.yz).rgb * w.x + texture(surfaceTexture, q.xz).rgb * w.y
    + texture(surfaceTexture, q.xy).rgb * w.z;
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}
void main() {
  ivec2 at = ivec2(vTile % textureWidth, vTile / textureWidth);
  vec3 colour = texelFetch(baseColours, at, 0).rgb;
  int layer = int(texelFetch(tileTextures, at, 0).r * 255.0 + 0.5) - 1;
  if (texturesOn > 0.5 && layer >= 0) {
    colour = biomeAt(float(layer), textureScale);
    if (surfaceOn > 0.5)
      colour *= mix(1.0, surfaceAt(surfaceScale) / surfaceMean, surfaceStrength);
  }
  if (seaOn > 0.5 && vDepth >= 0.0) {
    float deep = smoothstep(0.0, 1.0, sqrt(clamp(vDepth / seaFullDepth, 0.0, 1.0)));
    colour = mix(seaShallow, seaDeep, deep);
  }
  vec4 over = texelFetch(overlayColours, at, 0);
  colour = mix(colour, over.rgb, over.a * overlayOn);
  colour *= lightAt(vWorldNormal, vNormal);
  float w = fwidth(vRim);
  float edge = smoothstep(1.0 - 2.2 * w, 1.0 - 0.4 * w, vRim) * clamp(1.6 - w * 5.0, 0.0, 1.0) * edgeStrength;
  colour = mix(colour, colour * 0.42, edge);
  if (vTile == hoverTile) colour = mix(colour, hoverColour, 0.22);
  if (vTile == selectedTile) colour = mix(colour, selectColour, 0.4);
  outColour = vec4(colour, 1.0);
}`;

const RIBBON_VERTEX = /* glsl */ `
in vec4 colour;
out vec4 vColour;
out vec3 vNormal;
out vec3 vWorldNormal;
void main() {
  vColour = colour;
  vNormal = normalize(normalMatrix * position);
  vWorldNormal = normalize(mat3(modelMatrix) * position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const RIBBON_FRAGMENT = /* glsl */ `
precision highp float;
${LIGHT}
in vec4 vColour;
in vec3 vNormal;
in vec3 vWorldNormal;
out highp vec4 outColour;
void main() {
  outColour = vec4(vColour.rgb * lightAt(vWorldNormal, vNormal), vColour.a);
}`;

const SPRITE_VERTEX = /* glsl */ `
in vec2 spriteUv;
in float layer;
out vec2 vUv;
out float vLayer;
out vec3 vNormal;
out vec3 vWorldNormal;
void main() {
  vUv = spriteUv;
  vLayer = layer;
  vNormal = normalize(normalMatrix * position);
  vWorldNormal = normalize(mat3(modelMatrix) * position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SPRITE_FRAGMENT = /* glsl */ `
precision highp float;
uniform highp sampler2DArray sheets;
${LIGHT}
in vec2 vUv;
in float vLayer;
in vec3 vNormal;
in vec3 vWorldNormal;
out highp vec4 outColour;
void main() {
  vec4 picture = texture(sheets, vec3(vUv, vLayer));
  if (picture.a < 0.02) discard;
  outColour = vec4(picture.rgb * lightAt(vWorldNormal, vNormal), picture.a);
}`;

const GLOW_VERTEX = /* glsl */ `
out vec3 vNormal;
void main() {
  vNormal = normalize(normalMatrix * position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const GLOW_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 glowColour;
in vec3 vNormal;
out highp vec4 outColour;
void main() {
  float strength = pow(max(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);
  outColour = vec4(glowColour, 1.0) * strength;
}`;

const STAR_VERTEX = /* glsl */ `
in float bright;
out float vBright;
void main() {
  vBright = bright;
  gl_PointSize = 1.0 + bright * 1.6;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const STAR_FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 starColour;
in float vBright;
out highp vec4 outColour;
void main() {
  vec2 from = gl_PointCoord - vec2(0.5);
  float soft = 1.0 - smoothstep(0.2, 0.5, length(from));
  outColour = vec4(starColour, soft * (0.25 + 0.75 * vBright));
}`;

function texture(data: Uint8Array): DataTexture {
  const rows = data.length / 4 / TEXTURE_WIDTH;
  const made = new DataTexture(
    data,
    TEXTURE_WIDTH,
    rows,
    RGBAFormat,
    UnsignedByteType,
  );
  made.magFilter = NearestFilter;
  made.minFilter = NearestFilter;
  made.generateMipmaps = false;
  made.needsUpdate = true;
  return made;
}

/** About how far across one tile is, in radians. */
function tileAngle(planet: Planet): number {
  return Math.sqrt((4 * Math.PI) / Math.max(1, planet.tiles));
}

/** Pictures stacked as one array texture, smoothed and repeated, with smaller copies for distance. */
function arrayTexture(
  data: Uint8Array,
  size: number,
  count: number,
): DataArrayTexture {
  const made = new DataArrayTexture(data, size, size, count);
  made.format = RGBAFormat;
  made.type = UnsignedByteType;
  made.wrapS = RepeatWrapping;
  made.wrapT = RepeatWrapping;
  made.magFilter = LinearFilter;
  made.minFilter = LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}

/** One square picture, smoothed and repeated. */
function plainTexture(data: Uint8Array, size: number): DataTexture {
  const made = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  made.wrapS = RepeatWrapping;
  made.wrapT = RepeatWrapping;
  made.magFilter = LinearFilter;
  made.minFilter = LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}

/** Our own shaders write colours as given, so they take the theme's sRGB values unconverted. */
function shaderColour(hex: string): Color {
  return new Color(hex).convertLinearToSRGB();
}

/** The camera's place, in planet radii from the middle. */
export type CameraPlace = [number, number, number];

export class GlobeScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  /** The planet and everything on it, in the planet's own coordinates, mirrored when the game's are left-handed. */
  private readonly world = new Group();
  private readonly camera: PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly material: ShaderMaterial;
  private readonly ribbonMaterial: ShaderMaterial;
  private readonly geometry = new BufferGeometry();
  private readonly finder: (x: number, y: number, z: number) => number;
  private readonly lines = new Map<string, LineSegments2[]>();
  private readonly ribbons = new Map<string, Mesh>();
  private readonly sprites = new Map<string, Mesh>();
  private readonly lineMaterials: LineMaterial[] = [];
  private readonly disposables: { dispose(): void }[] = [];
  private outline: Line | null = null;
  private frame = 0;
  private flight = 0;
  private hoverFrame = 0;
  private down: { x: number; y: number } | null = null;
  private disposed = false;
  private readonly options: SceneOptions;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly planet: Planet,
    base: Uint8Array,
    options: SceneOptions,
  ) {
    this.options = options;
    // The drawing is kept after each frame so a picture of the page (0.21.0) can copy the globe as it is shown.
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(new Color(options.background), 1);
    this.camera = new PerspectiveCamera(40, 1, 0.01, 40);
    this.camera.position.set(0, 0.4, OPENING_DISTANCE);
    this.camera.lookAt(0, 0, 0);
    if (options.mirrored) this.world.scale.set(-1, 1, 1);
    this.world.updateMatrixWorld();
    this.scene.add(this.world);

    const mesh = buildMesh(planet);
    this.geometry.setAttribute(
      "position",
      new BufferAttribute(mesh.position, 3),
    );
    this.geometry.setAttribute("tile", new BufferAttribute(mesh.tile, 1));
    this.geometry.setAttribute("rim", new BufferAttribute(mesh.rim, 1, true));
    this.geometry.setAttribute(
      "depth",
      new BufferAttribute(new Float32Array(mesh.tile.length).fill(-1), 1),
    );
    this.geometry.setIndex(new BufferAttribute(mesh.index, 1));
    this.geometry.boundingSphere = new Sphere(new Vector3(), 1);
    const blank = new Uint8Array(base.length);
    // One set of light uniforms, shared by the surface and the ribbons, so the sun moves both at once.
    const light = {
      sunOn: { value: 0 },
      sunDirection: { value: new Vector3(0, 0, 1) },
    };
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      // Mirroring turns the triangles' faces round; the planet is closed, so both sides may be drawn.
      side: DoubleSide,
      uniforms: {
        ...light,
        baseColours: { value: texture(base) },
        overlayColours: { value: texture(blank) },
        textureWidth: { value: TEXTURE_WIDTH },
        overlayOn: { value: 0 },
        edgeStrength: { value: 1 },
        selectedTile: { value: -1 },
        hoverTile: { value: -1 },
        selectColour: { value: shaderColour(options.selection) },
        hoverColour: { value: shaderColour(options.hover) },
        seaOn: { value: 0 },
        seaShallow: { value: shaderColour(options.seaShallow) },
        seaDeep: { value: shaderColour(options.seaDeep) },
        seaFullDepth: { value: SEA_FULL_DEPTH },
        biomeTextures: { value: arrayTexture(new Uint8Array(4), 1, 1) },
        tileTextures: { value: texture(new Uint8Array(base.length)) },
        texturesOn: { value: 0 },
        textureScale: { value: 1 / (TEXTURE_TILES * tileAngle(planet)) },
        surfaceTexture: {
          value: plainTexture(new Uint8Array([255, 255, 255, 255]), 1),
        },
        surfaceOn: { value: 0 },
        surfaceScale: { value: 1 / (SURFACE_TILES * tileAngle(planet)) },
        surfaceMean: { value: 1 },
        surfaceStrength: { value: SURFACE_STRENGTH },
      },
    });
    this.world.add(new Mesh(this.geometry, this.material));
    this.ribbonMaterial = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: RIBBON_VERTEX,
      fragmentShader: RIBBON_FRAGMENT,
      uniforms: light,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const glowGeometry = new SphereGeometry(1.07, 96, 48);
    const glowMaterial = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      uniforms: { glowColour: { value: shaderColour(options.glow) } },
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    this.scene.add(new Mesh(glowGeometry, glowMaterial));
    const stars = this.makeStars();
    this.scene.add(stars);
    this.disposables.push(
      glowGeometry,
      glowMaterial,
      this.geometry,
      this.material,
      this.ribbonMaterial,
      stars.geometry,
      stars.material as ShaderMaterial,
    );

    this.finder = makeFinder(planet);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = false;
    this.controls.minDistance = NEAREST;
    this.controls.maxDistance = FARTHEST;
    this.controls.zoomSpeed = 0.6;
    this.controls.addEventListener("change", () => this.changed());
    this.changed();

    canvas.addEventListener("pointerdown", this.pointerDown);
    canvas.addEventListener("pointerup", this.pointerUp);
    canvas.addEventListener("pointermove", this.pointerMove);
    canvas.addEventListener("pointerleave", this.pointerLeave);
  }

  /** How far the camera is from the planet's surface, in planet radii. */
  get height(): number {
    return this.camera.position.length() - 1;
  }

  /** About how many screen pixels one tile spans at the middle of the view. */
  get tilePixels(): number {
    const tileAngle = Math.sqrt((4 * Math.PI) / this.planet.tiles);
    const height = this.canvas.clientHeight || 1;
    const visible =
      2 * Math.tan((this.camera.fov * Math.PI) / 360) * this.height;
    return (tileAngle / visible) * height;
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
    for (const material of this.lineMaterials)
      material.resolution.set(width, height);
    this.changed();
  }

  setBase(colours: Uint8Array): void {
    this.replaceTexture("baseColours", colours);
  }

  setOverlay(colours: Uint8Array | null): void {
    if (colours) this.replaceTexture("overlayColours", colours);
    this.material.uniforms.overlayOn.value = colours ? 1 : 0;
    this.changed();
  }

  setEdges(shown: boolean): void {
    this.material.uniforms.edgeStrength.value = shown ? 1 : 0;
    this.changed();
  }

  /** The sea's depth at every vertex (planet.seaDepths), and whether this view draws seas as water. */
  setSea(depths: Float32Array | null, shown: boolean): void {
    if (depths) {
      const attribute = this.geometry.getAttribute("depth") as BufferAttribute;
      (attribute.array as Float32Array).set(depths);
      attribute.needsUpdate = true;
    }
    this.material.uniforms.seaOn.value = shown ? 1 : 0;
    this.changed();
  }

  /** Light from the sun, given in the planet's coordinates, when on; else the soft light from the viewer's side. */
  /** The theme's own colours, when it changes under the globe (0.254.0). */
  setTheme(background: string, selection: string): void {
    this.options.selection = selection;
    this.renderer.setClearColor(new Color(background), 1);
    this.material.uniforms.selectColour.value = shaderColour(selection);
    if (this.outline)
      (this.outline.material as LineBasicMaterial).color.set(selection);
    this.changed();
  }

  setSun(direction: [number, number, number] | null, on: boolean): void {
    if (direction) {
      const toSun = new Vector3(...direction);
      if (this.options.mirrored) toSun.x = -toSun.x;
      (this.material.uniforms.sunDirection.value as Vector3).copy(
        toSun.normalize(),
      );
    }
    this.material.uniforms.sunOn.value = direction && on ? 1 : 0;
    this.changed();
  }

  /**
   * The game's biome pictures (art.stackLayers) and which each tile takes (art.tileLayers), and the large-scale picture
   * over all land with its mean brightness. Drawn only while `setTexturesShown` is on.
   */
  setTextures(
    layers: Layers,
    tiles: Uint8Array,
    surface: { pixels: Uint8Array; size: number; mean: number } | null,
  ): void {
    const uniforms = this.material.uniforms;
    (uniforms.biomeTextures.value as DataArrayTexture).dispose();
    uniforms.biomeTextures.value = arrayTexture(
      layers.data,
      layers.size,
      layers.count,
    );
    (uniforms.tileTextures.value as DataTexture).dispose();
    uniforms.tileTextures.value = texture(tiles);
    if (surface) {
      (uniforms.surfaceTexture.value as DataTexture).dispose();
      uniforms.surfaceTexture.value = plainTexture(
        surface.pixels,
        surface.size,
      );
      uniforms.surfaceMean.value = Math.max(0.05, surface.mean);
    }
    uniforms.surfaceOn.value = surface ? 1 : 0;
    this.changed();
  }

  setTexturesShown(shown: boolean): void {
    this.material.uniforms.texturesOn.value = shown ? 1 : 0;
    this.changed();
  }

  /** Pictures scattered over the tiles, such as hills (art.scatterSprites), from the sheets in `layers`. */
  setSprites(key: string, sprites: Sprites, layers: Layers): void {
    this.removeSprites(key);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(sprites.position, 3));
    geometry.setAttribute("spriteUv", new BufferAttribute(sprites.uv, 2));
    geometry.setAttribute("layer", new BufferAttribute(sprites.layer, 1));
    geometry.setIndex(new BufferAttribute(sprites.index, 1));
    geometry.boundingSphere = new Sphere(new Vector3(), 1.01);
    const material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: SPRITE_VERTEX,
      fragmentShader: SPRITE_FRAGMENT,
      uniforms: {
        sheets: {
          value: arrayTexture(layers.data, layers.size, layers.count),
        },
        sunOn: this.material.uniforms.sunOn,
        sunDirection: this.material.uniforms.sunDirection,
      },
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = 0.5;
    this.world.add(mesh);
    this.sprites.set(key, mesh);
    this.changed();
  }

  showSprites(key: string, shown: boolean): void {
    const mesh = this.sprites.get(key);
    if (mesh) mesh.visible = shown;
    this.changed();
  }

  /** Draws a set of lines, grouped by width so each group is one draw: for a kit that sends no ribbon styles. */
  setLines(set: LineSet): void {
    this.removeLines(set.key);
    const made: LineSegments2[] = [];
    for (let width = 1; width <= 4; width++) {
      const chosen: number[] = [];
      for (let i = 0; i < set.widths.length; i++)
        if (set.widths[i] === width)
          for (let k = 0; k < 6; k++)
            chosen.push(set.segments[i * 6 + k] * LINE_LIFT);
      if (!chosen.length) continue;
      const geometry = new LineSegmentsGeometry();
      geometry.setPositions(chosen);
      const material = new LineMaterial({
        color: new Color(set.colour).getHex(),
        linewidth: 0.6 + width * 0.7,
        worldUnits: false,
      });
      material.resolution.set(
        this.canvas.clientWidth,
        this.canvas.clientHeight,
      );
      const lines = new LineSegments2(geometry, material);
      this.lineMaterials.push(material);
      this.world.add(lines);
      made.push(lines);
    }
    this.lines.set(set.key, made);
    this.changed();
  }

  /** Draws a set of rivers or roads as the game's soft ribbons (paths.buildRibbons); higher `order` draws later. */
  setRibbons(key: string, ribbons: Ribbons, order: number): void {
    this.removeLines(key);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(ribbons.position, 3));
    geometry.setAttribute(
      "colour",
      new BufferAttribute(ribbons.colour, 4, true),
    );
    geometry.setIndex(new BufferAttribute(ribbons.index, 1));
    geometry.boundingSphere = new Sphere(new Vector3(), 1.01);
    const mesh = new Mesh(geometry, this.ribbonMaterial);
    mesh.renderOrder = 1 + order;
    this.world.add(mesh);
    this.ribbons.set(key, mesh);
    this.changed();
  }

  showLines(key: string, shown: boolean): void {
    for (const lines of this.lines.get(key) ?? []) lines.visible = shown;
    const ribbon = this.ribbons.get(key);
    if (ribbon) ribbon.visible = shown;
    this.changed();
  }

  select(tile: number | null): void {
    this.material.uniforms.selectedTile.value = tile ?? -1;
    if (this.outline) {
      this.world.remove(this.outline);
      this.outline.geometry.dispose();
      (this.outline.material as LineBasicMaterial).dispose();
      this.outline = null;
    }
    if (tile !== null) {
      const corners = cornersOf(this.planet, tile);
      const loop = new Float32Array(corners.length + 3);
      loop.set(corners);
      loop.set(corners.subarray(0, 3), corners.length);
      for (let i = 0; i < loop.length; i++) loop[i] *= LINE_LIFT;
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(loop, 3));
      this.outline = new Line(
        geometry,
        new LineBasicMaterial({ color: new Color(this.options.selection) }),
      );
      this.outline.renderOrder = 10;
      this.world.add(this.outline);
    }
    this.changed();
  }

  /** Turns the planet: positive steps turn east and north. A step is a share of what is on screen. */
  turn(east: number, north: number): void {
    const spherical = new Spherical().setFromVector3(this.camera.position);
    const step = Math.min(0.5, 0.35 * this.height);
    // East lies to the screen's right once the planet is drawn the game's way round (0.127.0).
    spherical.theta += (this.options.mirrored ? 1 : -1) * east * step;
    spherical.phi = Math.min(
      Math.PI - 0.05,
      Math.max(0.05, spherical.phi - north * step),
    );
    this.camera.position.setFromSpherical(spherical);
    this.camera.lookAt(0, 0, 0);
    this.controls.update();
    this.changed();
  }

  /** Where it is seen from, to look from there again in another scene of the same planet. */
  lookedFrom(): CameraPlace {
    const { x, y, z } = this.camera.position;
    return [x, y, z];
  }

  lookFrom(place: CameraPlace): void {
    this.camera.position.set(...place);
    this.camera.lookAt(0, 0, 0);
    this.controls.update();
    this.changed();
  }

  zoom(closer: boolean): void {
    const distance = this.camera.position.length();
    const height = (distance - 1) * (closer ? 0.7 : 1 / 0.7);
    const next = Math.min(FARTHEST, Math.max(NEAREST, 1 + height));
    this.camera.position.setLength(next);
    this.controls.update();
    this.changed();
  }

  reset(): void {
    this.camera.position.set(0, 0.4, OPENING_DISTANCE);
    this.camera.lookAt(0, 0, 0);
    this.controls.update();
    this.changed();
  }

  /** Swings the camera over a tile, closer if it is far away; at once when motion is reduced. */
  flyTo(tile: number): void {
    const p = this.planet.positions;
    const to = this.toScene(
      p[tile * 3],
      p[tile * 3 + 1],
      p[tile * 3 + 2],
    ).normalize();
    const distance = Math.min(this.camera.position.length(), CLOSE_LOOK);
    const from = this.camera.position.clone().normalize();
    const fromDistance = this.camera.position.length();
    cancelAnimationFrame(this.flight);
    if (this.options.reducedMotion) {
      this.camera.position.copy(to.multiplyScalar(distance));
      this.camera.lookAt(0, 0, 0);
      this.controls.update();
      return this.changed();
    }
    const started = performance.now();
    const step = (now: number) => {
      const share = Math.min(1, (now - started) / FLY_MS);
      const eased =
        share < 0.5 ? 2 * share * share : 1 - (-2 * share + 2) ** 2 / 2;
      const direction = from.clone().lerp(to, eased).normalize();
      this.camera.position.copy(
        direction.multiplyScalar(
          fromDistance + (distance - fromDistance) * eased,
        ),
      );
      this.camera.lookAt(0, 0, 0);
      this.controls.update();
      this.changed();
      if (share < 1) this.flight = requestAnimationFrame(step);
    };
    this.flight = requestAnimationFrame(step);
  }

  /** The tile under a point on the canvas, or null off the planet. */
  pickAt(x: number, y: number): number | null {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new Vector2(
      ((x - rect.left) / rect.width) * 2 - 1,
      -((y - rect.top) / rect.height) * 2 + 1,
    );
    const raycaster = new Raycaster();
    raycaster.setFromCamera(ndc, this.camera);
    const hit = raycaster.ray.intersectSphere(
      new Sphere(new Vector3(), 1),
      new Vector3(),
    );
    if (!hit) return null;
    const onPlanet = this.world.worldToLocal(hit);
    return this.finder(onPlanet.x, onPlanet.y, onPlanet.z);
  }

  /** The tile at the middle of the view. */
  middleTile(): number {
    const direction = this.world.worldToLocal(
      this.camera.position.clone().normalize(),
    );
    return this.finder(direction.x, direction.y, direction.z);
  }

  /** Where a point on the planet falls on the canvas, in CSS pixels, and whether it faces the camera. */
  project(x: number, y: number, z: number): ScreenPoint {
    const point = this.toScene(x, y, z);
    const facing = point.dot(this.camera.position) > point.lengthSq() * 1.002;
    point.project(this.camera);
    return {
      x: ((point.x + 1) / 2) * this.canvas.clientWidth,
      y: ((1 - point.y) / 2) * this.canvas.clientHeight,
      facing,
    };
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    cancelAnimationFrame(this.flight);
    cancelAnimationFrame(this.hoverFrame);
    this.canvas.removeEventListener("pointerdown", this.pointerDown);
    this.canvas.removeEventListener("pointerup", this.pointerUp);
    this.canvas.removeEventListener("pointermove", this.pointerMove);
    this.canvas.removeEventListener("pointerleave", this.pointerLeave);
    this.controls.dispose();
    for (const key of [...this.lines.keys(), ...this.ribbons.keys()])
      this.removeLines(key);
    for (const key of [...this.sprites.keys()]) this.removeSprites(key);
    (this.material.uniforms.biomeTextures.value as DataArrayTexture).dispose();
    (this.material.uniforms.tileTextures.value as DataTexture).dispose();
    (this.material.uniforms.surfaceTexture.value as DataTexture).dispose();
    this.select(null);
    (this.material.uniforms.baseColours.value as DataTexture).dispose();
    (this.material.uniforms.overlayColours.value as DataTexture).dispose();
    for (const item of this.disposables) item.dispose();
    this.renderer.dispose();
  }

  /** A point in the planet's coordinates, where the scene draws it. */
  private toScene(x: number, y: number, z: number): Vector3 {
    return this.world.localToWorld(new Vector3(x, y, z));
  }

  /** A field of stars far behind the planet, the same each time. */
  private makeStars(): Points {
    const random = seeded(STAR_SEED);
    const positions = new Float32Array(STARS * 3);
    const bright = new Float32Array(STARS);
    for (let i = 0; i < STARS; i++) {
      const z = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const across = Math.sqrt(1 - z * z);
      positions[i * 3] = Math.cos(angle) * across * STAR_RADIUS;
      positions[i * 3 + 1] = z * STAR_RADIUS;
      positions[i * 3 + 2] = Math.sin(angle) * across * STAR_RADIUS;
      bright[i] = random() ** 3;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("bright", new BufferAttribute(bright, 1));
    const material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      uniforms: { starColour: { value: shaderColour(this.options.star) } },
      transparent: true,
      depthWrite: false,
    });
    const stars = new Points(geometry, material);
    stars.renderOrder = -1;
    return stars;
  }

  private replaceTexture(
    name: "baseColours" | "overlayColours",
    colours: Uint8Array,
  ): void {
    const old = this.material.uniforms[name].value as DataTexture;
    this.material.uniforms[name].value = texture(colours);
    old.dispose();
    this.changed();
  }

  private removeSprites(key: string): void {
    const mesh = this.sprites.get(key);
    if (!mesh) return;
    this.world.remove(mesh);
    mesh.geometry.dispose();
    const material = mesh.material as ShaderMaterial;
    (material.uniforms.sheets.value as DataArrayTexture).dispose();
    material.dispose();
    this.sprites.delete(key);
  }

  /** Takes a set of lines away; one that isn't there is already away. */
  removeLines(key: string): void {
    if (this.disposed) return;
    for (const lines of this.lines.get(key) ?? []) {
      this.world.remove(lines);
      lines.geometry.dispose();
      const material = lines.material as LineMaterial;
      this.lineMaterials.splice(this.lineMaterials.indexOf(material), 1);
      material.dispose();
    }
    this.lines.delete(key);
    const ribbon = this.ribbons.get(key);
    if (ribbon) {
      this.world.remove(ribbon);
      ribbon.geometry.dispose();
      this.ribbons.delete(key);
    }
  }

  /** Asks for one drawing at the next frame; several changes in one frame draw once. */
  private changed(): void {
    if (this.frame || this.disposed) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.controls.rotateSpeed = Math.max(
        0.05,
        Math.min(1, this.height * 0.6),
      );
      this.renderer.render(this.scene, this.camera);
      this.options.onChange();
    });
  }

  private readonly pointerDown = (event: PointerEvent) => {
    this.down = { x: event.clientX, y: event.clientY };
  };

  private readonly pointerUp = (event: PointerEvent) => {
    if (!this.down) return;
    const moved = Math.hypot(
      event.clientX - this.down.x,
      event.clientY - this.down.y,
    );
    this.down = null;
    if (moved > CLICK_SLOP_PX) return;
    const tile = this.pickAt(event.clientX, event.clientY);
    if (tile !== null) this.options.onPick(tile);
  };

  /** Marks the tile under the pointer, as the game marks it; at most once a frame, never while dragging. */
  private readonly pointerMove = (event: PointerEvent) => {
    if (this.hoverFrame || event.buttons) return;
    const x = event.clientX;
    const y = event.clientY;
    this.hoverFrame = requestAnimationFrame(() => {
      this.hoverFrame = 0;
      const tile = this.pickAt(x, y) ?? -1;
      if (tile === this.material.uniforms.hoverTile.value) return;
      this.material.uniforms.hoverTile.value = tile;
      this.changed();
    });
  };

  private readonly pointerLeave = () => {
    if (this.material.uniforms.hoverTile.value === -1) return;
    this.material.uniforms.hoverTile.value = -1;
    this.changed();
  };
}
