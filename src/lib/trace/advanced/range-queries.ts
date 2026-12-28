import type { Show } from "./record";

export function countSmaller(a: number[], show: Show) { // Count how many strictly smaller numbers occur after each position using a binary indexed tree.
  const tree = Array(11).fill(0); // Reserve index zero and create a frequency tree for ten possible digits.
  show(2, { tree });
  const out = Array(a.length).fill(0); // Reserve a count for each original position.
  show(3, { out });
  for (let i = a.length - 1; i >= 0; i--) { // Visit values from right to left so the tree describes the suffix.
    show(4, { i, out }, { i });
    let j = a[i]; // The current rank is a[i] + 1. Start the query just below that rank.
    show(5, { j, tree }, { i });
    while (j > 0) { // Add disjoint blocks until the prefix is exhausted.
      show(6, { j, out }, { i });
      out[i] += tree[j]; // Include all previously inserted digits in this block.
      show(7, { out, j }, { i });
      j -= j & -j; // Removing the lowest set bit jumps to the next prefix block.
      show(8, { j, out }, { i });
    } // The count at this index is complete.
    j = a[i] + 1; // Convert the digit to a positive tree index.
    show(10, { j }, { i });
    while (j < tree.length) { // Follow every enclosing block in the tree.
      show(11, { j, tree }, { i });
      tree[j]++; // Insert this digit into the current block.
      show(12, { tree, j }, { i });
      j += j & -j; // Adding the lowest set bit jumps to a larger block.
      show(13, { j }, { i });
    } // All affected counts now include this digit.
  } // Every suffix has been queried.
  return out; // Read the counts in original order.
} // The call is over. Its local names disappear and the caller receives the answer.

export function rangeMax(a: number[], show: Show) { // Build a segment tree and find the maximum strictly between the first and last cells.
  const n = a.length, tree = Array(2 * a.length).fill(0); // Reserve an array whose second half holds the leaves.
  show(2, { n, tree });
  for (let i = 0; i < n; i++) { // Copy each value into the leaf layer.
    show(3, { i }, { i });
    tree[i + n] = a[i]; // Place the original value at its tree position.
    show(4, { tree, i }, { i });
  } // All leaves are ready.
  for (let i = n - 1; i > 0; i--) { // Build parents in reverse order so their children already exist.
    show(6, { i, tree });
    tree[i] = Math.max(tree[2 * i], tree[2 * i + 1]); // The larger child wins each comparison.
    show(7, { tree, i });
  } // The root at position 1 holds the overall maximum.
  let l = n + 1, r = 2 * n - 1, best = 0; // Skip the outside leaves. Zero is safe because inputs are nonnegative.
  show(9, { l, r, best }, { first: 1, last: n-2 });
  while (l < r) { // Continue until there are no uncovered nodes.
    show(10, { l, r, best });
    if (l % 2) best = Math.max(best, tree[l++]); // An odd left node cannot be paired within this range. Include it now.
    show(11, { best, l, tree });
    if (r % 2) best = Math.max(best, tree[--r]); // If the right bound is odd, take the leaf just before it.
    show(12, { best, r, tree });
    l = Math.floor(l / 2); r = Math.floor(r / 2); // Move both remaining boundaries to the parent level.
    show(13, { l, r, best });
  } // The selected blocks cover the entire requested interval.
  return best; // Return the maximum among the included leaves.
} // The call is over. Its local names disappear and the caller receives the answer.

export function splitArray(a: number[], show: Show) { // Divide a sequence into two nonempty consecutive groups while minimizing the larger group sum.
  let low = Math.max(...a), high = a.reduce((s, x) => s + x, 0); // Bound the answer between the largest item and the full total.
  show(2, { low, high });
  while (low < high) { // Keep shrinking the interval of possible limits.
    show(3, { low, high });
    const limit = Math.floor((low + high) / 2); // Test the midpoint as the maximum allowed group sum.
    show(4, { limit, low, high });
    let groups = 1, sum = 0; // Begin an empty first group.
    show(5, { groups, sum, limit });
    for (let i = 0; i < a.length; i++) { // Try to include each next item in its original order.
      show(6, { i, groups, sum }, { i });
      if (sum + a[i] > limit) { // A sum over the limit forces a new group.
        show(7, { limit, sum }, { i });
        groups++; sum = 0; // Close the old group and restart its running total.
        show(8, { groups, sum }, { i });
      } // The next item now fits.
      sum += a[i]; // Add the current value to its assigned group.
      show(10, { sum, groups, limit }, { i });
    } // The greedy scan used the fewest groups for this limit.
    if (groups > 2) low = limit + 1; else high = limit; // Reject an impossible limit or keep this feasible one as an upper bound.
    show(12, { low, high, groups });
  } // Both boundaries agree.
  return low; // The smallest feasible maximum is the answer.
} // The call is over. Its local names disappear and the caller receives the answer.
