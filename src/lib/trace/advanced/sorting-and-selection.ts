import type { Show } from "./record";

export function heapSort(a: number[], show: Show) { // Sort values by building a max heap and repeatedly moving its largest item to the end.
  let size = a.length, start = Math.floor(size / 2); // Leaves are already valid heaps. Start just beyond the last parent.
  show(2, { size, start });
  while (size > 1) { // First repair each parent. Then extract the maximum until one value remains.
    show(3, { size, start });
    if (start > 0) { // During construction there is another parent to repair.
      show(4, { start, size });
      start--; // Move backward to the next parent.
      show(5, { start, size }, { parent: start });
    } else { // With all parents repaired, the root is the maximum.
      size--; // Shorten the active heap to reserve the final slot.
      show(7, { size }, { last: size });
      [a[0], a[size]] = [a[size], a[0]]; // Swap the root with the last unsorted cell.
      show(8, { size }, { root: 0, last: size });
    } // Repair begins at the chosen parent or at the new root.
    let i = start; // Follow the displaced value as it moves down the tree.
    show(10, { i, size }, { i });
    while (2 * i + 1 < size) { // Stop at a leaf with no remaining children.
      show(11, { i, size }, { i });
      let child = 2 * i + 1; // Start with the left child.
      show(12, { child, i }, { child, i });
      if (child + 1 < size && a[child + 1] > a[child]) child++; // Prefer the right child when it exists and is larger.
      show(13, { child, i }, { child, i });
      if (a[i] >= a[child]) break; // A parent at least as large as both children needs no repair.
      [a[i], a[child]] = [a[child], a[i]]; // Let the larger child rise and move the parent down.
      show(15, { i, child }, { i, child });
      i = child; // Continue below the new parent.
      show(16, { i, size }, { i });
    } // This subtree is now ordered.
  } // The remaining single element is already in place.
  return a; // Return the ascending array.
} // The call is over. Its local names disappear and the caller receives the answer.

export function inversions(a: number[], show: Show) { // Count pairs that are out of order by merging increasingly large sorted runs.
  let count = 0; // No reversed pairs have been counted yet.
  show(2, { count });
  for (let width = 1; width < a.length; width *= 2) { // Double the size of the sorted runs after each pass.
    show(3, { width, count });
    for (let l = 0; l + width < a.length; l += 2 * width) { // Pick two adjacent runs that both contain values.
      show(4, { l, width }, { l });
      const m = l + width, r = Math.min(l + 2 * width, a.length); // Stop the last run at the array boundary.
      show(5, { m, r }, { l, m });
      const left = a.slice(l, m), right = a.slice(m, r); // Copy both runs so overwriting the array is safe.
      show(6, { left, right }, { l, m });
      let i = 0, j = 0; // Each copy gets its own read position.
      show(7, { i, j, count });
      for (let k = l; k < r; k++) { // Fill the merged region from left to right.
        show(8, { k, count }, { k });
        if (j === right.length || (i < left.length && left[i] <= right[j])) { // Choose the left when it is smaller or the right run is empty.
          show(9, { i, j }, { k });
          a[k] = left[i++]; // Copy a left item and advance its position.
          show(10, { i, count }, { k });
        } else { // A smaller right item beats all remaining left values.
          show(11, { i, j }, { k });
          count += left.length - i; // Add exactly the number of unread left entries.
          show(12, { count, i, left }, { k });
          a[k] = right[j++]; // Copy the winning right item.
          show(13, { j, count }, { k });
        } // One more merged position is correct.
      } // The two runs are now a single sorted run.
    } // All pairs at this width are complete.
  } // No larger split remains.
  return count; // Return the number of inverted pairs.
} // The call is over. Its local names disappear and the caller receives the answer.

export function quickselect(a: number[], show: Show) { // Find the lower median by partitioning the array and following just one side.
  const target = Math.floor((a.length - 1) / 2); // Pick the lower middle rank when the length is even.
  show(2, { target }, { target });
  let l = 0, r = a.length - 1; // Begin with the full range.
  show(3, { l, r }, { l, r });
  while (l < r) { // Partition until the target sits in a one-cell range.
    show(4, { l, r, target }, { l, r });
    const pivot = a[r]; // Reserve the rightmost value as the pivot.
    show(5, { pivot, target }, { r });
    let p = l; // Position p is the first free slot for smaller values.
    show(6, { p, pivot }, { p });
    for (let i = l; i < r; i++) { // Scan everything before the pivot.
      show(7, { i, p, pivot }, { i, p });
      if (a[i] < pivot) { // Only smaller items join the left region.
        show(8, { i, pivot }, { i });
        [a[p], a[i]] = [a[i], a[p]]; // Exchange the smaller value with the first free slot.
        show(9, { p, i }, { p, i });
        p++; // Extend the packed region by one.
        show(10, { p, pivot }, { p });
      } // Larger or equal values stay on the other side.
    } // All values have been compared with the pivot.
    [a[p], a[r]] = [a[r], a[p]]; // Put the pivot in its final rank.
    show(13, { p, target }, { p, r });
    if (p === target) break; // Stop once the pivot is the desired value.
    if (p < target) l = p + 1; else r = p - 1; // Continue on the only side that can contain the target rank.
    show(15, { l, r, target }, { l, r });
  } // The target position is settled.
  return a[target]; // Read the lower median.
} // The call is over. Its local names disappear and the caller receives the answer.
