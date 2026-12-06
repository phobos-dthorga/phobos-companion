import type { AtlasFacts } from "../atlas/layers";
import type { GlobeBlockData } from "../atlas/types";
import type { Place } from "../navigation/place";
import type { Failure, Waiting } from "../shell/types";

export type Cell = string | number | boolean | null;

export type TextBlock = { type: "text"; text: string };
export type BulletsBlock = { type: "bullets"; items: string[] };
export type TableBlockData = {
  type: "table";
  headers: string[];
  rows: Cell[][];
  values: (number | null)[][];
  total: number;
  /** What each row is about, by column (phobos-modkit 1.152.0); absent when the tool gave none. */
  refs?: Ref[][];
};

/**
 * What a table row or a finding is about (phobos-modkit 1.152.0): a mod, a method, a type, a thread, a recording or a day, by its
 * full name, with who owns a method and a mod's package ID where the tool knew them. A page links each to its own page.
 */
export type Ref = {
  kind: string;
  id: string;
  column?: number;
  of?: string;
  of_kind?: string;
  package?: string;
};

/** Where a ref opens, given by the page showing the report; null where there is nowhere. */
export type RefLink = (ref: Ref) => Place | null;
export type CodeBlock = { type: "code"; language: string; lines: string[] };

/** What a series or line means; the window colours it from the theme. The kit never sends a colour. */
export type ChartRole =
  "accent" | "observed" | "comparison" | "risk" | "success" | "neutral";

/**
 * One box of a flame graph (phobos-modkit 1.204.0): a call path's last method, its time with everything it called, and the boxes
 * for what it called, widest first. `smaller` marks the box gathering those too narrow to show apart.
 */
export type FlameBoxData = {
  label: string;
  value: number;
  role: ChartRole;
  ref?: Ref;
  smaller?: boolean;
  children?: FlameBoxData[];
};

export type ChartBlockData = {
  type: "chart";
  /** An area (phobos-modkit 1.173.0) is a line with the room under it filled; a flame graph (1.204.0) has `root` instead. */
  kind: "bar" | "line" | "area" | "flame";
  title: string;
  description: string;
  unit: string;
  value_label: string;
  stacked: boolean;
  categories: string[];
  series: { label: string; role: ChartRole; values: (number | null)[] }[];
  lines: { label: string; value: number; role: ChartRole }[];
  /** A flame graph's boxes (phobos-modkit 1.204.0); categories, series and lines are then empty. */
  root?: FlameBoxData;
};

/** One thing that matters, in a sentence (phobos-modkit 1.152.0), with what it is about. */
export type Finding = {
  text: string;
  role: ChartRole;
  value: number | null;
  unit: string;
  refs: Ref[];
};

/** The few things that matter most, most important first: shown before anything else. */
export type FindingsBlock = { type: "findings"; items: Finding[] };

export type Block =
  | TextBlock
  | FindingsBlock
  | BulletsBlock
  | TableBlockData
  | CodeBlock
  | ChartBlockData
  | GlobeBlockData;

export type Section = { heading: string; level: number; blocks: Block[] };

/** A short labelled value saying where a report came from ("Save", "PG16.rws"); kit 1.48.0 on, absent before. */
export type Fact = { label: string; value: string };

export type Report = {
  format: number;
  title: string;
  facts?: Fact[];
  lines: string[];
  blocks: Block[];
  sections: Section[];
};

export type ReportEntry = {
  command: string;
  report: string | null;
  question: string;
  /** What the report mostly is when it has a page of its own, such as "globe". */
  surface: string | null;
  /** The count in its data that waits on you, when it has one (0.101.0; kit 1.129.0's `waits`). */
  waits?: string | null;
  /** The added plugin that answers it, by name (0.134.0); none for the tool kit's own. */
  plugin?: string | null;
  /** Answering it goes online. */
  online?: boolean;
  /** The tool kit works it out from a report of its own for an added plugin, whose nothing runs (0.141.0). */
  works_out?: boolean;
};

export type ReportResult = {
  report: Report;
  /** Empty for a plugin's report, which only the Companion can run. */
  command_line: string;
  /** That count, read by the host from the report's data; null when the report has none (0.101.0). */
  waiting?: number | null;
  /** What a plugin's report has for the atlas (0.140.0). */
  atlas?: AtlasFacts | null;
};

export type CatalogueReading =
  Waiting | { state: "ready"; entries: ReportEntry[] };

export type RunReading =
  | { state: "ready"; result: ReportResult }
  | { state: "failed"; failure: Failure };

export type Sort = { column: number; descending: boolean };
