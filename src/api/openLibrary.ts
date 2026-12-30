/**
 * Open Library API (https://openlibrary.org/developers/api) – free, no API key needed.
 *
 *  - Search:  /search.json            → books per genre incl. ratings & reading-log counts
 *  - Works:   /works/{id}.json        → description (blurb / "Klappentext") and subjects
 *  - Covers:  covers.openlibrary.org  → cover images
 *
 * Please be nice to Open Library: identify the app (USER_AGENT) and keep the request
 * rate low. For production, put your contact email into USER_AGENT.
 */
import { Platform } from 'react-native';
import { Book, BookDetails, Genre } from '../data/types';

const BASE = 'https://openlibrary.org';
const USER_AGENT = 'BookSwipe/1.0 (student project)';

/** Which Open Library subject(s) belong to each app genre. */
const GENRE_SUBJECTS: Record<Genre, string> = {
  Fantasy: 'subject_key:fantasy',
  Romance: 'subject_key:romance',
  Thriller: 'subject_key:thriller',
  'Sci-Fi': 'subject_key:science_fiction',
  Mystery: 'subject_key:(mystery OR detective_and_mystery_stories)',
  Classic: 'subject_key:classics',
  Horror: 'subject_key:horror',
  'Non-Fiction': 'subject_key:(nonfiction OR non-fiction)',
};

const SEARCH_FIELDS = [
  'key',
  'title',
  'author_name',
  'cover_i',
  'first_publish_year',
  'number_of_pages_median',
  'subject',
  'first_sentence',
  'ratings_average',
  'ratings_count',
  'want_to_read_count',
  'currently_reading_count',
  'already_read_count',
].join(',');

/**
 * Browsers forbid/preflight a custom User-Agent and Open Library's CORS rules don't allow it,
 * so on web we only send `Accept` (otherwise every request is blocked).
 */
const HEADERS: Record<string, string> =
  Platform.OS === 'web' ? { Accept: 'application/json' } : { Accept: 'application/json', 'User-Agent': USER_AGENT };

async function get<T>(path: string, tries = 2): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(BASE + path, { headers: HEADERS, signal: ctrl.signal });
      if (!res.ok) throw new Error(`Open Library ${res.status}`);
      return (await res.json()) as T;
    } catch (e) {
      if (attempt >= tries) throw e;
      await new Promise((r) => setTimeout(r, 800)); // short pause, then retry once
    } finally {
      clearTimeout(timer);
    }
  }
}

type SearchDoc = {
  key: string;
  title: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  number_of_pages_median?: number;
  subject?: string[];
  first_sentence?: string[];
  ratings_average?: number;
  ratings_count?: number;
  want_to_read_count?: number;
  currently_reading_count?: number;
  already_read_count?: number;
};

/** Open Library lists first sentences from all editions – prefer one written in Latin script/English. */
function pickEnglish(list?: string[]) {
  if (!list?.length) return undefined;
  const latin = (t: string) => (t.match(/[A-Za-z]/g)?.length ?? 0) / Math.max(1, t.replace(/[\s\d.,;:!?'"“”‘’()\[\]\-–—…]/g, '').length);
  const english = list.filter((t) => latin(t) > 0.95 && /\b(the|and|was|of|a|to|in|i)\b/i.test(t));
  const pick = english[0];
  return pick && pick.length < 400 ? pick : undefined;
}

/** Popular English books of a genre (sorted by Open Library reading-log activity). */
export async function searchGenre(genre: Genre, offset: number, limit = 20): Promise<Book[]> {
  const q = encodeURIComponent(`${GENRE_SUBJECTS[genre]} language:eng`);
  const data = await get<{ docs: SearchDoc[] }>(
    `/search.json?q=${q}&sort=readinglog&limit=${limit}&offset=${offset}&fields=${SEARCH_FIELDS}`,
  );
  return data.docs
    .filter((d) => d.cover_i && d.author_name?.length) // only books with a cover
    .map((d) => ({
      id: d.key.replace('/works/', ''),
      title: d.title,
      author: d.author_name![0],
      genre,
      coverId: d.cover_i,
      year: d.first_publish_year,
      pages: d.number_of_pages_median,
      subjects: (d.subject ?? []).slice(0, 25),
      firstSentence: pickEnglish(d.first_sentence),
      ratingAverage: d.ratings_average,
      ratingCount: d.ratings_count ?? 0,
      wantToRead: d.want_to_read_count ?? 0,
      currentlyReading: d.currently_reading_count ?? 0,
      alreadyRead: d.already_read_count ?? 0,
    }));
}

type WorkJson = {
  description?: string | { value: string };
  subjects?: string[];
};

/** Removes Open Library markdown noise (links, separators, "See also" lists, source notes). */
export function cleanDescription(raw: string): string {
  return raw
    .split(/\r?\n-{3,}/)[0] // everything after a ---------- line is usually link lists
    .replace(/\[([^\]]+)\]\[\d+\]/g, '$1') // [text][1]
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // [text](url)
    .replace(/^\s*\[\d+\]:.*$/gm, '') // [1]: https://…
    .replace(/\(\s*(source|from)[^)]*\)/gi, '')
    .replace(/\*\*|__/g, '') // **bold** / __bold__
    .replace(/(^|\s)[*_]([^*_\n]+)[*_](?=\s|[.,!?]|$)/g, '$1$2') // *italic*
    .replace(/^[ \t]*[*-][ \t]+/gm, '• ') // bullet lists
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Takes the first `n` sentences of a text. */
export function firstSentences(text: string, n = 3): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  const sentences = flat.match(/[^.!?]+[.!?]+["'’”)\]]*/g) ?? [flat];
  return sentences.slice(0, n).map((x) => x.trim()).join(' ');
}

const detailsCache = new Map<string, Promise<BookDetails>>();

/** Blurb + summary for one book. Cached in memory, so it is safe to call repeatedly. */
export function fetchDetails(id: string): Promise<BookDetails> {
  let p = detailsCache.get(id);
  if (!p) {
    p = get<WorkJson>(`/works/${id}.json`)
      .then((w) => {
        const raw = typeof w.description === 'string' ? w.description : w.description?.value;
        const blurb = raw ? cleanDescription(raw) : undefined;
        return {
          blurb,
          // In production an LLM would write this server-side; here we use the blurb's first 3 sentences.
          summary: blurb ? firstSentences(blurb, 3) : undefined,
          subjects: w.subjects ?? [],
        };
      })
      .catch((e) => {
        detailsCache.delete(id); // allow a retry later
        throw e;
      });
    detailsCache.set(id, p);
  }
  return p;
}

export function coverUrl(coverId: number | undefined, size: 'S' | 'M' | 'L' = 'L') {
  return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : undefined;
}

export function workUrl(id: string) {
  return `${BASE}/works/${id}`;
}
