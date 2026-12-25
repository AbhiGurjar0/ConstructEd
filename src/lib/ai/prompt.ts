import type { ChatMessage } from "./llm";

/** The five general 3D parts an AI "any concept" lesson may use (PRD). */
export const GENERAL_COMPONENTS = [
  "blocks",
  "stack",
  "tree",
  "arrows",
  "tokens",
] as const;

export type GeneralComponent = (typeof GENERAL_COMPONENTS)[number];

export function isGeneralComponent(value: string): value is GeneralComponent {
  return (GENERAL_COMPONENTS as readonly string[]).includes(value);
}

const SYSTEM_PROMPT = [
  "You are Concept3D's lesson planner.",
  "A learner typed a concept. Turn it into ONE lesson file as a JSON object only.",
  "The app renders the lesson with a fixed 3D viewer: it never runs code you write and never renders random 3D.",
  "Use only the five general 3D parts in the components list: blocks, stack, tree, arrows, tokens.",
  "A lesson has chapters (short explanation text) and a trace (ordered steps).",
  "The trace uses call events to create labelled blocks in a tree and return events to send a value token back to the parent.",
  "Never invent facts. If the concept is too large, simplify honestly. Write in plain English, no markdown.",
].join(" ");

const RULES = [
  "Return ONE JSON object with exactly these top-level fields: version, topic, title, summary, keywords, category, difficulty, reviewStatus, components, chapters, trace.",
  'version must be "1".',
  "topic must be a short kebab-case id (for example how-a-bill-becomes-a-law).",
  "title (max 80 characters) and summary (max 240 characters) are plain text.",
  "keywords is 3 to 10 short search phrases from the learner's question and the concept.",
  "category is one short lowercase word or phrase, difficulty is beginner, intermediate or advanced.",
  'reviewStatus must be "ai-generated".',
  "components is a non-empty list chosen ONLY from: blocks, stack, tree, arrows, tokens.",
  "chapters has 3 to 5 entries. Each has title (max 80 chars), text (max 600 chars, 2 to 3 short sentences), and optionally focusComponent from the chosen components.",
  "Do not include code or input.",
  "trace has 3 to 24 entries. Every entry needs type, description (max 240 chars), and the fields for its type:",
  '  {"type":"call","id":1,"parent":null,"name":"Step name","args":[],"description":"..."}',
  '  {"type":"return","id":1,"value":"result","description":"..."}',
  '  {"type":"update","name":"variable","value":1,"description":"..."}',
  '  {"type":"move","from":"place A","to":"place B","value":1,"description":"..."}',
  "  args is a list of up to 8 simple values (number, string, boolean, null).",
  "  Call ids are unique positive whole numbers. The first call has parent null.",
  "  A nested call must set parent to the id of the call that is currently active.",
  "  Return the active call before returning its parent (last in, first out). Each id returns at most once and return ids must exist.",
  "  Use call and return mostly; update and move are optional. Do not use array, queue, or callTree/callStack components.",
  "  Start with a call event. Keep the trace easy to follow: one idea per step.",
  "Output only the JSON object. No markdown fences, no comments.",
].join("\n");

export function buildLessonMessages(query: string): ChatMessage[] {
  const user = [
    `Learner's concept: ${query}`,
    "",
    "Create a 3D lesson file for this concept.",
    "",
    "Rules:",
    RULES,
    "",
    "Example shape (use your own concept, names and text):",
    JSON.stringify(
      {
        version: "1",
        topic: "merge-sort",
        title: "Merge sort in steps",
        summary: "Split a list into smaller pieces, sort them, then merge them back in order.",
        keywords: ["merge sort", "sorting", "divide and conquer"],
        category: "algorithms",
        difficulty: "beginner",
        reviewStatus: "ai-generated",
        components: ["blocks", "tree", "tokens"],
        chapters: [
          {
            title: "The big idea",
            text: "Merge sort divides a list into halves until each piece is tiny. Then it merges the pieces back in sorted order.",
            focusComponent: "blocks",
          },
          {
            title: "Splitting",
            text: "The list keeps splitting into smaller halves. Each split is a new branch in the tree.",
            focusComponent: "tree",
          },
          {
            title: "Merging",
            text: "Two sorted halves are combined by repeatedly taking the smaller front item. The merged list flows back up.",
            focusComponent: "tokens",
          },
        ],
        trace: [
          {
            type: "call",
            id: 1,
            parent: null,
            name: "Merge sort",
            args: [],
            description: "Start with the whole list.",
          },
          {
            type: "call",
            id: 2,
            parent: 1,
            name: "Sort left half",
            args: [],
            description: "Split off the left half and sort it first.",
          },
          {
            type: "return",
            id: 2,
            value: "left half sorted",
            description: "The left half is sorted and comes back to the parent.",
          },
          {
            type: "call",
            id: 3,
            parent: 1,
            name: "Sort right half",
            args: [],
            description: "Now sort the right half in the same way.",
          },
          {
            type: "return",
            id: 3,
            value: "right half sorted",
            description: "The right half is sorted and comes back.",
          },
          {
            type: "return",
            id: 1,
            value: "merged sorted list",
            description: "Merge both sorted halves into one sorted list.",
          },
        ],
      },
      null,
      2,
    ),
  ].join("\n");
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: user },
  ];
}

export function buildRepairMessages(
  query: string,
  previousResponse: unknown,
  errors: string[],
): ChatMessage[] {
  let previous = "";
  try {
    previous = JSON.stringify(previousResponse).slice(0, 12_000);
  } catch {
    previous = String(previousResponse);
  }
  const errorList = errors.slice(0, 12).map((error) => `- ${error}`).join("\n");
  const user = [
    `Learner's concept: ${query}`,
    "",
    "The lesson file you returned failed validation with these errors:",
    errorList || "- invalid lesson file",
    "",
    "Previous response:",
    previous,
    "",
    "Fix every error and return the corrected full JSON object only.",
    "",
    "Rules:",
    RULES,
  ].join("\n");
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: user },
  ];
}
