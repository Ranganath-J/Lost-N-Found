// Minimum score (0-100) required to show a candidate as a possible match
const THRESHOLD = 25;

// Common filler words ignored when comparing lost/found item descriptions
const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "in",
  "at",
  "on",
  "of",
  "and",
  "my",
  "i",
  "it",
  "near",
  "lost",
  "found",
  "with",
  "has",
  "have",
  "was",
  "to",
  "from",
  "for",
  "this",
  "that",
  "there",
  "please",
  "help",
  "if",
  "any",
  "someone",
  "anyone",
  "or",
  "by",
  "as",
  "left",
  "missing",
]);

// Convert text into a deduplicated array of normalized keywords
function tokenize(text = "") {
  const cleaned = String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .trim();

  if (!cleaned) return [];

  const tokens = cleaned
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word))
    .map((word) => {
      // Light stemming: strip plural trailing "s" (keep short words and "ss" endings)
      if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) {
        return word.slice(0, -1);
      }
      return word;
    });

  return Array.from(new Set(tokens));
}

// Compute a 0-100 similarity score and human-readable reasons between two posts
function scoreMatch(sourcePost, candidatePost) {
  const sourceTokens = new Set(
    sourcePost.keywords && sourcePost.keywords.length > 0
      ? sourcePost.keywords
      : tokenize(`${sourcePost.title} ${sourcePost.description}`)
  );

  const candidateTokens = new Set(
    candidatePost.keywords && candidatePost.keywords.length > 0
      ? candidatePost.keywords
      : tokenize(`${candidatePost.title} ${candidatePost.description}`)
  );

  // 1. Jaccard similarity of keyword sets (weight 60)
  const sharedKeywords = [...sourceTokens].filter((t) => candidateTokens.has(t));
  const unionSize = new Set([...sourceTokens, ...candidateTokens]).size;
  const textScore = unionSize === 0 ? 0 : sharedKeywords.length / unionSize;

  // 2. Category match (weight 15)
  const categoryScore = sourcePost.category === candidatePost.category ? 1 : 0;

  // 3. Location token overlap (weight 15)
  const locA = new Set(tokenize(sourcePost.location));
  const locB = new Set(tokenize(candidatePost.location));
  const sharedLocations = [...locA].filter((t) => locB.has(t));
  const locationScore = sharedLocations.length > 0 ? 1 : 0;

  // 4. Date proximity within 30 days (weight 10)
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysApart =
    Math.abs(new Date(sourcePost.date) - new Date(candidatePost.date)) / msPerDay;
  const dateScore = Math.max(0, 1 - daysApart / 30);

  const total = Math.round(
    60 * textScore + 15 * categoryScore + 15 * locationScore + 10 * dateScore
  );

  const reasons = [];
  if (categoryScore === 1) {
    reasons.push("Same category");
  }
  if (sharedLocations.length > 0) {
    reasons.push(`Similar location (${sharedLocations.join(", ")})`);
  }
  if (sharedKeywords.length > 0) {
    reasons.push(`Keywords: ${sharedKeywords.slice(0, 5).join(", ")}`);
  }
  if (daysApart <= 3) {
    reasons.push("Reported within 3 days");
  }

  return { score: total, reasons };
}

// Rank candidate posts against sourcePost and return the top 5 above THRESHOLD
function findMatches(sourcePost, candidates, threshold = THRESHOLD) {
  return candidates
    .map((candidate) => {
      const { score, reasons } = scoreMatch(sourcePost, candidate);
      return { post: candidate, score, reasons };
    })
    .filter((item) => item.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

module.exports = {
  THRESHOLD,
  STOP_WORDS,
  tokenize,
  scoreMatch,
  findMatches,
};
