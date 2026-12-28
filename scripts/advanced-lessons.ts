import { readFileSync } from "node:fs";
import { join } from "node:path";
import { validateLesson } from "../src/lib/lesson/schema";
import { runTrace } from "../src/lib/trace/runners";
import { MAX_ITEMS } from "../src/lib/trace/advanced/record";
import { programs } from "../src/lib/trace/advanced/programs";
import topics from "../src/lib/trace/advanced/topics.json";

// Each teaching statement carries its own explanation. Hide the TypeScript
// annotations and recorder calls, and fail the build if a line number drifts.
function readSource(category: string, name: string) {
  const source = readFileSync(join(process.cwd(), "src/lib/trace/advanced", category + ".ts"), "utf8");
  const start = source.indexOf("export function " + name + "(");
  if (start < 0) throw new Error("Missing function " + name);
  const code: string[] = [];
  const lineExplanations: string[] = [];
  for (const row of source.slice(start).split("\n")) {
    const call = row.match(/^\s+show\((\d+),/);
    if (call) {
      if (Number(call[1]) !== code.length) throw new Error(`Check recorder line in ${name}: ${row}`);
      continue;
    }
    const [statement, explanation] = row.split(" // ");
    if (!explanation) throw new Error(`Missing explanation in ${name}: ${row}`);
    code.push(statement.replace(/^export /, "").replace(", show: Show", "")
      .replaceAll(": number[]", "").replaceAll(".pop()!", ".pop()"));
    lineExplanations.push(explanation);
    if (statement === "}") break;
  }
  return { code, lineExplanations };
}

export function buildAdvancedLessons() {
  return topics.map(({ topic, view, title, category, keywords, input, summary, idea, cost, questions }) => {
    const program = programs[topic];
    const source = readSource(category, program.name);
    if (!source.code[program.returnLine - 1]?.trim().startsWith("return ")) {
      throw new Error("Incorrect return line for " + topic);
    }
    const trace = runTrace(topic, input);
    const result = validateLesson({
      version: "1", topic, title, category, keywords, summary, difficulty: "advanced",
      reviewStatus: "reviewed", components: ["array"], ...source, trace,
      input: { type: "numberArray", name: "a", default: input, maxLength: MAX_ITEMS,
        items: { min: program.minimum, max: 9, minLength: program.minLen } },
      data: { view, array: input, questions: questions.map(([index, prompt, explanation]) => ({ index, prompt, explanation })) },
      chapters: [
        { title: "The problem", text: summary + " Start with [" + input.join(", ") + "]." },
        { title: "How it works", text: idea },
        { title: "Time and space", text: cost },
        { title: "Check the result", text: trace.at(-1)!.description + " Try changing the input in Simulate and predict the new answer before playing." },
      ],
    });
    if (!result.ok) throw new Error(topic + " " + result.errors.join(", "));
    return result.lesson;
  });
}
