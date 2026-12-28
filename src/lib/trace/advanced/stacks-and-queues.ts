import type { Show } from "./record";

export function largestRectangle(a: number[], show: Show) { // Find the largest rectangle that fits under adjacent bars of unit width.
  const stack: number[] = []; // Store positions so the width can be calculated later.
  show(2, { stack });
  let best = 0; // Start with zero area before examining any bars.
  show(3, { best, stack });
  for (let i = 0; i <= a.length; i++) { // Visit each bar and one extra position to finish pending rectangles.
    show(4, { i, best, stack }, { i });
    while (stack.length && (i === a.length || a[stack[stack.length - 1]] > a[i])) { // Close taller bars until the stack is ordered again.
      show(5, { i, best, stack }, { i });
      const j = stack.pop()!; // The removed bar supplies the height of a candidate.
      show(6, { j, stack, best }, { i, j });
      const left = stack.length ? stack[stack.length - 1] : -1; // A missing smaller bar to the left acts like a wall at position −1.
      show(7, { left, j, best, stack }, { left, j });
      best = Math.max(best, a[j] * (i - left - 1)); // Multiply the height by the number of positions strictly between the walls.
      show(8, { best, j, stack }, { i, j });
    } // All taller bars now have their final widths.
    if (i < a.length) stack.push(i); // Save the current real bar for a future right boundary.
    show(10, { stack, best }, { i });
  } // Every real bar has been processed.
  return best; // Send back the largest area.
} // The call is over. Its local names disappear and the caller receives the answer.

export function sumOfMinimums(a: number[], show: Show) { // Add up the smallest value in every contiguous slice without listing all the slices.
  const values: number[] = [], counts: number[] = []; // Each value shares a position with the number of slices it represents.
  show(2, { values, counts });
  let ending = 0, total = 0; // Separate the sum ending here from the sum across all endpoints.
  show(3, { ending, total });
  for (let i = 0; i < a.length; i++) { // Extend the slices by one value.
    show(4, { i, ending, total, values }, { i });
    let count = 1; // The single new number forms a slice on its own.
    show(5, { count, values, total }, { i });
    while (values.length && values[values.length - 1] >= a[i]) { // Merge groups whose minimum is replaced by this value.
      show(6, { count, values, ending }, { i });
      const size = counts.pop()!; // Take the number of slices in the last group.
      show(7, { size, counts, ending }, { i });
      ending -= values.pop()! * size; // Remove that group’s old contribution.
      show(8, { ending, size, values }, { i });
      count += size; // The new value takes over those slices.
      show(9, { count, size, values }, { i });
    } // Remaining groups have smaller minima.
    values.push(a[i]); counts.push(count); // Store the new group and its size at matching positions.
    show(11, { values, counts }, { i });
    ending += a[i] * count; // Include one copy of this minimum for each slice in the group.
    show(12, { ending, count, values }, { i });
    total += ending; // Add all slices ending at this index exactly once.
    show(13, { total, ending, values }, { i });
  } // Every endpoint has contributed.
  return total; // Return the sum of all slice minima.
} // The call is over. Its local names disappear and the caller receives the answer.

export function rainWater(a: number[], show: Show) { // Measure how much water fits between bars after a storm.
  let l = 0, r = a.length - 1; // Place one pointer at each outside wall.
  show(2, { l, r }, { l, r });
  let left = 0, right = 0, water = 0; // Track both high walls and all water counted so far.
  show(3, { left, right, water }, { l, r });
  while (l < r) { // Continue until the two pointers meet.
    show(4, { l, r, water }, { l, r });
    if (a[l] <= a[r]) { // The right boundary is high enough to settle the left side.
      show(5, { left, water }, { l, r });
      left = Math.max(left, a[l]); // Keep the tallest wall seen from the left.
      show(6, { left, water }, { l });
      water += left - a[l]; // The gap below that wall fills with water.
      show(7, { water, left }, { l });
      l++; // Move past the measured bar.
      show(8, { l, water }, { l, r });
    } else { // A shorter right boundary lets us settle that side instead.
      show(9, { right, water }, { l, r });
      right = Math.max(right, a[r]); // Update the highest wall seen from the right.
      show(10, { right, water }, { r });
      water += right - a[r]; // Add the depth at the right pointer.
      show(11, { water, right }, { r });
      r--; // Move one position toward the left.
      show(12, { r, water }, { l, r });
    } // One bar is complete.
  } // The meeting point needs no more water.
  return water; // Return the total number of units trapped.
} // The call is over. Its local names disappear and the caller receives the answer.

export function windowMax(a: number[], show: Show) { // Find the largest value in every window of three neighboring numbers.
  const q: number[] = [], out: number[] = []; // Keep promising positions in q and completed maxima in out.
  show(2, { q, out });
  for (let i = 0; i < a.length; i++) { // Slide the right edge one cell at a time.
    show(3, { i, q, out }, { i });
    if (q.length && q[0] <= i - 3) q.shift(); // Remove the oldest candidate when it leaves the width-three window.
    show(4, { q, out }, { i });
    while (q.length && a[q[q.length - 1]] <= a[i]) { // A smaller or equal older value cannot win a future window.
      show(5, { i, q }, { i, back: q[q.length-1] });
      q.pop(); // Drop that candidate from the back.
      show(6, { q, i }, { i });
    } // The remaining candidates decrease in value.
    q.push(i); // Add the newest index at the back.
    show(8, { q, out }, { i });
    if (i >= 2) out.push(a[q[0]]); // Once three values are available, copy the front value to the output.
    show(9, { out, q }, { max: q[0], i });
  } // Every full window has an answer.
  return out; // Return all window maxima from left to right.
} // The call is over. Its local names disappear and the caller receives the answer.

export function shortestSum(a: number[], show: Show) { // Find the shortest nonempty slice totaling at least 7, even when some values are negative.
  const sums = [0], q = [0]; // Prefix zero represents taking no numbers. The queue holds prefix positions.
  show(2, { sums, q });
  let head = 0, best = a.length + 1; // A length larger than the input marks an unanswered search.
  show(3, { head, best });
  for (let i = 0; i < a.length; i++) { // Extend the prefix by one cell.
    show(4, { i, best }, { i });
    const sum = sums[i] + a[i]; // Compute the new total from the previous prefix.
    show(5, { sum, sums }, { i });
    sums.push(sum); // Save the prefix at position i + 1.
    show(6, { sums, sum }, { i });
    while (head < q.length && sum - sums[q[head]] >= 7) { // The earliest remaining start makes a qualifying slice.
      show(7, { head, q, sum }, { start: q[head], i });
      best = Math.min(best, i + 1 - q[head]); // Compare the length with the shortest seen so far.
      show(8, { best, head, q }, { start: q[head], i });
      head++; // Retire this start after using its earliest qualifying end.
      show(9, { head, best }, { i });
    } // No further start at the front qualifies yet.
    while (head < q.length && sums[q[q.length - 1]] >= sum) { // Later starts with smaller sums are better candidates.
      show(11, { head, q, sum }, { i });
      q.pop(); // Remove a dominated candidate.
      show(12, { q, sum }, { i });
    } // Live prefixes now increase strictly.
    q.push(i + 1); // Offer the new prefix as a future start.
    show(14, { q, head, best }, { i });
  } // All endpoints have been tried.
  return best > a.length ? -1 : best; // Return −1 only if no qualifying slice exists.
} // The call is over. Its local names disappear and the caller receives the answer.
