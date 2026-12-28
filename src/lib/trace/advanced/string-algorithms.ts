import type { Show } from "./record";

export function kmp(a: number[], show: Show) { // Find the first copy of the pattern 1, 2, 1 in a sequence of digits without rewinding the text.
  const pattern = [1, 2, 1], prefix = [0, 0, 1]; // The fixed pattern has one nonempty border. Its first and last 1 match.
  show(2, { pattern, prefix });
  let j = 0, found = -1; // Track the matched length and mark the answer as missing.
  show(3, { j, found });
  for (let i = 0; i < a.length; i++) { // Read one digit at a time.
    show(4, { i, j, pattern }, { i });
    while (j && a[i] !== pattern[j]) { // The current digit broke a partial match.
      show(5, { i, j }, { i });
      j = prefix[j - 1]; // Keep the longest reusable prefix of the matched portion.
      show(6, { j, prefix }, { i });
    } // The digit can now be checked against the shorter match.
    if (a[i] === pattern[j]) j++; // Extend the match when this digit is the expected one.
    show(8, { j, pattern }, { i });
    if (j === pattern.length) { // All pattern digits have matched consecutively.
      show(9, { j, i }, { i });
      found = i + 1 - j; // Subtract the matched length from the position after the match.
      show(10, { found, j }, { start: found, i });
      break; // Stop at the first occurrence.
    } // A partial match continues on the next iteration.
  } // The scan has ended.
  return found; // Return the starting index or −1 when absent.
} // The call is over. Its local names disappear and the caller receives the answer.

export function zArray(a: number[], show: Show) { // For every starting position, measure how many digits match the beginning of the sequence.
  const z = Array(a.length).fill(0); // Allocate one match length per starting index.
  show(2, { z });
  let l = 0, r = 0; // Track a matched interval with an exclusive right boundary.
  show(3, { l, r });
  for (let i = 1; i < a.length; i++) { // Try each position after the first as a new prefix start.
    show(4, { i, z }, { i });
    if (i < r) z[i] = Math.min(r - i, z[i - l]); // Reuse an earlier answer only as far as the known interval allows.
    show(5, { z, l, r }, { i });
    while (i + z[i] < a.length && a[z[i]] === a[i + z[i]]) { // Compare the next prefix symbol with the next unverified symbol.
      show(6, { i, z }, { first: z[i], next: i+z[i] });
      z[i]++; // Count one more matching digit.
      show(7, { z, i }, { i });
    } // A mismatch or the end fixes this match length.
    if (i + z[i] > r) { // Remember the match if it reaches farther right.
      show(9, { r, z }, { i });
      l = i; r = i + z[i]; // Move both boundaries to the new match.
      show(10, { l, r, z }, { l, end: r-1 });
    } // Shorter matches keep the previous boundary.
  } // Every start has a recorded length.
  return z; // Return the prefix match lengths.
} // The call is over. Its local names disappear and the caller receives the answer.

export function manacher(a: number[], show: Show) { // Find the radius of the longest odd-length palindrome centered on each digit, counting the center itself.
  const radius = Array(a.length).fill(0); // Reserve space for one radius per center.
  show(2, { radius });
  let l = 0, r = -1; // Start with no known palindrome and an inclusive right edge.
  show(3, { l, r });
  for (let i = 0; i < a.length; i++) { // Move the center from left to right.
    show(4, { i, radius }, { i });
    let k = i > r ? 1 : Math.min(radius[l + r - i], r - i + 1); // Start with the center alone or the safe part of its mirrored radius.
    show(5, { k, l, r }, { i });
    while (i >= k && i + k < a.length && a[i - k] === a[i + k]) { // Expand only if both outside digits exist and agree.
      show(6, { k, i }, { left: i-k, right: i+k });
      k++; // A matching pair adds one to the radius.
      show(7, { k, i }, { i });
    } // Stop at a boundary or mismatch.
    radius[i] = k; // Save the largest verified radius for this center.
    show(9, { radius, k }, { i });
    if (i + k - 1 > r) { // Check whether this palindrome reaches a new rightmost position.
      show(10, { i, k }, { i });
      l = i - k + 1; r = i + k - 1; // Store its first and last positions for mirror lookups.
      show(11, { l, r, radius }, { l, r });
    } // Keep the best known interval.
  } // Each center is complete.
  return radius; // Return the array of odd palindrome radii.
} // The call is over. Its local names disappear and the caller receives the answer.
