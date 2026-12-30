export type Genre =
  | 'Fantasy'
  | 'Romance'
  | 'Thriller'
  | 'Sci-Fi'
  | 'Mystery'
  | 'Classic'
  | 'Horror'
  | 'Non-Fiction';

export const ALL_GENRES: Genre[] = [
  'Fantasy',
  'Romance',
  'Thriller',
  'Sci-Fi',
  'Mystery',
  'Classic',
  'Horror',
  'Non-Fiction',
];

/** The five dimensions every book is rated on (scale 1–5). */
export type Dimension = 'spice' | 'addiction' | 'language' | 'ending' | 'readingEase';

export const DIMENSIONS: { key: Dimension; label: string }[] = [
  { key: 'spice', label: 'Spice' },
  { key: 'addiction', label: 'Addiction' },
  { key: 'language', label: 'Language' },
  { key: 'ending', label: 'Ending' },
  { key: 'readingEase', label: 'Reading ease' },
];

/** A book as returned by the Open Library search API (one "work"). */
export type Book = {
  /** Open Library work id, e.g. "OL893414W" */
  id: string;
  title: string;
  author: string;
  genre: Genre;
  coverId?: number;
  year?: number;
  pages?: number;
  subjects: string[];
  firstSentence?: string;
  /** Open Library community rating, 1–5 */
  ratingAverage?: number;
  ratingCount: number;
  wantToRead: number;
  currentlyReading: number;
  alreadyRead: number;
};

/** Loaded lazily from /works/{id}.json */
export type BookDetails = {
  /** Back-cover text ("Klappentext") */
  blurb?: string;
  /** Three-sentence summary (taken from the blurb; in production an LLM writes it) */
  summary?: string;
  subjects: string[];
};

export type BookStats = {
  dimensions: Record<Dimension, number>;
  /** true while there are no BookSwipe ratings yet and the bars are estimated */
  estimated: boolean;
  finished: number;
  started: number;
  fishRating: number;
  ratingCount: number;
};

export type Rating = {
  bookId: string;
  answer: string;
  question: string;
  dimensions: Record<Dimension, number>;
  finished: boolean;
  fishes: number;
  date: string;
};

export type User = {
  email: string;
  nickname: string;
  /** Demo only – a real app must never store passwords on the device. */
  passwordHash: string;
};
