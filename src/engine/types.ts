export type Scalar = number | string | boolean | null;
export type Cell = number | string | null;
export type Coord = [number, number];

export interface ArrayState {
  values: Cell[];
  /** Overrides the index shown above each cell (e.g. bit positions). */
  labels?: string[];
  /** Named index pointers drawn under the cells, e.g. { lo: 0, hi: 7 }. */
  pointers: Record<string, number>;
  active?: number[];
  found?: number[];
  settled?: number[];
  dim?: number[];
}

export interface GridState {
  cells: Cell[][];
  rowLabels?: string[];
  colLabels?: string[];
  active?: Coord[];
  found?: Coord[];
  marked?: Coord[];
  bad?: Coord[];
}

export interface TreeNodeView {
  id: string;
  label: string;
  /** Layout coordinates in a 0..100 × 0..(depth) space; the view scales them. */
  x: number;
  y: number;
  parent: string | null;
  terminal?: boolean;
}

export interface TreeState {
  nodes: TreeNodeView[];
  active?: string[];
  visited?: string[];
  found?: string[];
  /** Draw each node as a box wide enough for several keys. */
  boxes?: boolean;
}

export interface ListState {
  values: Cell[];
  /** next[i] is the index node i points at, or null. */
  next: (number | null)[];
  pointers: Record<string, number | null>;
}

export interface StacksState {
  stacks: { label: string; items: Cell[] }[];
  /** Draw numeric items as discs whose width tracks the value (Tower of Hanoi). */
  discs?: boolean;
  active?: string;
}

export interface GraphNode {
  id: string;
  x: number;
  y: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  w: number;
}

export interface GraphInput {
  nodes: GraphNode[];
  edges: GraphEdge[];
  source: string;
}

export interface GraphState {
  /** Small text drawn above each vertex (distance, BFS level, visit order…). */
  labels: Record<string, string>;
  treeEdges: [string, string][];
  visited: string[];
  current?: string;
  activeEdge?: [string, string];
  rejected?: [string, string][];
  dist?: Record<string, number>;
}

/** A box in a system diagram. x and y are its centre in a 0..100 × 0..62 space. */
export interface ArchNode {
  id: string;
  label: string;
  x: number;
  y: number;
  kind?: "client" | "server" | "cache" | "store" | "queue";
}

export interface ArchInput {
  nodes: ArchNode[];
  links: [string, string][];
}

/** `absent`: the object has not been created yet. */
export type NodeStatus = "active" | "hit" | "miss" | "down" | "absent";

export interface ArchState {
  status?: Record<string, NodeStatus>;
  /** The message in flight, drawn from the first box to the second. */
  hop?: [string, string];
  /** Small text under a box (open connections, stored rows…). */
  notes?: Record<string, string>;
}

/** A labelled sequence shown in the inspector: a queue, call stack, output list… */
export interface AuxList {
  label: string;
  items: string[];
  /** Which end is the front, for drawing a marker. */
  front?: "start" | "end";
}

/** A database table as drawn: rows can be highlighted (active), kept (found) or dropped (dim). */
export interface TableView {
  name: string;
  columns: string[];
  rows: Cell[][];
  active?: number[];
  found?: number[];
  dim?: number[];
}

/** One recorded execution step: which line ran, and the state after it ran. */
export interface Frame {
  line: number;
  vars: Record<string, Scalar>;
  note: string;
  array?: ArrayState;
  grid?: GridState;
  tree?: TreeState;
  list?: ListState;
  stacks?: StacksState;
  graph?: GraphState;
  arch?: ArchState;
  tables?: TableView[];
  aux?: AuxList[];
}

export type Field =
  | {
      key: string;
      label: string;
      kind: "numbers";
      sorted?: boolean;
      gaps?: boolean;
      maxLen: number;
      min: number;
      max: number;
    }
  | { key: string; label: string; kind: "number"; min: number; max: number }
  | { key: string; label: string; kind: "text"; maxLen: number; allowed: RegExp; hint: string }
  | { key: string; label: string; kind: "choice"; options: { value: string; label: string }[] };

export interface Algorithm<I = any> {
  id: string;
  title: string;
  blurb: string;
  complexity?: { time: string; space: string };
  /** Free-form header badges, for sessions where time/space makes no sense. */
  badges?: string[];
  /** System diagram for design sessions; may depend on the input (e.g. server count). */
  arch?(input: I): ArchInput;
  /** Python source shown in the code pane. Frame.line is 1-based into this. */
  source: string;
  fields: Field[];
  /** Graph algorithms keep a GraphInput under input.graph. */
  graph?: { weighted: boolean; pickSource: boolean; directed?: boolean };
  /** Slug of the LeetCode problem this session solves, if any. */
  leetcode?: string;
  defaultInput: I;
  randomize?(input: I): I;
  trace(input: I): Frame[];
}

export const defineAlgorithm = <I>(a: Algorithm<I>): Algorithm<I> => a;
