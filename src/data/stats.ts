import { Book, BookStats, Dimension, Rating } from './types';

const clamp = (v: number) => Math.max(1, Math.min(5, v));
const has = (subjects: string[], re: RegExp) => subjects.some((s) => re.test(s));

/**
 * Open Library has no data for our five dimensions, so until BookSwipe readers have rated a
 * book we show an estimate based on Open Library data (subjects, pages, year, ratings).
 * The UI marks these values as "estimated".
 */
export function estimateDimensions(book: Book): Record<Dimension, number> {
  const s = book.subjects;
  const avg = book.ratingAverage ?? 3.6;
  const ratingScore = clamp(1 + ((avg - 3) / 1.6) * 4); // 3.0 → 1, 4.6 → 5

  let spice = 1.2;
  if (has(s, /romance|love stor/i)) spice = 2.8;
  if (has(s, /erotic|sex|steamy|dark romance/i)) spice = 4.5;

  const pages = book.pages ?? 350;
  let readingEase = pages < 220 ? 4.5 : pages < 350 ? 4 : pages < 500 ? 3.3 : pages < 750 ? 2.6 : 2;
  const old = (book.year ?? 2000) < 1940;
  if (old || book.genre === 'Classic') readingEase -= 0.8;

  let language = old ? 4.3 : book.genre === 'Classic' ? 4 : 3.2;
  if (has(s, /young adult|juvenile|children/i)) language -= 0.6;

  const started = book.alreadyRead + book.currentlyReading;
  const pull = started ? book.currentlyReading / started : 0.2;
  const addiction = clamp(ratingScore * 0.75 + pull * 3 + (has(s, /thriller|suspense/i) ? 0.6 : 0));

  return {
    spice: clamp(spice),
    addiction,
    language: clamp(language),
    ending: clamp(ratingScore * 0.9 + 0.3),
    readingEase: clamp(readingEase),
  };
}

/** Statistics shown in the pull-down widget: Open Library numbers + this device's ratings. */
export function computeStats(book: Book, ratings: Rating[]): BookStats {
  const mine = ratings.filter((r) => r.bookId === book.id);
  const dimensions = estimateDimensions(book);
  if (mine.length) {
    (Object.keys(dimensions) as Dimension[]).forEach((k) => {
      dimensions[k] = mine.reduce((a, r) => a + r.dimensions[k], 0) / mine.length;
    });
  }
  const olCount = book.ratingCount;
  const olAvg = book.ratingAverage ?? 0;
  const fishSum = olAvg * olCount + mine.reduce((a, r) => a + r.fishes, 0);
  const ratingCount = olCount + mine.length;
  return {
    dimensions,
    estimated: mine.length === 0,
    finished: book.alreadyRead + mine.filter((r) => r.finished).length,
    started: book.alreadyRead + book.currentlyReading + mine.length,
    fishRating: ratingCount ? fishSum / ratingCount : 0,
    ratingCount,
  };
}

export function formatCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(n);
}
