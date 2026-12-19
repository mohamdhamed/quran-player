/**
 * Offline Downloads Store (Zustand)
 *
 * حالة التحميلات الأوفلاين في الواجهة (البيانات الفعلية في IndexedDB،
 * هنا بنحفظ بس الفهرس الخفيف ونسب التقدم الجارية).
 */

import { create } from 'zustand';
import {
  makeOfflineKey,
  listDownloadedAudio,
  clearAllOfflineData
} from '../services/offlineStorage';
import {
  downloadSurah as runDownload,
  cancelDownload as abortDownload,
  removeDownloadedSurah
} from '../services/offlineDownloadManager';
import quranService from '../services/QuranService';
import { usePlayerStore } from './playerStore';
import errorHandler from '../utils/errorHandler';
import { ApiError, ErrorCodes } from '../utils/ApiError';

export const useOfflineStore = create((set, get) => ({
  /** خريطة السور المحفوظة: { [key]: { key, reciterId, surahNumber, size, downloadedAt } } */
  downloaded: {},
  /** خريطة التحميلات الجارية: { [key]: number (0..100) } */
  activeDownloads: {},
  hydrated: false,

  hydrate: async () => {
    if (get().hydrated) return;
    const list = await listDownloadedAudio();
    const map = {};
    for (const item of list) {
      map[item.key] = item;
    }
    set({ downloaded: map, hydrated: true });
  },

  isDownloaded: (reciterId, surahNumber) => {
    const key = makeOfflineKey(reciterId, surahNumber);
    return Boolean(get().downloaded[key]);
  },

  downloadSurah: async (reciterId, surahNumber) => {
    const key = makeOfflineKey(reciterId, surahNumber);
    if (get().activeDownloads[key] !== undefined) return;

    const allowCellular = usePlayerStore.getState().downloadOnCellular;

    set((state) => ({
      activeDownloads: { ...state.activeDownloads, [key]: 0 }
    }));

    try {
      const meta = await runDownload(reciterId, surahNumber, {
        allowCellular,
        onProgress: (progress) => {
          set((state) => {
            if (state.activeDownloads[key] === undefined) return state;
            return {
              activeDownloads: { ...state.activeDownloads, [key]: progress }
            };
          });
        },
        fetchText: (num) => quranService.getSurahText(num),
        fetchTimings: (num, rec) => quranService.getTimings(num, rec)
      });

      set((state) => {
        const nextActive = { ...state.activeDownloads };
        delete nextActive[key];
        return {
          activeDownloads: nextActive,
          downloaded: { ...state.downloaded, [key]: meta }
        };
      });
    } catch (error) {
      set((state) => {
        const nextActive = { ...state.activeDownloads };
        delete nextActive[key];
        return { activeDownloads: nextActive };
      });

      if (error?.name === 'AbortError') return;

      errorHandler.handle(
        new ApiError(
          error?.message || 'فشل تحميل السورة',
          ErrorCodes.NETWORK_ERROR,
          error,
          { reciterId, surahNumber }
        )
      );
    }
  },

  cancelDownload: (reciterId, surahNumber) => {
    const key = makeOfflineKey(reciterId, surahNumber);
    abortDownload(reciterId, surahNumber);
    set((state) => {
      const nextActive = { ...state.activeDownloads };
      delete nextActive[key];
      return { activeDownloads: nextActive };
    });
  },

  removeDownload: async (reciterId, surahNumber) => {
    const key = makeOfflineKey(reciterId, surahNumber);
    await removeDownloadedSurah(reciterId, surahNumber);
    set((state) => {
      const nextDownloaded = { ...state.downloaded };
      delete nextDownloaded[key];
      return { downloaded: nextDownloaded };
    });
  },

  clearAllDownloads: async () => {
    const { activeDownloads } = get();
    for (const key of Object.keys(activeDownloads)) {
      const [reciterId, surahNumber] = key.split(':');
      abortDownload(reciterId, Number(surahNumber));
    }
    await clearAllOfflineData();
    set({ downloaded: {}, activeDownloads: {} });
  }
}));
