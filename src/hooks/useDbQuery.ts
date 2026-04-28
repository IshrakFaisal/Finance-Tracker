import { useEffect, useState } from 'react';
import { liveQuery } from 'dexie';

export function useDbQuery<T>(query: () => Promise<T>, initialData: T, deps: unknown[] = []) {
  const [data, setData] = useState<T>(initialData);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    setIsLoading(true);
    const subscription = liveQuery(query).subscribe({
      next: (value) => {
        setData(value);
        setIsLoading(false);
      },
      error: (queryError) => {
        setError(queryError);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, isLoading, error };
}
