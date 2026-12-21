/**
 * Quran Player Store
 * Zustand state management with localStorage persistence
 * 
 * Sections:
 * 1. Player State - حالة التشغيل
 * 2. Favorites - المفضلة  
 * 3. Queue - قائمة الانتظار
 * 4. Playlists - قوائم التشغيل
 * 5. Settings - الإعدادات
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import surahsData from '../data/surahs.json';
import audioPlayer from '../services/audioPlayer';
import {
  DEFAULT_RECITER_ID,
  getReciter,
  hasReciter,
  hydrateDynamicReciters,
  registerDynamicReciter
} from '../services/reciterRegistry';

// ضمان استرجاع القراء الديناميكيين قبل تهيئة الـ store
hydrateDynamicReciters();

export const usePlayerStore = create(
  persist(
    (set, get) => ({
      // ==========================================
      // 1. PLAYER STATE - حالة التشغيل
      // ==========================================
      currentSurah: null,
      currentReciter: DEFAULT_RECITER_ID,
      currentReciterMeta: null, // نسخة احتياطية كاملة لضمان بقاء القارئ الديناميكي بعد Reload/تبويب جديد
      isPlaying: false,
      volume: 0.8,
      currentTime: 0,
      savedTime: 0,
      duration: 0,
      lastRestartAt: 0,
      repeatMode: 'none', // 'none' | 'one' | 'all'
      playbackSpeed: 1, // 0.5 - 2
      pendingAyahJump: null, // { surahNumber, ayahNumber } للقفز لآية محددة من البحث أو العلامات
      sleepTimerMode: 'off', // 'off' | 'minutes' | 'end_of_surah'
      sleepTimerEndsAt: null,

      // Player Actions
      setCurrentSurah: (surah) => set({ currentSurah: surah }),
      
      setCurrentReciter: (reciterId, meta = null) => {
        if (!reciterId) return;
        const resolvedMeta = meta && typeof meta === 'object' ? { ...meta, id: reciterId } : null;
        if (resolvedMeta) {
          registerDynamicReciter(resolvedMeta);
        }
        const registered = hasReciter(reciterId) ? { id: reciterId, ...getReciter(reciterId) } : null;
        set({
          currentReciter: reciterId,
          currentReciterMeta: resolvedMeta || registered
        });
      },
      
      setIsPlaying: (playing) => set({ isPlaying: playing }),
      
      setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),

      togglePlay: () => set({ isPlaying: !get().isPlaying }),
      
      setVolume: (volume) => {
        set({ volume });
      },
      
      setCurrentTime: (time) => set({ currentTime: time }),

      savePosition: (time) => set({ savedTime: Math.max(0, Math.floor(time || 0)) }),
      
      setDuration: (duration) => set({ duration }),
      
      playSurah: (surah) => {
        const { recentlyPlayed, currentSurah } = get();
        const isDifferent = currentSurah?.number !== surah.number;
        
        // Add to recently played (keep last 20)
        const updated = [surah, ...recentlyPlayed.filter(s => s.number !== surah.number)].slice(0, 20);
        
        set({ 
          currentSurah: surah, 
          isPlaying: true,
          recentlyPlayed: updated,
          ...(isDifferent ? { currentTime: 0, savedTime: 0, duration: 0 } : {})
        });
      },

      playSurahAtAyah: (surah, ayahNumber) => {
        const { recentlyPlayed, currentSurah } = get();
        const isDifferent = currentSurah?.number !== surah.number;
        const updated = [surah, ...recentlyPlayed.filter(s => s.number !== surah.number)].slice(0, 20);

        set({
          currentSurah: surah,
          isPlaying: true,
          recentlyPlayed: updated,
          pendingAyahJump: { surahNumber: surah.number, ayahNumber },
          ...(isDifferent ? { currentTime: 0, savedTime: 0, duration: 0 } : {})
        });
      },

      clearPendingAyahJump: () => set({ pendingAyahJump: null }),

      setSleepTimerMinutes: (minutes) => {
        if (!minutes || minutes <= 0) {
          set({ sleepTimerMode: 'off', sleepTimerEndsAt: null });
          return;
        }
        set({
          sleepTimerMode: 'minutes',
          sleepTimerEndsAt: Date.now() + minutes * 60 * 1000
        });
      },

      setSleepTimerEndOfSurah: () => set({
        sleepTimerMode: 'end_of_surah',
        sleepTimerEndsAt: null
      }),

      clearSleepTimer: () => set({
        sleepTimerMode: 'off',
        sleepTimerEndsAt: null
      }),
      
      nextSurah: ({ auto = false } = {}) => {
        const { queue, currentSurah, repeatMode, autoplay, recentlyPlayed, sleepTimerMode } = get();

        if (auto && sleepTimerMode === 'end_of_surah') {
          set({
            isPlaying: false,
            currentTime: 0,
            savedTime: 0,
            sleepTimerMode: 'off',
            sleepTimerEndsAt: null
          });
          return;
        }
        
        if (repeatMode === 'one') {
          // إعادة تشغيل السورة الحالية من البداية فعلياً
          audioPlayer.seek(0);
          audioPlayer.resume();
          set({ currentTime: 0, savedTime: 0, isPlaying: true });
          return;
        }

        if (auto && !autoplay && repeatMode !== 'all') {
          set({ isPlaying: false, currentTime: 0, savedTime: 0 });
          return;
        }
        
        const currentIndex = queue.findIndex(s => s.number === currentSurah?.number);
        
        if (currentIndex < queue.length - 1) {
          const next = queue[currentIndex + 1];
          const updated = [next, ...recentlyPlayed.filter(s => s.number !== next.number)].slice(0, 20);
          set({ 
            currentSurah: next, 
            isPlaying: true,
            currentTime: 0,
            savedTime: 0,
            duration: 0,
            recentlyPlayed: updated
          });
        } else if (repeatMode === 'all' && queue.length > 0) {
          const first = queue[0];
          const updated = [first, ...recentlyPlayed.filter(s => s.number !== first.number)].slice(0, 20);
          set({ 
            currentSurah: first, 
            isPlaying: true,
            currentTime: 0,
            savedTime: 0,
            duration: 0,
            recentlyPlayed: updated
          });
        } else {
          set({ isPlaying: false });
        }
      },
      
      previousSurah: () => {
        const { queue, currentSurah, currentTime, recentlyPlayed, repeatMode, lastRestartAt } = get();
        const now = Date.now();
        const liveTime = Number(audioPlayer.getCurrentTime?.() ?? currentTime) || 0;
        const effectiveTime = Math.max(Number(currentTime) || 0, liveTime);
        const recentlyRestarted = lastRestartAt > 0 && now - lastRestartAt < 2500;

        // أول ضغطة بعد 3 ثوانٍ تعيد السورة لبدايتها، والثانية خلال 2.5 ثانية ترجع للسورة السابقة
        if (effectiveTime > 3 && !recentlyRestarted) {
          audioPlayer.seek(0);
          set({ currentTime: 0, savedTime: 0, lastRestartAt: now });
          return;
        }

        const currentIndex = queue.findIndex(s => s.number === currentSurah?.number);

        if (currentIndex > 0) {
          const prev = queue[currentIndex - 1];
          const updated = [prev, ...recentlyPlayed.filter(s => s.number !== prev.number)].slice(0, 20);
          set({
            currentSurah: prev,
            isPlaying: true,
            currentTime: 0,
            savedTime: 0,
            duration: 0,
            lastRestartAt: 0,
            recentlyPlayed: updated
          });
        } else if (repeatMode === 'all' && queue.length > 0) {
          const last = queue[queue.length - 1];
          const updated = [last, ...recentlyPlayed.filter(s => s.number !== last.number)].slice(0, 20);
          set({
            currentSurah: last,
            isPlaying: true,
            currentTime: 0,
            savedTime: 0,
            duration: 0,
            lastRestartAt: 0,
            recentlyPlayed: updated
          });
        } else {
          audioPlayer.seek(0);
          set({ currentTime: 0, savedTime: 0, lastRestartAt: now });
        }
      },
      
      setRepeatMode: (mode) => set({ repeatMode: mode }),
      
      cycleRepeatMode: () => {
        const modes = ['none', 'all', 'one'];
        const currentMode = get().repeatMode;
        const nextIndex = (modes.indexOf(currentMode) + 1) % modes.length;
        set({ repeatMode: modes[nextIndex] });
      },

      // ==========================================
      // 2. FAVORITES - المفضلة
      // ==========================================
      favorites: [],
      
      toggleFavorite: (surah) => {
        const { favorites } = get();
        const isFavorite = favorites.some(s => s.number === surah.number);
        
        if (isFavorite) {
          set({ favorites: favorites.filter(s => s.number !== surah.number) });
        } else {
          set({ favorites: [...favorites, surah] });
        }
      },
      
      isFavorite: (surah) => {
        return get().favorites.some(s => s.number === surah.number);
      },

      // ==========================================
      // 3. QUEUE - قائمة الانتظار
      // ==========================================
      queue: [...surahsData],
      recentlyPlayed: [],
      
      setQueue: (queue) => set({ queue }),
      
      addToQueue: (surah) => {
        const { queue } = get();
        if (!queue.some(s => s.number === surah.number)) {
          set({ queue: [...queue, surah] });
        }
      },
      
      clearQueue: () => set({ queue: [...surahsData] }),
      
      searchSurahs: (query) => {
        if (!query) return surahsData;
        
        const lowerQuery = query.toLowerCase();
        return surahsData.filter(surah => 
          surah.name.includes(query) ||
          surah.nameEn.toLowerCase().includes(lowerQuery) ||
          surah.nameTranslation.toLowerCase().includes(lowerQuery) ||
          String(surah.number).includes(query)
        );
      },

      // ==========================================
      // 4. PLAYLISTS - قوائم التشغيل
      // ==========================================
      playlists: [], // Array of {id, name, description, surahs[], createdAt}

      createPlaylist: (name, description = '') => {
        const { playlists } = get();
        const newPlaylist = {
          id: Date.now().toString(),
          name,
          description,
          surahs: [],
          createdAt: new Date().toISOString()
        };
        set({ playlists: [...playlists, newPlaylist] });
        return newPlaylist;
      },

      deletePlaylist: (playlistId) => {
        const { playlists } = get();
        set({ playlists: playlists.filter(p => p.id !== playlistId) });
      },

      updatePlaylist: (playlistId, updates) => {
        const { playlists } = get();
        set({ 
          playlists: playlists.map(p => 
            p.id === playlistId ? { ...p, ...updates } : p
          ) 
        });
      },

      addToPlaylist: (playlistId, surah) => {
        const { playlists } = get();
        set({
          playlists: playlists.map(p => {
            if (p.id === playlistId) {
              // Check if surah already exists
              if (p.surahs.some(s => s.number === surah.number)) {
                return p;
              }
              return { ...p, surahs: [...p.surahs, surah] };
            }
            return p;
          })
        });
      },

      removeFromPlaylist: (playlistId, surahNumber) => {
        const { playlists } = get();
        set({
          playlists: playlists.map(p => {
            if (p.id === playlistId) {
              return { ...p, surahs: p.surahs.filter(s => s.number !== surahNumber) };
            }
            return p;
          })
        });
      },

      playPlaylist: (playlistId) => {
        const { playlists, recentlyPlayed } = get();
        const playlist = playlists.find(p => p.id === playlistId);
        
        if (playlist && playlist.surahs.length > 0) {
          const first = playlist.surahs[0];
          const updated = [first, ...recentlyPlayed.filter(s => s.number !== first.number)].slice(0, 20);
          set({ 
            queue: playlist.surahs,
            currentSurah: first,
            isPlaying: true,
            currentTime: 0,
            savedTime: 0,
            duration: 0,
            recentlyPlayed: updated
          });
        }
      },

      getPlaylist: (playlistId) => {
        return get().playlists.find(p => p.id === playlistId);
      },

      // ==========================================
      // 5. BOOKMARKS - العلامات المرجعية للآيات
      // ==========================================
      bookmarks: [], // Array of { id, surahNumber, surahName, ayahNumber, ayahText, createdAt }

      toggleBookmark: ({ surahNumber, surahName, ayahNumber, ayahText = '' }) => {
        const id = `${surahNumber}:${ayahNumber}`;
        const { bookmarks } = get();
        const exists = bookmarks.some((b) => b.id === id);

        if (exists) {
          set({ bookmarks: bookmarks.filter((b) => b.id !== id) });
        } else {
          set({
            bookmarks: [
              {
                id,
                surahNumber: Number(surahNumber),
                surahName,
                ayahNumber: Number(ayahNumber),
                ayahText,
                createdAt: new Date().toISOString()
              },
              ...bookmarks
            ]
          });
        }
      },

      removeBookmark: (id) => {
        const { bookmarks } = get();
        set({ bookmarks: bookmarks.filter((b) => b.id !== id) });
      },

      isBookmarked: (surahNumber, ayahNumber) => {
        const id = `${surahNumber}:${ayahNumber}`;
        return get().bookmarks.some((b) => b.id === id);
      },

      // ==========================================
      // 6. SETTINGS - الإعدادات
      // ==========================================
      theme: 'dark',
      language: 'ar',
      autoplay: true,
      downloadOnCellular: true,

      setTheme: (theme) => set({ theme }),
      setLanguage: (lang) => set({ language: lang }),
      setAutoplay: (autoplay) => set({ autoplay }),
      setDownloadOnCellular: (downloadOnCellular) => set({ downloadOnCellular }),

      importBackupData: (backupState) =>
        set((state) => ({
          ...state,
          ...backupState,
          currentTime: backupState.savedTime ?? state.currentTime,
          isPlaying: false
        })),
    }),
    {
      name: 'quraan-player-storage',
      partialize: (state) => ({ 
        currentSurah: state.currentSurah,
        savedTime: state.savedTime,
        currentReciter: state.currentReciter,
        currentReciterMeta: state.currentReciterMeta,
        volume: state.volume,
        repeatMode: state.repeatMode,
        playbackSpeed: state.playbackSpeed,
        autoplay: state.autoplay,
        downloadOnCellular: state.downloadOnCellular,
        favorites: state.favorites,
        bookmarks: state.bookmarks,
        recentlyPlayed: state.recentlyPlayed,
        playlists: state.playlists,
        theme: state.theme,
        language: state.language
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        hydrateDynamicReciters();
        if (state.currentReciterMeta && state.currentReciterMeta.id === state.currentReciter) {
          registerDynamicReciter(state.currentReciterMeta);
        }
        if (state.currentReciter && !hasReciter(state.currentReciter)) {
          state.setCurrentReciter(DEFAULT_RECITER_ID);
        }
        if (state.savedTime > 0 && state.currentSurah) {
          state.setCurrentTime(state.savedTime);
        }
      }
    }
  )
);
