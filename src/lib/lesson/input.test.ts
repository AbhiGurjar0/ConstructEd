import { describe, expect, it } from "vitest";
import type { LessonInput } from "./schema";
import { inputHelpText, parseInput, stringifyInput } from "./input";

const numberInput: LessonInput = {
  name: "n",
  type: "number",
  integer: true,
  default: 3,
  min: 1,
  max: 10,
};

const stringInput: LessonInput = {
  name: "people",
  type: "string",
  default: "ABCD",
  maxLength: 8,
};

const arrayInput: LessonInput = {
  name: "nums",
  type: "numberArray",
  default: [1, 2],
  maxLength: 3,
};

describe("parseInput — number", () => {
  it("accepts a whole number inside the limits", () => {
    expect(parseInput(numberInput, "5")).toEqual({ ok: true, value: 5 });
    expect(parseInput(numberInput, " 10 ")).toEqual({ ok: true, value: 10 });
  });

  it("rejects non-numbers, decimals and out-of-range values", () => {
    expect(parseInput(numberInput, "")).toMatchObject({ ok: false });
    expect(parseInput(numberInput, "abc")).toEqual({ ok: false, error: "n must be a number." });
    expect(parseInput(numberInput, "2.5")).toEqual({ ok: false, error: "n must be a whole number." });
    expect(parseInput(numberInput, "0")).toEqual({ ok: false, error: "n must be at least 1." });
    expect(parseInput(numberInput, "11")).toEqual({ ok: false, error: "n must be at most 10." });
  });
});

describe("parseInput — string", () => {
  it("accepts text up to maxLength", () => {
    expect(parseInput(stringInput, "ABCD")).toEqual({ ok: true, value: "ABCD" });
    expect(parseInput(stringInput, "XYZ")).toEqual({ ok: true, value: "XYZ" });
  });

  it("rejects empty or too long text", () => {
    expect(parseInput(stringInput, "  ")).toMatchObject({ ok: false });
    expect(parseInput(stringInput, "ABCDEFGHI")).toEqual({
      ok: false,
      error: "people can have at most 8 characters.",
    });
  });
});

describe("parseInput — numberArray", () => {
  it("parses comma or space separated numbers", () => {
    expect(parseInput(arrayInput, "4, 2, 9")).toEqual({ ok: true, value: [4, 2, 9] });
    expect(parseInput(arrayInput, "1 2")).toEqual({ ok: true, value: [1, 2] });
  });

  it("rejects empty, non-numeric or too many items", () => {
    expect(parseInput(arrayInput, "")).toMatchObject({ ok: false });
    expect(parseInput(arrayInput, "1, x")).toMatchObject({ ok: false });
    expect(parseInput(arrayInput, "1,2,3,4")).toEqual({
      ok: false,
      error: "nums can have at most 3 items.",
    });
  });
});

describe("formatting helpers", () => {
  it("stringifyInput prints arrays and scalars", () => {
    expect(stringifyInput(5)).toBe("5");
    expect(stringifyInput("ABCD")).toBe("ABCD");
    expect(stringifyInput([1, 2, 3])).toBe("1, 2, 3");
  });

  it("inputHelpText describes the limits", () => {
    expect(inputHelpText(numberInput)).toBe("n is a whole number from 1 to 10.");
    expect(inputHelpText(stringInput)).toBe("people can have up to 8 characters.");
    expect(inputHelpText(arrayInput)).toBe("nums is a comma-separated list of up to 3 numbers.");
  });
});
