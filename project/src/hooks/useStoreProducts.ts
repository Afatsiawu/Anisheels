import { useEffect, useState } from 'react';
import {
  fetchStoreProducts,
  type StoreProduct,
} from '../lib/products';
import {
  products as staticProducts,
  bestSellers as staticBest,
  newArrivals as staticNew,
  type Product,
} from '../data/store';

// Falls back to the static catalog only when the database is unreachable.
export function useStoreProducts() {
  const [all, setAll] = useState<StoreProduct[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const rows = await fetchStoreProducts();
        if (active) setAll(rows);
      } catch {
        if (active) setAll(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Build the three curated lists from DB data, falling back to static
  const merged: Product[] = [
    ...staticProducts,
    ...staticBest,
    ...staticNew,
  ];
  const staticFallback: StoreProduct[] = merged
    .filter((p, i, arr) => arr.findIndex((x) => x.name === p.name) === i)
    .map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      price: p.price,
      oldPrice: p.oldPrice,
      rating: p.rating,
      reviews: p.reviews,
      badge: p.badge,
      discount: p.discount,
      image: p.image,
      hoverImage: p.hoverImage,
    }));

  const db = all ?? staticFallback;

  const featured = (all ?? staticFallback).slice(0, 8);
  const bestSellers = (
    all
      ? all.filter((p) => p.badge === 'Best Seller')
      : staticFallback.filter((p) => p.badge === 'Best Seller')
  ).slice(0, 5);
  const newArrivals = (
    all
      ? all.filter((p) => p.badge === 'New')
      : staticFallback.filter((p) => p.badge === 'New')
  ).slice(0, 4);

  return { all: db, featured, bestSellers, newArrivals, loading };
}
