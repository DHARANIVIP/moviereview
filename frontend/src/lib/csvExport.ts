import type { BulkAnalysisItem, ReviewRecord } from "@/types/sentiment";

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? "");
  if (str.includes('"') || str.includes(",") || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob(["\uFEFF", csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportBulkResultsToCsv(
  items: BulkAnalysisItem[],
  filename = "cinemood-bulk-sentiment-results.csv"
): void {
  const headers = [
    "movie_title",
    "review_text",
    "sentiment",
    "confidence_pct",
    "positive_probability_pct",
    "negative_probability_pct",
    "influential_words",
    "prediction_source",
  ];

  const rows = items.map((item) => [
    escapeCsvCell(item.movieTitle),
    escapeCsvCell(item.reviewText),
    escapeCsvCell(item.result?.sentiment ?? item.status),
    escapeCsvCell(item.result ? item.result.confidence.toFixed(1) : ""),
    escapeCsvCell(item.result ? item.result.positiveProbability.toFixed(1) : ""),
    escapeCsvCell(item.result ? item.result.negativeProbability.toFixed(1) : ""),
    escapeCsvCell(
      item.result
        ? item.result.influentialWords.map((w) => w.word).join("; ")
        : ""
    ),
    escapeCsvCell(item.result?.source ?? ""),
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  triggerCsvDownload(filename, csv);
}

export function exportHistoryToCsv(
  reviews: ReviewRecord[],
  filename = "cinemood-review-history.csv"
): void {
  const headers = [
    "id",
    "movie_title",
    "sentiment",
    "confidence_pct",
    "positive_probability_pct",
    "negative_probability_pct",
    "analyzed_at",
    "source",
    "review_text",
  ];

  const rows = reviews.map((review) => [
    escapeCsvCell(review.id),
    escapeCsvCell(review.movieTitle),
    escapeCsvCell(review.sentiment),
    escapeCsvCell(review.confidence.toFixed(1)),
    escapeCsvCell(review.positiveProbability.toFixed(1)),
    escapeCsvCell(review.negativeProbability.toFixed(1)),
    escapeCsvCell(review.analyzedAt),
    escapeCsvCell(review.source),
    escapeCsvCell(review.reviewText),
  ]);

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  triggerCsvDownload(filename, csv);
}

export function generateSampleBulkCsv(): string {
  const rows = [
    ["movie_title", "review_text"],
    [
      "Past Lives",
      "A devastatingly tender meditation on memory and timing. Celine Song directs with remarkable restraint, turning quiet subway rides into unforgettable cinema.",
    ],
    [
      "Dune: Part Two",
      "Monumental visual storytelling paired with thunderous sound design. Denis Villeneuve crafts a sci-fi epic that feels tactile, mythic, and deeply haunting.",
    ],
    [
      "Argylle",
      "Bloated, painfully unfunny, and drowned in muddy CGI. The endless twists collapse into exhausting silliness long before the credits finally arrive.",
    ],
    [
      "The Holdovers",
      "Warm, razor-sharp, and deeply humane. Every line lands with quiet grace and the performances linger in your memory like an old winter record.",
    ],
    [
      "Madame Web",
      "Wooden dialogue and incoherent editing make this an unbearable chore to sit through. Even the action feels flat, rushed, and completely lifeless.",
    ],
    [
      "Anatomy of a Fall",
      "A masterclass in psychological tension and courtroom ambiguity. Brilliant writing keeps every motive sharp, unsettling, and utterly absorbing.",
    ],
  ];

  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}
