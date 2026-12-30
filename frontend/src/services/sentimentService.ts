import { MOCK_MODEL_METRICS } from "@/data/mockMetrics";
import { apiConfig, apiRequest } from "@/services/api";
import type {
  AnalyzeReviewRequest,
  InfluentialWord,
  ModelEvaluationMetrics,
  SentimentResult,
} from "@/types/sentiment";

const POSITIVE_LEXICON: Record<string, number> = {
  masterpiece: 1.85,
  unforgettable: 1.6,
  brilliant: 1.55,
  extraordinary: 1.5,
  mesmerizing: 1.55,
  luminous: 1.35,
  exquisitely: 1.4,
  exquisite: 1.4,
  triumph: 1.5,
  poetic: 1.3,
  poetry: 1.25,
  staggering: 1.35,
  absorbing: 1.35,
  electrifying: 1.4,
  fearless: 1.25,
  intoxicating: 1.4,
  astonishing: 1.45,
  remarkable: 1.3,
  wonderful: 1.35,
  excellent: 1.5,
  amazing: 1.3,
  beautiful: 1.25,
  gorgeous: 1.25,
  moving: 1.25,
  haunting: 0.9,
  tender: 1.0,
  tenderness: 1.05,
  classic: 1.3,
  witty: 1.15,
  generous: 1.0,
  comforting: 0.95,
  joy: 1.25,
  essential: 1.15,
  sincere: 1.1,
  gripping: 1.35,
  taut: 0.95,
  authentic: 1.05,
  humane: 1.1,
  grace: 1.0,
  sharp: 0.9,
  layered: 0.8,
  commanding: 1.1,
  towering: 1.2,
  monumental: 1.2,
  impressive: 1.1,
  great: 1.05,
  good: 0.85,
  loved: 1.35,
  love: 1.2,
  best: 1.3,
  superb: 1.45,
  sublime: 1.55,
  flawless: 1.6,
  compelling: 1.25,
  captivating: 1.35,
  riveting: 1.4,
  heartfelt: 1.2,
  delightful: 1.25,
  charming: 1.05,
  genius: 1.45,
  outstanding: 1.45,
  phenomenal: 1.5,
  indelible: 1.2,
  breathtaking: 1.55,
  precision: 0.95,
  rigorous: 0.85,
  visual: 0.45,
  cinematic: 0.65,
  elegance: 1.15,
  restraint: 0.75,
};

const NEGATIVE_LEXICON: Record<string, number> = {
  lifeless: -1.75,
  forgettable: -1.6,
  worst: -1.9,
  awful: -1.65,
  terrible: -1.65,
  horrible: -1.65,
  tedious: -1.55,
  unimaginative: -1.5,
  boring: -1.55,
  dull: -1.35,
  flat: -1.3,
  hollow: -1.4,
  derivative: -1.3,
  bloated: -1.35,
  incoherent: -1.5,
  clunky: -1.35,
  awkward: -1.15,
  muddy: -1.2,
  exhausting: -1.35,
  smug: -1.15,
  unfunny: -1.4,
  painfully: -1.25,
  silliness: -1.1,
  chore: -1.35,
  unbearable: -1.65,
  wooden: -1.4,
  misfire: -1.55,
  jarring: -1.2,
  repetitive: -1.4,
  indifferent: -1.15,
  stall: -1.1,
  bleak: -0.95,
  overlong: -1.2,
  repetition: -1.05,
  clinical: -0.8,
  hurried: -0.95,
  rushes: -0.85,
  rushed: -0.95,
  frantic: -0.9,
  numbs: -1.05,
  sidelines: -0.85,
  cliches: -1.25,
  cliché: -1.25,
  clichés: -1.25,
  uninspired: -1.45,
  drags: -1.25,
  mercilessly: -0.8,
  predictable: -1.1,
  bad: -1.15,
  weak: -1.15,
  poor: -1.2,
  disappointing: -1.4,
  disappointed: -1.35,
  waste: -1.65,
  mess: -1.35,
  cheap: -1.0,
  shallow: -1.2,
  pretentious: -1.25,
  zero: -0.95,
  baffling: -1.1,
  hate: -1.4,
  hated: -1.5,
  terribly: -1.4,
  trash: -1.7,
  garbage: -1.75,
  mediocre: -1.25,
  lazy: -1.25,
  overused: -1.0,
  slow: -0.6,
};

const NEGATORS = new Set([
  "not",
  "no",
  "never",
  "neither",
  "nor",
  "hardly",
  "barely",
  "without",
  "far",
  "zero",
  "dont",
  "don't",
  "isnt",
  "isn't",
  "wasnt",
  "wasn't",
  "didnt",
  "didn't",
  "doesnt",
  "doesn't",
  "cant",
  "can't",
  "nothing",
]);

const INTENSIFIERS: Record<string, number> = {
  very: 1.25,
  truly: 1.35,
  deeply: 1.3,
  utterly: 1.4,
  absolutely: 1.45,
  astonishingly: 1.4,
  devastatingly: 1.35,
  remarkably: 1.3,
  extremely: 1.4,
  painfully: 1.3,
  completely: 1.35,
  quietly: 1.05,
  profoundly: 1.35,
};

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

function deterministicJitter(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return ((Math.abs(hash) % 100) / 100 - 0.5) * 0.24;
}

export function simulateSentimentAnalysis(text: string): SentimentResult {
  const start = performance.now();
  const normalized = text.toLowerCase();
  const rawTokens = normalized
    .replace(/[^\p{L}\p{N}'’-]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

  let score = 0;
  const wordMap = new Map<
    string,
    { totalWeight: number; occurrences: number; display: string }
  >();

  for (let i = 0; i < rawTokens.length; i++) {
    const token = rawTokens[i];
    const baseWeight =
      POSITIVE_LEXICON[token] ?? NEGATIVE_LEXICON[token] ?? undefined;

    if (baseWeight === undefined) continue;

    // Look back up to 2 tokens for negation or intensifier
    const prev1 = rawTokens[i - 1] ?? "";
    const prev2 = rawTokens[i - 2] ?? "";
    const isNegated = NEGATORS.has(prev1) || NEGATORS.has(prev2);
    const intensifier =
      INTENSIFIERS[prev1] ?? (NEGATORS.has(prev1) ? 1 : (INTENSIFIERS[prev2] ?? 1));

    let effectiveWeight = baseWeight * intensifier;
    let label = token;

    if (isNegated) {
      effectiveWeight = -baseWeight * 0.85;
      label = `${NEGATORS.has(prev1) ? prev1 : prev2} ${token}`;
    }

    score += effectiveWeight;

    const existing = wordMap.get(label);
    if (existing) {
      existing.totalWeight += effectiveWeight;
      existing.occurrences += 1;
    } else {
      wordMap.set(label, {
        totalWeight: effectiveWeight,
        occurrences: 1,
        display: label,
      });
    }
  }

  // Fallback subtle heuristic when no lexicon keywords match
  if (wordMap.size === 0) {
    const exclamationBoost = (text.match(/!/g) ?? []).length * 0.25;
    score = deterministicJitter(text) + (text.length > 100 ? 0.22 : -0.15) + exclamationBoost;
  } else {
    score += deterministicJitter(text);
  }

  const posProbRaw = sigmoid(score * 0.88);
  const clampedPos = Math.min(0.985, Math.max(0.015, posProbRaw));
  const positiveProbability = Number((clampedPos * 100).toFixed(1));
  const negativeProbability = Number((100 - positiveProbability).toFixed(1));
  const sentiment = positiveProbability >= 50 ? "positive" : "negative";
  const confidence =
    sentiment === "positive" ? positiveProbability : negativeProbability;

  const influentialWords: InfluentialWord[] = Array.from(wordMap.values())
    .sort((a, b) => Math.abs(b.totalWeight) - Math.abs(a.totalWeight))
    .slice(0, 8)
    .map((entry) => ({
      word: entry.display,
      weight: Number(
        Math.max(-0.98, Math.min(0.98, entry.totalWeight / 2)).toFixed(2)
      ),
      polarity: entry.totalWeight >= 0 ? "positive" : "negative",
      occurrences: entry.occurrences,
    }));

  const latencyMs = Math.max(12, Math.round(performance.now() - start + 34));

  return {
    sentiment,
    confidence,
    positiveProbability,
    negativeProbability,
    influentialWords,
    source: "mock",
    modelVersion: "demo-lexicon-v1.0",
    latencyMs,
    disclaimer:
      "Simulated demonstration result computed locally in your browser. Connect the Python ML backend via NEXT_PUBLIC_API_BASE_URL for live model inference.",
  };
}

export async function analyzeReview(
  payload: AnalyzeReviewRequest
): Promise<SentimentResult> {
  if (!apiConfig.useMock) {
    const remote = await apiRequest<Partial<SentimentResult>>("/predict", {
      method: "POST",
      body: JSON.stringify({
        movie_title: payload.movieTitle,
        review: payload.reviewText,
      }),
    });

    const sentiment = remote.sentiment === "negative" ? "negative" : "positive";
    const positiveProbability = Number(
      remote.positiveProbability ?? (sentiment === "positive" ? 85 : 15)
    );
    const negativeProbability = Number(
      remote.negativeProbability ?? (100 - positiveProbability)
    );

    return {
      sentiment,
      confidence: Number(
        remote.confidence ??
          (sentiment === "positive" ? positiveProbability : negativeProbability)
      ),
      positiveProbability,
      negativeProbability,
      influentialWords: remote.influentialWords ?? [],
      source: "api",
      modelVersion: remote.modelVersion ?? "python-ml-api",
      latencyMs: remote.latencyMs ?? 0,
      disclaimer: "Prediction returned by configured remote sentiment API.",
    };
  }

  // Simulate realistic inference latency for polished loading feedback
  await new Promise((resolve) => setTimeout(resolve, 680));
  return simulateSentimentAnalysis(payload.reviewText);
}

export async function fetchModelMetrics(): Promise<ModelEvaluationMetrics> {
  if (!apiConfig.useMock) {
    try {
      return await apiRequest<ModelEvaluationMetrics>("/metrics");
    } catch {
      return MOCK_MODEL_METRICS;
    }
  }
  return MOCK_MODEL_METRICS;
}
