import { z } from "zod";

/**
 * Lesson-file contract (Step A2).
 *
 * A lesson is plain JSON: explanation chapters, the components to show, the
 * code (optional), the input it was built for, and a `trace` of steps.
 *
 * Design rule: the player ONLY reads `trace`. Play, pause, step forward and
 * step back are all just a change of `stepIndex` — nothing is recomputed, so
 * rewinding is always exact.
 */

export const LESSON_VERSION = "1" as const;

/** The fixed 3D component library. General parts first, then specialised ones. */
export const COMPONENT_IDS = [
  "blocks",
  "stack",
  "tree",
  "arrows",
  "tokens",
  "callTree",
  "callStack",
  "array",
  "queue",
] as const;

export const ComponentIdSchema = z.enum(COMPONENT_IDS);
export type ComponentId = z.infer<typeof ComponentIdSchema>;

/** Values that can appear in arguments, return values and variables. */
export const PrimitiveSchema = z.union([z.number(), z.string(), z.boolean(), z.null()]);
export type Primitive = z.infer<typeof PrimitiveSchema>;

/** A value a learner can enter as the lesson input. */
export type InputValue = number | string | number[];

export const ArrayValueSchema = z.union([z.number(), z.string()]);
export type ArrayValue = z.infer<typeof ArrayValueSchema>;

const ArrayViewSchema = z.enum([
  "histogram", "minimums", "rain", "window", "shortest", "balloons", "matrix",
  "palindrome", "coins", "prices", "rising", "fenwick", "segments", "split",
  "heap", "merge", "partition", "pattern", "prefix", "mirror",
]);
export type ArrayView = z.infer<typeof ArrayViewSchema>;

/** Static data a component needs (for example the sorted array for binary search). */
export const LessonDataSchema = z.strictObject({
  view: ArrayViewSchema.optional(),
  array: z.array(ArrayValueSchema).min(1).max(32).optional(),
  questions: z.array(z.strictObject({
    index: z.number().int().nonnegative(),
    prompt: z.string().min(1).max(240),
    explanation: z.string().min(1).max(240),
  })).min(3).max(5).optional(),
});

export const ChapterSchema = z.strictObject({
  title: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(600),
  /** Optional component the camera should focus on in the Explain page. */
  focusComponent: ComponentIdSchema.optional(),
});
export type Chapter = z.infer<typeof ChapterSchema>;

export const InputSchema = z.strictObject({
  name: z.string().trim().min(1).max(40),
  type: z.enum(["number", "string", "numberArray"]),
  default: z.union([z.number(), z.string(), z.array(z.number())]),
  /** Only for `number` inputs: true when only whole numbers are allowed. */
  integer: z.boolean().optional(),
  /** Inclusive limits for `number` inputs. */
  min: z.number().int().optional(),
  max: z.number().int().optional(),
  items: z.strictObject({
    minLength: z.number().int().positive(), min: z.number().int(), max: z.number().int(),
  }).optional(),
  /** Maximum length for `string` or `numberArray` inputs. */
  maxLength: z.number().int().positive().optional(),
});
export type LessonInput = z.infer<typeof InputSchema>;

const LineSchema = z.number().int().min(1);
const DescriptionSchema = z.string().trim().min(1).max(240);
// Operations between 3D events. Values come from the running program, never
// from parsing the explanation or evaluating the displayed source.
const Identifier = z.string().trim().min(1).max(40);
const RuntimeValue = z.union([PrimitiveSchema, z.array(ArrayValueSchema).max(32)]);
const Reads = z.array(Identifier).max(8).optional();
const Effect = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("define"), name: Identifier, parameters: z.array(Identifier).max(8) }),
  z.strictObject({ kind: z.literal("enter"), args: z.array(RuntimeValue).max(8) }),
  z.strictObject({ kind: z.literal("create"), reads: Reads, name: Identifier, value: RuntimeValue, source: Identifier }),
  z.strictObject({ kind: z.literal("end"), name: Identifier }),
  z.strictObject({ kind: z.literal("check"), reads: Reads, expression: Identifier, result: z.boolean(), next: Identifier }),
  z.strictObject({ kind: z.literal("evaluate"), reads: Reads, expression: Identifier, value: PrimitiveSchema, source: Identifier }),
]);
const LineNoteSchema = z.strictObject({
  line: LineSchema, description: DescriptionSchema, effect: Effect.optional(),
});
export type LineNote = z.infer<typeof LineNoteSchema>;

const EventBase = {
  /** Source lines visited since the previous scene change. */
  before: z.array(LineNoteSchema).max(80).optional(),
  /** Plain-language one-liner shown for every step. Required for accessibility. */
  description: DescriptionSchema,
  /** 1-based line in `code`, when the lesson shows code. */
  line: LineSchema.optional(),
};

/** A function call starts. `id` is stable for the whole trace. */
export const CallEventSchema = z.strictObject({
  ...EventBase,
  type: z.literal("call"),
  id: z.number().int().positive(),
  parent: z.number().int().positive().nullable(),
  name: z.string().trim().min(1).max(60).optional(),
  args: z.array(PrimitiveSchema).max(8),
});

/** A call finishes and hands a value back to its parent. */
export const ReturnEventSchema = z.strictObject({
  ...EventBase,
  type: z.literal("return"),
  id: z.number().int().positive(),
  value: PrimitiveSchema,
});

/** A comparison, e.g. binary search checking the middle element. */
export const CompareEventSchema = z.strictObject({
  ...EventBase,
  type: z.literal("compare"),
  indices: z.array(z.number().int().nonnegative()).min(1).max(2),
  values: z.array(PrimitiveSchema).min(1).max(2),
  target: PrimitiveSchema.optional(),
  outcome: z.enum(["less", "equal", "greater"]).optional(),
});

/** An item or token moves between two places. */
export const MoveEventSchema = z.strictObject({
  ...EventBase,
  type: z.literal("move"),
  from: z.string().trim().min(1).max(80),
  to: z.string().trim().min(1).max(80),
  value: PrimitiveSchema.optional(),
  index: z.number().int().nonnegative().optional(),
});

/** An item joins the back of a queue. */
export const EnqueueEventSchema = z.strictObject({
  ...EventBase,
  type: z.literal("enqueue"),
  value: PrimitiveSchema,
  label: z.string().trim().min(1).max(60).optional(),
});

/** The item at the front of a queue leaves. */
export const DequeueEventSchema = z.strictObject({
  ...EventBase,
  type: z.literal("dequeue"),
  value: PrimitiveSchema,
  label: z.string().trim().min(1).max(60).optional(),
});

const SnapshotSchema = z.strictObject({
  cells: z.array(z.number()).min(1).max(7),
  pointers: z.record(Identifier, z.number().int().nonnegative()),
  locals: z.record(Identifier, z.union([z.number(), z.array(z.number()).max(32)])),
});
export type Snapshot = z.infer<typeof SnapshotSchema>;

/** A variable or cell changes value. */
export const UpdateEventSchema = z.strictObject({
  ...EventBase,
  type: z.literal("update"),
  snapshot: SnapshotSchema.optional(),
  name: z.string().trim().min(1).max(60),
  value: PrimitiveSchema,
});

export const TraceEventSchema = z.discriminatedUnion("type", [
  CallEventSchema,
  ReturnEventSchema,
  CompareEventSchema,
  MoveEventSchema,
  EnqueueEventSchema,
  DequeueEventSchema,
  UpdateEventSchema,
]);

export const TRACE_EVENT_TYPES = [
  "call",
  "return",
  "compare",
  "move",
  "enqueue",
  "dequeue",
  "update",
] as const;

export type TraceEvent = z.infer<typeof TraceEventSchema>;
export type TraceEventType = TraceEvent["type"];

export const REVIEW_STATUSES = ["reviewed", "draft", "ai-generated"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

const TopicSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "topic must be kebab-case (for example factorial)");

export const LessonSchema = z.strictObject({
  version: z.literal(LESSON_VERSION),
  topic: TopicSchema,
  title: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(240).optional(),
  /** Extra search words so plain-language questions can find this lesson. */
  keywords: z.array(z.string().trim().min(1).max(40)).max(16).optional(),
  category: z.string().trim().min(1).max(40),
  difficulty: z.enum(DIFFICULTIES),
  reviewStatus: z.enum(REVIEW_STATUSES),
  components: z.array(ComponentIdSchema).min(1).max(8),
  chapters: z.array(ChapterSchema).min(1).max(12),
  /** Source lines shown in the code panel; trace `line` is 1-based into this. */
  code: z.array(z.string().max(200)).min(1).max(80).optional(),
  lineExplanations: z.array(z.string().trim().min(1).max(500)).min(1).max(80).optional(),
  /** Verified DSA lessons have one input; AI "any concept" lessons may omit it. */
  input: InputSchema.optional(),
  /** Component-specific static data (e.g. the array for binary search). */
  data: LessonDataSchema.optional(),
  trace: z.array(TraceEventSchema).min(1).max(500),
});

export type Lesson = z.infer<typeof LessonSchema>;

type Issue = { path: readonly PropertyKey[]; message: string };

/** Turn validator issues into stable, human-readable lines like `trace.0.line: ...`. */
export function formatIssues(issues: readonly Issue[]): string[] {
  return issues.map((issue) => {
    const path = issue.path.map(String).join(".");
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}

/**
 * Checks the schema cannot express on its own:
 * - components are unique
 * - `input.default` matches `input.type` and its limits
 * - trace links are valid (parents exist and are active, returns match the
 *   active call in LIFO order, ids are not reused)
 * - every `line` points into `code`
 */
export function checkLessonIntegrity(lesson: Lesson): string[] {
  const errors: string[] = [];

  const seenComponents = new Set<string>();
  lesson.components.forEach((component, i) => {
    if (seenComponents.has(component)) {
      errors.push(`components.${i}: duplicate component "${component}"`);
    }
    seenComponents.add(component);
  });

  if (lesson.lineExplanations && lesson.lineExplanations.length !== lesson.code?.length) {
    errors.push("lineExplanations: provide exactly one explanation for each line of code");
  }
  if (lesson.data?.questions?.some(q => q.index >= (lesson.data?.array?.length ?? 0))) {
    errors.push("data.questions: each answer must point to an input cell");
  }
  if (lesson.input) checkInput(lesson.input, errors);
  checkTrace(lesson, errors);
  return errors;
}

function checkInput(input: LessonInput, errors: string[]): void {
  const { default: value, min, max, maxLength } = input;
  const limits = input.items;
  if (limits && (!Array.isArray(value) || value.length < limits.minLength ||
    value.some(x => !Number.isInteger(x) || x < limits.min || x > limits.max))) {
    errors.push("input.items: the default must meet the array length and integer limits");
  }

  if (input.type === "number") {
    if (typeof value !== "number") {
      errors.push(`input.default: expected a number for a number input`);
      return;
    }
    if (!Number.isFinite(value)) errors.push("input.default: must be a finite number");
    if (input.integer && !Number.isInteger(value)) {
      errors.push("input.default: must be a whole number");
    }
    if (min !== undefined && max !== undefined && min > max) {
      errors.push("input.min: cannot be greater than input.max");
    }
    if (min !== undefined && value < min) {
      errors.push(`input.default: ${value} is less than the minimum ${min}`);
    }
    if (max !== undefined && value > max) {
      errors.push(`input.default: ${value} is greater than the maximum ${max}`);
    }
    if (maxLength !== undefined) {
      errors.push("input.maxLength: only applies to string or numberArray inputs");
    }
    return;
  }

  if (input.integer !== undefined) {
    errors.push("input.integer: only applies to number inputs");
  }
  if (input.type === "string") {
    if (typeof value !== "string") {
      errors.push("input.default: expected a string for a string input");
      return;
    }
    if (maxLength !== undefined && value.length > maxLength) {
      errors.push(`input.default: length ${value.length} is greater than maxLength ${maxLength}`);
    }
    if (min !== undefined || max !== undefined) {
      errors.push("input.min / input.max: only apply to number inputs");
    }
    return;
  }

  // numberArray
  if (!Array.isArray(value) || value.some((n) => typeof n !== "number")) {
    errors.push("input.default: expected an array of numbers for a numberArray input");
    return;
  }
  if (maxLength !== undefined && value.length > maxLength) {
    errors.push(`input.default: length ${value.length} is greater than maxLength ${maxLength}`);
  }
  if (min !== undefined || max !== undefined) {
    errors.push("input.min / input.max: only apply to number inputs");
  }
}

function checkTrace(lesson: Lesson, errors: string[]): void {
  const calls = new Set<number>();
  const returned = new Set<number>();
  const active: number[] = [];
  const codeLength = lesson.code?.length ?? 0;

  lesson.trace.forEach((event, i) => {
    const at = `trace.${i}`;

    if (event.type === "update" && event.snapshot) {
      const { cells, pointers } = event.snapshot;
      if (event.name !== "a" && event.name !== "result" && !Object.hasOwn(event.snapshot.locals, event.name)) {
        errors.push(`${at}.snapshot: missing value for ${event.name}`);
      }
      if (cells.length !== lesson.data?.array?.length || Object.values(pointers).some(i => i >= cells.length)) {
        errors.push(`${at}.snapshot: check array size and pointer positions`);
      }
    }
    event.before?.forEach((note, index) => {
      if (note.line > codeLength) errors.push(`${at}.before.${index}.line: missing source line`);
    });
    if (event.line !== undefined) {
      if (lesson.code === undefined) {
        errors.push(`${at}.line: line ${event.line} needs a code panel, but the lesson has no code`);
      } else if (event.line > codeLength) {
        errors.push(`${at}.line: line ${event.line} is past the end of code (${codeLength} lines)`);
      }
    }

    switch (event.type) {
      case "call": {
        if (calls.has(event.id)) {
          errors.push(`${at}.id: duplicate call id ${event.id}`);
        }
        if (event.parent !== null) {
          const top = active[active.length - 1];
          if (event.parent === event.id) {
            errors.push(`${at}.parent: a call cannot be its own parent`);
          } else if (!calls.has(event.parent)) {
            errors.push(`${at}.parent: parent call ${event.parent} has not started yet`);
          } else if (returned.has(event.parent)) {
            errors.push(`${at}.parent: parent call ${event.parent} already returned`);
          } else if (top !== event.parent) {
            errors.push(
              `${at}.parent: parent call ${event.parent} is not the active call${top === undefined ? "" : ` (call ${top})`}`,
            );
          }
        } else if (active.length > 0) {
          errors.push(
            `${at}.parent: root call ${event.id} starts while call ${active[active.length - 1]} is still active`,
          );
        }
        calls.add(event.id);
        active.push(event.id);
        break;
      }

      case "return": {
        if (!calls.has(event.id)) {
          errors.push(`${at}.id: return refers to unknown call ${event.id}`);
        } else if (returned.has(event.id)) {
          errors.push(`${at}.id: call ${event.id} already returned`);
        } else {
          const top = active[active.length - 1];
          if (top !== event.id) {
            errors.push(`${at}.id: call ${event.id} cannot return while call ${top} is still active`);
          }
          const pos = active.lastIndexOf(event.id);
          if (pos !== -1) active.splice(pos, 1);
          returned.add(event.id);
        }
        break;
      }

      case "compare": {
        if (event.indices.length !== event.values.length) {
          errors.push(
            `${at}: compare has ${event.indices.length} indices but ${event.values.length} values`,
          );
        }
        break;
      }

      default:
        break;
    }
  });
}

export type LessonValidationResult =
  | { ok: true; lesson: Lesson }
  | { ok: false; errors: string[] };

/** Parse and check a lesson file. Never throws; returns readable errors. */
export function validateLesson(input: unknown): LessonValidationResult {
  const parsed = LessonSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, errors: formatIssues(parsed.error.issues) };
  }
  const integrityErrors = checkLessonIntegrity(parsed.data);
  if (integrityErrors.length > 0) {
    return { ok: false, errors: integrityErrors };
  }
  return { ok: true, lesson: parsed.data };
}
