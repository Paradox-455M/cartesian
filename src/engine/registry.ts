import { bfs } from "./algorithms/bfs";
import { binarySearch } from "./algorithms/binarySearch";
import { brackets } from "./algorithms/brackets";
import { bstInsert } from "./algorithms/bstInsert";
import { countBits } from "./algorithms/countBits";
import { countPairs } from "./algorithms/countPairs";
import { dfs } from "./algorithms/dfs";
import { dijkstra } from "./algorithms/dijkstra";
import { hanoi } from "./algorithms/hanoi";
import { hashProbing } from "./algorithms/hashProbing";
import { heapify } from "./algorithms/heapify";
import { inorder } from "./algorithms/inorder";
import { insertionSort } from "./algorithms/insertionSort";
import { kruskal } from "./algorithms/kruskal";
import { lcs } from "./algorithms/lcs";
import { longestUnique } from "./algorithms/longestUnique";
import { nQueens } from "./algorithms/nQueens";
import { pairSum } from "./algorithms/pairSum";
import { reverseList } from "./algorithms/reverseList";
import { spiral } from "./algorithms/spiral";
import { trie } from "./algorithms/trie";
import { unionFind } from "./algorithms/unionFind";
import {
  containsDuplicate,
  kadane,
  koko,
  quicksort,
  twoSumHash,
  validPalindrome,
} from "./algorithms/batch1";
import {
  coinChange,
  dailyTemps,
  fastPower,
  floydCycle,
  rotateImage,
  slidingMax,
} from "./algorithms/batch2";
import {
  islands,
  kthLargest,
  maxDepth,
  prim,
  redundant,
  singleNumber,
  subsets,
  topoSort,
  trieSearch,
  validateBst,
} from "./algorithms/batch3";
import type { Algorithm } from "./types";

export const algorithms: Algorithm[] = [
  countPairs,
  containsDuplicate,
  pairSum,
  kadane,
  hashProbing,
  twoSumHash,
  binarySearch,
  koko,
  insertionSort,
  quicksort,
  longestUnique,
  validPalindrome,
  spiral,
  rotateImage,
  reverseList,
  floydCycle,
  brackets,
  dailyTemps,
  bfs,
  slidingMax,
  hanoi,
  fastPower,
  lcs,
  coinChange,
  inorder,
  maxDepth,
  heapify,
  kthLargest,
  bstInsert,
  validateBst,
  trie,
  trieSearch,
  dfs,
  islands,
  dijkstra,
  topoSort,
  unionFind,
  redundant,
  kruskal,
  prim,
  nQueens,
  subsets,
  countBits,
  singleNumber,
];

export const algorithmById = (id: string) => algorithms.find((a) => a.id === id);
