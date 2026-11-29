/*
 * Which labels the globe shows: more important first, and none on top of another. Positions come from the drawing;
 * the choice is plain arithmetic, tested without a screen.
 */
export type LabelCandidate = {
  key: string;
  text: string;
  x: number;
  y: number;
  priority: number;
  kind: "place" | "region";
  colour?: string;
  /** Type size in pixels, when not the kind's own (region names grow with their region, 0.127.0). */
  size?: number;
  opacity?: number;
};

export type PlacedLabel = LabelCandidate & {
  width: number;
  height: number;
};

const CHARACTER_PX = { place: 7.2, region: 8.4 };
const LINE_PX = { place: 18, region: 20 };
const PADDING_PX = 8;
/** The type size CHARACTER_PX and LINE_PX were measured at. */
const BASE_PX = { place: 12, region: 14 };
const REGION_LARGEST_PX = 28;

export function labelBox(candidate: LabelCandidate): {
  width: number;
  height: number;
} {
  const scale = candidate.size ? candidate.size / BASE_PX[candidate.kind] : 1;
  return {
    width:
      candidate.text.length * CHARACTER_PX[candidate.kind] * scale + PADDING_PX,
    height: LINE_PX[candidate.kind] * scale,
  };
}

/**
 * How a region's name looks when the region spans this many pixels: larger for a larger region, as the game sizes
 * its names, and fading in and out near the ends of the range in which it is shown, as the game fades them with the
 * zoom. Never under the 12 px type floor.
 */
export function regionLook(
  across: number,
  from: number,
  until: number,
): { size: number; opacity: number } {
  const size = Math.round(
    Math.min(REGION_LARGEST_PX, Math.max(BASE_PX.region - 2, across / 9)),
  );
  const fadeIn = Math.min(1, (across - from) / from);
  const fadeOut = Math.min(1, (until - across) / (until * 0.25));
  return { size, opacity: Math.max(0.35, Math.min(fadeIn, fadeOut)) * 0.9 };
}

/** The labels that fit: highest priority first, then in the order given, dropping any that would overlap. */
export function placeLabels(
  candidates: LabelCandidate[],
  width: number,
  height: number,
  limit: number,
): PlacedLabel[] {
  const ordered = candidates
    .map((candidate, index) => ({ candidate, index }))
    .sort(
      (a, b) =>
        b.candidate.priority - a.candidate.priority || a.index - b.index,
    );
  const placed: PlacedLabel[] = [];
  for (const { candidate } of ordered) {
    if (placed.length >= limit) break;
    const box = labelBox(candidate);
    const left = candidate.x - box.width / 2;
    const top = candidate.y - box.height / 2;
    if (
      left < 0 ||
      top < 0 ||
      left + box.width > width ||
      top + box.height > height
    )
      continue;
    const clashes = placed.some(
      (other) =>
        left < other.x + other.width / 2 &&
        left + box.width > other.x - other.width / 2 &&
        top < other.y + other.height / 2 &&
        top + box.height > other.y - other.height / 2,
    );
    if (!clashes) placed.push({ ...candidate, ...box });
  }
  return placed;
}
