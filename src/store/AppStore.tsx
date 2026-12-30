import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { searchGenre } from '../api/openLibrary';
import { ALL_GENRES, Book, Genre, Rating, User } from '../data/types';

/** After a left swipe the book is hidden for this many swipes … */
export const HIDE_FOR_SWIPES = 10;
/** … or for this long (whichever comes first). */
export const HIDE_FOR_MS = 1000 * 60 * 60 * 24; // 24 h

/** Max. genres requested from Open Library at once (keeps the request rate friendly). */
const GENRES_PER_BATCH = 3;
const BOOKS_PER_REQUEST = 20;

type Rejection = { atSwipe: number; at: number };

type PersistedState = {
  user: User | null;
  genres: Genre[] | null;
  /** Right-swiped book ids, in the user's ranking order. */
  saved: string[];
  rejected: Record<string, Rejection>;
  finished: string[];
  ratings: Rating[];
  swipeCount: number;
  /** Book data of saved/finished books, so the list works offline. */
  books: Record<string, Book>;
};

const EMPTY: PersistedState = {
  user: null,
  genres: null,
  saved: [],
  rejected: {},
  finished: [],
  ratings: [],
  swipeCount: 0,
  books: {},
};

const STORAGE_KEY = 'bookswipe-state-v2';

type Store = PersistedState & {
  ready: boolean;
  register: (email: string, password: string, nickname: string) => Promise<void>;
  logout: () => void;
  setGenres: (g: Genre[]) => void;
  /** Next books to show in the swipe deck. */
  deck: Book[];
  loading: boolean;
  error: string | null;
  retry: () => void;
  swipeLeft: (book: Book) => void;
  swipeRight: (book: Book) => void;
  moveSaved: (id: string, dir: -1 | 1) => void;
  markFinished: (id: string) => void;
  addRating: (r: Rating) => void;
  resetSwipes: () => void;
};

const Ctx = createContext<Store | null>(null);

/** Tiny non-cryptographic hash so the demo never stores a password in plain text. */
function hash(text: string) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(EMPTY);
  const [ready, setReady] = useState(false);

  // ---- Open Library book pool (not persisted, refreshed every app start) ----
  const [pool, setPool] = useState<Book[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const offsets = useRef<Partial<Record<Genre, number>>>({});
  const rotation = useRef(0);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setState({ ...EMPTY, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const activeGenres = !state.genres || state.genres.length === 0 ? ALL_GENRES : state.genres;
  const genresKey = activeGenres.join('|');

  // new genre selection → start a fresh pool
  useEffect(() => {
    setPool([]);
    setExhausted(false);
    setError(null);
    offsets.current = {};
    rotation.current = 0;
  }, [genresKey]);

  const loadMore = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // take the next few genres in round-robin order
      const batch: Genre[] = [];
      for (let i = 0; i < Math.min(GENRES_PER_BATCH, activeGenres.length); i++) {
        batch.push(activeGenres[(rotation.current + i) % activeGenres.length]);
      }
      rotation.current = (rotation.current + batch.length) % activeGenres.length;

      const results: Book[][] = [];
      let lastError: unknown = null;
      for (const g of batch) {
        const offset = offsets.current[g] ?? 0;
        try {
          results.push(await searchGenre(g, offset, BOOKS_PER_REQUEST));
          offsets.current[g] = offset + BOOKS_PER_REQUEST;
        } catch (e) {
          lastError = e; // one slow genre shouldn't block the others
          console.warn('Open Library request failed for', g, e);
        }
      }
      if (results.length === 0) throw lastError ?? new Error('No results');
      // interleave genres so the deck feels mixed
      const mixed: Book[] = [];
      const max = Math.max(...results.map((r) => r.length), 0);
      for (let i = 0; i < max; i++) results.forEach((r) => r[i] && mixed.push(r[i]));

      if (results.every((r) => r.length === 0)) setExhausted(true);
      setPool((p) => {
        const seen = new Set(p.map((b) => b.id));
        const fresh = mixed.filter((b) => !seen.has(b.id) && seen.add(b.id));
        return [...p, ...fresh];
      });
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      setError(`Could not load books from Open Library (${reason}). Tap to try again.`);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genresKey]);

  const deck = useMemo(() => {
    const now = Date.now();
    return pool
      .filter((book) => {
        if (state.saved.includes(book.id) || state.finished.includes(book.id)) return false;
        const r = state.rejected[book.id];
        if (r && state.swipeCount - r.atSwipe < HIDE_FOR_SWIPES && now - r.at < HIDE_FOR_MS) return false;
        return true;
      })
      .sort((a, b) => (state.rejected[a.id]?.atSwipe ?? -1) - (state.rejected[b.id]?.atSwipe ?? -1));
  }, [pool, state]);

  // keep the deck filled
  useEffect(() => {
    if (ready && state.user && state.genres && deck.length < 5 && !loading && !error && !exhausted) {
      loadMore();
    }
  }, [ready, state.user, state.genres, deck.length, loading, error, exhausted, loadMore]);

  const register = useCallback(async (email: string, password: string, nickname: string) => {
    setState((s) => ({
      ...s,
      user: { email: email.trim().toLowerCase(), nickname: nickname.trim(), passwordHash: hash(password) },
    }));
  }, []);

  const logout = useCallback(() => setState(EMPTY), []);
  const setGenres = useCallback((genres: Genre[]) => setState((s) => ({ ...s, genres })), []);

  const swipeLeft = useCallback(
    (book: Book) =>
      setState((s) => ({
        ...s,
        swipeCount: s.swipeCount + 1,
        rejected: { ...s.rejected, [book.id]: { atSwipe: s.swipeCount + 1, at: Date.now() } },
      })),
    [],
  );

  const swipeRight = useCallback(
    (book: Book) =>
      setState((s) => ({
        ...s,
        swipeCount: s.swipeCount + 1,
        saved: s.saved.includes(book.id) ? s.saved : [...s.saved, book.id],
        books: { ...s.books, [book.id]: book },
      })),
    [],
  );

  const moveSaved = useCallback(
    (id: string, dir: -1 | 1) =>
      setState((s) => {
        const i = s.saved.indexOf(id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= s.saved.length) return s;
        const saved = [...s.saved];
        [saved[i], saved[j]] = [saved[j], saved[i]];
        return { ...s, saved };
      }),
    [],
  );

  const markFinished = useCallback(
    (id: string) =>
      setState((s) => ({
        ...s,
        saved: s.saved.filter((x) => x !== id),
        finished: s.finished.includes(id) ? s.finished : [...s.finished, id],
      })),
    [],
  );

  const addRating = useCallback(
    (r: Rating) => setState((s) => ({ ...s, ratings: [...s.ratings.filter((x) => x.bookId !== r.bookId), r] })),
    [],
  );

  const resetSwipes = useCallback(() => {
    setState((s) => ({ ...s, rejected: {} }));
    setExhausted(false);
  }, []);

  const value: Store = {
    ...state,
    ready,
    register,
    logout,
    setGenres,
    deck,
    loading,
    error,
    retry: () => {
      setError(null);
      setExhausted(false);
    },
    swipeLeft,
    swipeRight,
    moveSaved,
    markFinished,
    addRating,
    resetSwipes,
  };

  // wait until saved data is loaded, so no screen ever renders with empty state
  return <Ctx.Provider value={value}>{ready ? children : null}</Ctx.Provider>;
}

export function useAppStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}
