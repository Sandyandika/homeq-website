"use client";

import { useEffect, useState } from "react";

const FAVORITES_STORAGE_KEY = "homeq_hot_deals_favorites";
const FAVORITES_UPDATED_EVENT = "homeq:listing-favorites-updated";

export function useListingFavorites() {
  const [favorites, setFavorites] = useState<number[]>([]);

  useEffect(() => {
    function syncFromStorage() {
      try {
        const saved = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        if (Array.isArray(parsed)) {
          setFavorites(parsed.filter((value): value is number => typeof value === "number"));
        }
      } catch {
        // Keep favorites usable when browser storage is unavailable.
      }
    }

    function handleFavoritesUpdated(event: Event) {
      const { detail } = event as CustomEvent<unknown>;
      if (Array.isArray(detail)) {
        setFavorites(detail.filter((value): value is number => typeof value === "number"));
      }
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === FAVORITES_STORAGE_KEY) syncFromStorage();
    }

    syncFromStorage();
    window.addEventListener(FAVORITES_UPDATED_EVENT, handleFavoritesUpdated);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(FAVORITES_UPDATED_EVENT, handleFavoritesUpdated);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  function toggleFavorite(id: number) {
    const nextFavorites = favorites.includes(id)
      ? favorites.filter((favoriteId) => favoriteId !== id)
      : [...favorites, id];

    setFavorites(nextFavorites);
    try {
      window.localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(nextFavorites)
      );
    } catch {
      // Keep favorites usable when browser storage is unavailable.
    }
    window.dispatchEvent(
      new CustomEvent(FAVORITES_UPDATED_EVENT, { detail: nextFavorites })
    );
  }

  return { favorites, toggleFavorite };
}
