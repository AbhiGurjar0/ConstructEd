import type { LessonSummary } from "./summary";

export type LessonSearchResult = {
  match: LessonSummary | null;
  suggestions: LessonSummary[];
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function phraseMatches(phrase: string, paddedQuery: string, queryTokens: string[]): boolean {
  if (phrase.includes(" ")) {
    return paddedQuery.includes(` ${phrase} `);
  }
  if (paddedQuery.includes(` ${phrase} `)) return true;
  return queryTokens.some(
    (token) => token === phrase || (phrase.length >= 4 && token.startsWith(phrase)),
  );
}

/**
 * Plain-language topic matching for the Home search box (Step A5).
 * A lesson matches when the question contains one of its keywords, title or topic words.
 * If nothing matches, we return the three closest lessons as friendly suggestions.
 */
export function findLessonForQuery(rawQuery: string, lessons: LessonSummary[]): LessonSearchResult {
  const query = normalize(rawQuery);
  if (!query) return { match: null, suggestions: lessons.slice(0, 3) };

  const paddedQuery = ` ${query} `;
  const queryTokens = query.split(" ").filter(Boolean);

  const scored = lessons.map((lesson, index) => {
    const phrases = new Set<string>();
    const addPhrase = (value: string) => {
      const normalized = normalize(value);
      if (normalized.length >= 2) phrases.add(normalized);
    };
    addPhrase(lesson.topic);
    addPhrase(lesson.title);
    addPhrase(lesson.category);
    for (const keyword of lesson.keywords) addPhrase(keyword);

    let strong = false;
    let score = 0;
    for (const phrase of phrases) {
      if (!phraseMatches(phrase, paddedQuery, queryTokens)) continue;
      strong = true;
      const words = phrase.split(" ").length;
      score += words > 1 ? 2 + words : 1.5;
    }
    if (query === normalize(lesson.topic) || query === normalize(lesson.title)) {
      strong = true;
      score += 5;
    }

    // Weak overlap used only to order suggestions when nothing matches.
    const haystackText = normalize(`${lesson.title} ${lesson.summary} ${lesson.keywords.join(" ")}`);
    const haystack = new Set(haystackText.split(" ").filter((word) => word.length >= 4));
    const overlap = queryTokens.filter((token) => token.length >= 4 && haystack.has(token)).length;

    return { lesson, score, strong, overlap, index };
  });

  const matching = scored.filter((row) => row.strong);
  if (matching.length > 0) {
    matching.sort((a, b) => b.score - a.score || a.index - b.index);
    return { match: matching[0].lesson, suggestions: [] };
  }

  const suggestions = [...scored]
    .sort((a, b) => b.overlap - a.overlap || a.index - b.index)
    .slice(0, 3)
    .map((row) => row.lesson);

  return { match: null, suggestions };
}
