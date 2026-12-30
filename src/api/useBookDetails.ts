import { useEffect, useState } from 'react';
import { BookDetails } from '../data/types';
import { fetchDetails } from './openLibrary';

/** Loads blurb + summary of a book from Open Library (cached). */
export function useBookDetails(id: string | undefined) {
  const [details, setDetails] = useState<BookDetails | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    setDetails(null);
    setLoading(true);
    fetchDetails(id)
      .then((d) => alive && setDetails(d))
      .catch(() => alive && setDetails({ subjects: [] }))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  return { details, loading };
}
