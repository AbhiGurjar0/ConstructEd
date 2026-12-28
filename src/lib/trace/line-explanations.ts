/** One plain-language explanation per displayed source line, including braces. */
export const queueLines = [
  "A function is a named set of instructions. This one is called ticketCounter. The name people inside ( ) stands for the input. The opening { starts the instructions.",
  "An array is a list. [] makes an empty one and = gives it the name queue. const means we keep the same list, even as we add or remove people.",
  "A variable is a name for a value. let creates one we can change. We set served to 0 because nobody has a ticket yet. The semicolon ends this instruction.",
  "A loop repeats instructions. for…of takes one letter from people at a time, in order. Each turn, const gives that letter the name person. The { starts the loop.",
  "The dot lets us use a list action. push(person) adds the current person to the back of the queue. Anyone already waiting keeps their place.",
  "if asks a yes-or-no question. queue.length counts the people waiting. >= means “at least”. Only run lines 7 and 8 if two or more people are waiting.",
  "shift() removes the first person from the list. The empty parentheses mean we don’t need to say who. The person at the front gets the ticket.",
  "The person has left the queue, but we still need to count them. served += 1 is short for served = served + 1. It adds one to the old count.",
  "This } closes the if that began on line 6. Only the two indented instructions inside those braces depend on the answer being yes.",
  "This } closes the for loop that began on line 4. Go back to line 4 to check for another arrival.",
  "while means “keep repeating as long as this is true”. The > sign means “greater than”. If queue.length is above zero, someone is waiting. Run lines 12 and 13.",
  "Take the first person out of the queue. We use shift() again because the person who arrived first must still be served first.",
  "Add one to served for the person we just helped. The counter keeps its earlier value between turns.",
  "This } closes the while loop. Go back to line 11 and check the length again. When the queue is empty, continue to line 15.",
  "return ends the function and sends the number in served back to whoever asked for the answer.",
  "This } matches the { on line 1. It marks the end of the function’s instructions. It doesn’t serve anyone or change the answer.",
];

export const factorialLines = [
  "A function is a named set of instructions. This one is called fact. The name n stands for the number we give it. The opening { begins the instructions.",
  "if checks a condition. <= means “less than or equal to”. When n is 1 or smaller, return 1 sends back the answer immediately. This stopping rule is the base case.",
  "The star means multiply. fact(n - 1) asks the same function to solve a smaller problem. This call waits for that answer, multiplies it by n, then returns the result.",
  "This } matches the opening { on line 1. It marks the end of the function. The return instructions on lines 2 and 3 supply the answer.",
];

export const searchLines = [
  "A function is a named set of instructions. binarySearch takes two inputs. arr is a list of numbers sorted from smallest to largest. target is the number we want to find.",
  "An index is a position in a list. JavaScript starts counting positions at 0. let creates a name we can update. lo keeps track of the first position still worth checking.",
  "arr.length counts the numbers. Because the first position is 0, the last position is one less than the count. We call this right edge hi.",
  "while repeats the instructions inside the braces. <= means “less than or equal to”. If lo and hi are equal, one position is still left to check.",
  "Add the two positions and divide by 2. Math.floor rounds down to a whole number. const gives that middle position the name mid for this turn.",
  "arr[mid] reads the number at the middle position. === checks whether it equals the target. If it does, return sends back the position where we found the target.",
  "The < sign means “less than”. If the middle number is too small, everything to its left is too small too. Move lo one place past mid.",
  "else means “otherwise”. The middle number must be too large. Move hi one position to the left of mid to rule out this number and everything bigger.",
  "This } closes the loop. Go back to line 4 and check whether any positions are still left to search.",
  "Reaching this line means we ran out of positions. return sends back −1 to mean “not found”. Valid positions start at 0.",
  "This } closes the function that began on line 1. It marks the boundary of the code. It doesn’t run another search.",
];
