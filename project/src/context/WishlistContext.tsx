import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type WishlistContextValue = {
  ids: number[];
  has: (id: number) => boolean;
  toggle: (id: number) => void;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);
const storageKey = 'anisheels-wishlist';

function readWishlist(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((id): id is number => Number.isInteger(id) && id > 0))];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<number[]>(readWishlist);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(ids));
    } catch {
      return;
    }
  }, [ids]);

  const value = useMemo<WishlistContextValue>(
    () => ({
      ids,
      has: (id) => ids.includes(id),
      toggle: (id) => {
        setIds((current) =>
          current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
        );
      },
    }),
    [ids]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('useWishlist must be used within WishlistProvider');
  return context;
}
