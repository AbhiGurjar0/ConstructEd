import type { InputValue, LessonInput } from "./schema";

export type ParsedInput = { ok: true; value: InputValue } | { ok: false; error: string };

/** Turn what the learner typed into a checked input value for the lesson. */
export function parseInput(input: LessonInput, raw: string): ParsedInput {
  const text = raw.trim();

  if (input.type === "number") {
    if (text.length === 0) return { ok: false, error: `Enter a value for ${input.name}.` };
    const value = Number(text);
    if (!Number.isFinite(value)) return { ok: false, error: `${input.name} must be a number.` };
    if (input.integer && !Number.isInteger(value)) {
      return { ok: false, error: `${input.name} must be a whole number.` };
    }
    if (input.min !== undefined && value < input.min) {
      return { ok: false, error: `${input.name} must be at least ${input.min}.` };
    }
    if (input.max !== undefined && value > input.max) {
      return { ok: false, error: `${input.name} must be at most ${input.max}.` };
    }
    return { ok: true, value };
  }

  if (input.type === "string") {
    if (text.length === 0) return { ok: false, error: `Enter a value for ${input.name}.` };
    if (input.maxLength !== undefined && text.length > input.maxLength) {
      return {
        ok: false,
        error: `${input.name} can have at most ${input.maxLength} characters.`,
      };
    }
    return { ok: true, value: text };
  }

  // numberArray
  const parts = text.split(/[\s,]+/).filter(Boolean);
  if (parts.length === 0) {
    return { ok: false, error: `Enter numbers separated by commas for ${input.name}.` };
  }
  const numbers = parts.map(Number);
  if (numbers.some((n) => !Number.isFinite(n))) {
    return { ok: false, error: `${input.name} must be numbers separated by commas.` };
  }
  if (input.maxLength !== undefined && numbers.length > input.maxLength) {
    return { ok: false, error: `${input.name} can have at most ${input.maxLength} items.` };
  }
  const limits = input.items;
  if (limits && (numbers.length < limits.minLength ||
    numbers.some(n => !Number.isInteger(n) || n < limits.min || n > limits.max))) {
    return { ok: false, error: inputHelpText(input) };
  }
  return { ok: true, value: numbers };
}

export function stringifyInput(value: InputValue): string {
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

/** One-line hint under the input box. */
export function inputHelpText(input: LessonInput): string {
  if (input.type === "number") {
    const kind = input.integer ? "whole number" : "number";
    if (input.min !== undefined && input.max !== undefined) {
      return `${input.name} is a ${kind} from ${input.min} to ${input.max}.`;
    }
    if (input.min !== undefined) return `${input.name} is a ${kind} of at least ${input.min}.`;
    if (input.max !== undefined) return `${input.name} is a ${kind} of at most ${input.max}.`;
    return `${input.name} is a ${kind}.`;
  }
  if (input.type === "string") {
    return input.maxLength !== undefined
      ? `${input.name} can have up to ${input.maxLength} characters.`
      : `${input.name} is text.`;
  }
  if (input.items) {
    return `Enter ${input.items.minLength}–${input.maxLength} whole numbers from ${input.items.min} to ${input.items.max}, separated by commas.`;
  }
  return input.maxLength !== undefined
    ? `${input.name} is a comma-separated list of up to ${input.maxLength} numbers.`
    : `${input.name} is a comma-separated list of numbers.`;
}
