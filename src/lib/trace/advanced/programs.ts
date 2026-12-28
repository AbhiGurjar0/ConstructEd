import type { Program } from "./record";
import { largestRectangle, sumOfMinimums, rainWater, windowMax, shortestSum } from "./stacks-and-queues";
import { burst, matrixChain, palindromeCuts, optimalGame, stockProfit, lis } from "./dynamic-programming";
import { countSmaller, rangeMax, splitArray } from "./range-queries";
import { heapSort, inversions, quickselect } from "./sorting-and-selection";
import { kmp, zArray, manacher } from "./string-algorithms";

export const programs: Record<string, Program> = {
  "largest-rectangle": { run: largestRectangle, name: "largestRectangle", minimum: 0, minLen: 1, returnLine: 12 },
  "subarray-minimums": { run: sumOfMinimums, name: "sumOfMinimums", minimum: 0, minLen: 1, returnLine: 15 },
  "trapping-rain-water": { run: rainWater, name: "rainWater", minimum: 0, minLen: 1, returnLine: 15 },
  "sliding-window-maximum": { run: windowMax, name: "windowMax", minimum: -9, minLen: 3, returnLine: 11 },
  "shortest-subarray": { run: shortestSum, name: "shortestSum", minimum: -9, minLen: 1, returnLine: 16 },
  "burst-balloons": { run: burst, name: "burst", minimum: 0, minLen: 1, returnLine: 13 },
  "matrix-chain-multiplication": { run: matrixChain, name: "matrixChain", minimum: 1, minLen: 3, returnLine: 14 },
  "palindrome-partitioning": { run: palindromeCuts, name: "palindromeCuts", minimum: 0, minLen: 1, returnLine: 13 },
  "optimal-game-strategy": { run: optimalGame, name: "optimalGame", minimum: 0, minLen: 1, returnLine: 11 },
  "stock-two-transactions": { run: stockProfit, name: "stockProfit", minimum: 0, minLen: 1, returnLine: 10 },
  "longest-increasing-subsequence": { run: lis, name: "lis", minimum: 0, minLen: 1, returnLine: 11 },
  "fenwick-tree": { run: countSmaller, name: "countSmaller", minimum: 0, minLen: 1, returnLine: 16 },
  "segment-tree": { run: rangeMax, name: "rangeMax", minimum: 0, minLen: 3, returnLine: 15 },
  "split-array-largest-sum": { run: splitArray, name: "splitArray", minimum: 0, minLen: 2, returnLine: 14 },
  "heap-sort": { run: heapSort, name: "heapSort", minimum: 0, minLen: 1, returnLine: 19 },
  "count-inversions": { run: inversions, name: "inversions", minimum: 0, minLen: 1, returnLine: 18 },
  "quickselect": { run: quickselect, name: "quickselect", minimum: 0, minLen: 1, returnLine: 17 },
  "kmp-search": { run: kmp, name: "kmp", minimum: 0, minLen: 1, returnLine: 14 },
  "z-algorithm": { run: zArray, name: "zArray", minimum: 0, minLen: 1, returnLine: 13 },
  "manacher": { run: manacher, name: "manacher", minimum: 0, minLen: 1, returnLine: 14 },
};
