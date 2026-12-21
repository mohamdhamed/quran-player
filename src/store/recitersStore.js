/**
 * Reciters Library Store
 * يدير مكتبة كل القراء (277+) والقراء المثبّتين في الشريط السريع.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  getAllReciters,
  hydrateDynamicReciters,
  registerDynamicReciter
} from '../services/reciterRegistry';
import {
  fetchReciterCatalog,
  getCachedReciterCatalog
} from '../services/reciterCatalogService';
import { usePlayerStore } from './playerStore';

export const useRecitersStore = create(
  persist(
    (set, get) => ({
      pinnedIds: [],
      catalog: [],
      isLoading: false,
      error: null,
      lastUpdated: null,

      hydrate: () => {
        hydrateDynamicReciters();
        const cached = getCachedReciterCatalog({ allowExpired: true });
        if (cached && cached.items.length > 0 && get().catalog.length === 0) {
          set({ catalog: cached.items, lastUpdated: cached.updatedAt });
        }
      },

      loadCatalog: async ({ forceRefresh = false } = {}) => {
        if (get().isLoading) return;
        set({ isLoading: true, error: null });
        try {
          const result = await fetchReciterCatalog({ forceRefresh });
          set({
            catalog: result.items,
            lastUpdated: result.updatedAt,
            isLoading: false,
            error: null
          });
        } catch (error) {
          const fallback = getCachedReciterCatalog({ allowExpired: true });
          const hasFallback = fallback && fallback.items.length > 0;
          set({
            catalog: hasFallback ? fallback.items : get().catalog.length > 0 ? get().catalog : getAllReciters(),
            isLoading: false,
            error: error?.message || 'تعذّر تحميل مكتبة القراء'
          });
        }
      },

      selectReciter: (reciter) => {
        if (!reciter?.id) return;
        registerDynamicReciter(reciter);
        usePlayerStore.getState().setCurrentReciter(reciter.id, reciter);
      },

      togglePin: (reciter) => {
        if (!reciter?.id) return;
        registerDynamicReciter(reciter);
        const { pinnedIds } = get();
        const exists = pinnedIds.includes(reciter.id);
        set({
          pinnedIds: exists
            ? pinnedIds.filter((id) => id !== reciter.id)
            : [reciter.id, ...pinnedIds]
        });
      }
    }),
    {
      name: 'quran-reciters-storage',
      partialize: (state) => ({
        pinnedIds: state.pinnedIds
      })
    }
  )
);
