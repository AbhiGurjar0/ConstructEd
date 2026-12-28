import type { Show } from "./record";

export function burst(a: number[], show: Show) { // Choose a bursting order that earns the most coins. Each burst pays the product of the balloon and its two surviving neighbors.
  const n = a.length, x = [1, ...a, 1]; // Pad the list with two fixed neighbors.
  show(2, { n, x });
  const dp = Array.from({length: n + 2}, () => Array(n + 2).fill(0)); // Cell dp[l][r] will store the best score strictly inside two boundaries.
  show(3, { row: dp[0] });
  for (let gap = 2; gap <= n + 1; gap++) { // A gap of two contains one balloon. Increase the gap after finishing every range.
    show(4, { gap });
    for (let l = 0; l + gap <= n + 1; l++) { // Slide the left boundary through all valid positions.
      show(5, { l, gap }, { first: l });
      const r = l + gap; // Calculate the right boundary in the padded list.
      show(6, { l, r }, { first: l, last: r-2 });
      for (let k = l + 1; k < r; k++) { // Try each interior balloon as the last one to burst.
        show(7, { l, r, k }, { last: k-1 });
        const gain = dp[l][k] + dp[k][r] + x[l] * x[k] * x[r]; // Combine both solved sides with the reward for the last balloon.
        show(8, { gain, l, r, k }, { last: k-1 });
        dp[l][r] = Math.max(dp[l][r], gain); // Keep the highest reward in this row at column r.
        show(9, { row: dp[l], gain, r }, { last: k-1 });
      } // Every possible last balloon has competed.
    } // All ranges of this size are complete.
  } // The widest range covers every balloon.
  return dp[0][n + 1]; // Read the answer between the two fixed neighbors.
} // The call is over. Its local names disappear and the caller receives the answer.

export function matrixChain(a: number[], show: Show) { // Minimize the number of scalar multiplications needed to multiply a chain of compatible matrices.
  const n = a.length; // There is one more dimension than there are matrices.
  show(2, { n });
  const dp = Array.from({length: n}, () => Array(n).fill(0)); // A single matrix costs zero because there is nothing to multiply.
  show(3, { row: dp[0] });
  for (let width = 2; width < n; width++) { // Begin with two matrices and build longer products.
    show(4, { width });
    for (let l = 0; l + width < n; l++) { // Choose the first dimension of this chain.
      show(5, { l, width }, { l });
      const r = l + width; // The final dimension fixes the number of output columns.
      show(6, { l, r }, { l, r });
      dp[l][r] = Number.MAX_SAFE_INTEGER; // Start with an unlimited cost so the first real choice wins.
      show(7, { l, r }, { l, r });
      for (let k = l + 1; k < r; k++) { // Try every split between these endpoints.
        show(8, { l, k, r }, { k });
        const cost = dp[l][k] + dp[k][r] + a[l] * a[k] * a[r]; // Pay for the two smaller products and their final multiplication.
        show(9, { cost, l, k, r }, { k });
        dp[l][r] = Math.min(dp[l][r], cost); // Save the cheaper grouping at column r.
        show(10, { row: dp[l], r, cost }, { k });
      } // All final splits have been considered.
    } // This chain length is complete.
  } // The entire chain now has a cost.
  return dp[0][n - 1]; // Read the cheapest complete product.
} // The call is over. Its local names disappear and the caller receives the answer.

export function palindromeCuts(a: number[], show: Show) { // Cut a sequence into the fewest pieces that each read the same forwards and backwards.
  const n = a.length, cuts = Array(n).fill(0); // Store the best cut count for each prefix.
  show(2, { cuts, n });
  const pal = Array.from({length: n}, () => Array(n).fill(0)); // Use 1 to mark ranges that read the same in both directions.
  show(3, { row: pal[0] });
  for (let r = 0; r < n; r++) { // Extend the prefix to end at r.
    show(4, { r, cuts }, { r });
    cuts[r] = r; // Cutting every gap gives a valid starting answer.
    show(5, { cuts, r }, { r });
    for (let l = 0; l <= r; l++) { // Consider every possible start for the final piece.
      show(6, { l, r, cuts }, { l, r });
      if (a[l] === a[r] && (r - l < 2 || pal[l + 1][r - 1])) { // Match both ends and check the smaller interior when one exists.
        show(7, { l, r }, { l, r });
        pal[l][r] = 1; // Record the matching range for future checks.
        show(8, { row: pal[l], r }, { l, r });
        cuts[r] = Math.min(cuts[r], l === 0 ? 0 : cuts[l - 1] + 1); // Add one cut before the final piece unless it starts at zero.
        show(9, { cuts, l, r }, { l, r });
      } // A failed match leaves the old answer unchanged.
    } // Every possible final piece has been checked.
  } // The last prefix covers the full input.
  return cuts[n - 1]; // Return the minimum number of cuts.
} // The call is over. Its local names disappear and the caller receives the answer.

export function optimalGame(a: number[], show: Show) { // Two players take turns choosing an end coin. Compute the first player’s score advantage under perfect play.
  const dp = a.slice(); // With one coin, the player to move gets its whole value.
  show(2, { dp });
  for (let size = 2; size <= a.length; size++) { // Solve increasingly long sections of the row.
    show(3, { size, dp });
    for (let l = 0; l + size <= a.length; l++) { // Sweep from left to right to preserve the old answers.
      show(4, { l, size }, { l });
      const r = l + size - 1; // Locate the other available coin.
      show(5, { l, r }, { l, r });
      const left = a[l] - dp[l + 1]; // Take the left coin and subtract the opponent’s best advantage.
      show(6, { left, dp }, { l });
      const right = a[r] - dp[l]; // Evaluate taking the right coin in the same way.
      show(7, { right, left }, { r });
      dp[l] = Math.max(left, right); // Keep the better move in the entry for this start.
      show(8, { dp, left, right }, { l, r });
    } // This interval length is solved.
  } // Only the full interval remains relevant.
  return dp[0]; // A positive final margin favors the first player.
} // The call is over. Its local names disappear and the caller receives the answer.

export function stockProfit(a: number[], show: Show) { // Maximize profit from at most two purchases and two sales while holding at most one share.
  let buy1 = -a[0], buy2 = -a[0]; // A purchase on day zero leaves a negative cash balance.
  show(2, { buy1, buy2 }, { day: 0 });
  let sell1 = 0, sell2 = 0; // Trading is optional, so zero profit is always possible.
  show(3, { sell1, sell2 }, { day: 0 });
  for (let i = 1; i < a.length; i++) { // Consider every later day in chronological order.
    show(4, { i, sell1, sell2 }, { i });
    buy1 = Math.max(buy1, -a[i]); // Keep the cheapest first purchase so far.
    show(5, { buy1, sell1, buy2, sell2 }, { i });
    sell1 = Math.max(sell1, buy1 + a[i]); // Either wait or sell the first share today.
    show(6, { sell1, buy1, buy2, sell2 }, { i });
    buy2 = Math.max(buy2, sell1 - a[i]); // Use the first profit to fund a second purchase.
    show(7, { buy2, sell1, buy1, sell2 }, { i });
    sell2 = Math.max(sell2, buy2 + a[i]); // Either wait or sell the second share today.
    show(8, { sell2, buy2, sell1, buy1 }, { i });
  } // All prices have been considered.
  return sell2; // Return the best profit with up to two completed trades.
} // The call is over. Its local names disappear and the caller receives the answer.

export function lis(a: number[], show: Show) { // Find the length of the longest strictly increasing subsequence while allowing skipped positions.
  const tails: number[] = []; // Each slot records the lowest last value found for a particular length.
  show(2, { tails });
  for (let i = 0; i < a.length; i++) { // Read the original values in order.
    show(3, { i, tails }, { i });
    let l = 0, r = tails.length; // Search the range of tail positions, including a possible new slot.
    show(4, { l, r, tails }, { i });
    while (l < r) { // Continue until the insertion point is fixed.
      show(5, { l, r, tails }, { i });
      const m = Math.floor((l + r) / 2); // Take the middle position in tails.
      show(6, { m, tails }, { i });
      if (tails[m] < a[i]) l = m + 1; else r = m; // Move right past a smaller tail. Otherwise keep searching for an earlier replacement.
      show(7, { l, r, tails }, { i });
    } // The first suitable slot is l.
    tails[l] = a[i]; // Replace the ending or append one new length.
    show(9, { tails, l }, { i });
  } // Every input value has had a chance to extend the sequence.
  return tails.length; // Each slot corresponds to one achievable length.
} // The call is over. Its local names disappear and the caller receives the answer.
