/**
 * Player Store Tests
 * 
 * اختبارات وحدة لـ playerStore
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { usePlayerStore } from '../store/playerStore';
import audioPlayer from '../services/audioPlayer';

vi.mock('../services/audioPlayer', () => ({
  default: {
    seek: vi.fn(),
    play: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    setVolume: vi.fn(),
    isPlaying: vi.fn(() => false)
  }
}));

// Sample surah data for testing
const mockSurah1 = {
  number: 1,
  name: 'الفاتحة',
  nameEn: 'Al-Fatiha',
  nameTranslation: 'The Opening',
  verses: 7,
  revelationType: 'Meccan'
};

const mockSurah2 = {
  number: 2,
  name: 'البقرة',
  nameEn: 'Al-Baqarah',
  nameTranslation: 'The Cow',
  verses: 286,
  revelationType: 'Medinan'
};

describe('Player Store', () => {
  beforeEach(() => {
    // Reset store before each test
    usePlayerStore.setState({
      currentSurah: null,
      isPlaying: false,
      favorites: [],
      playlists: [],
      volume: 0.8,
      repeatMode: 'none',
      playbackSpeed: 1,
      recentlyPlayed: []
    });
  });

  describe('Player State', () => {
    it('should have initial state', () => {
      const state = usePlayerStore.getState();
      expect(state.currentSurah).toBeNull();
      expect(state.isPlaying).toBe(false);
      expect(state.volume).toBe(0.8);
    });

    it('should toggle play state', () => {
      const { togglePlay } = usePlayerStore.getState();
      
      togglePlay();
      expect(usePlayerStore.getState().isPlaying).toBe(true);
      
      togglePlay();
      expect(usePlayerStore.getState().isPlaying).toBe(false);
    });

    it('should set volume', () => {
      const { setVolume } = usePlayerStore.getState();
      
      setVolume(0.5);
      expect(usePlayerStore.getState().volume).toBe(0.5);
    });

    it('should play a surah', () => {
      const { playSurah } = usePlayerStore.getState();
      
      playSurah(mockSurah1);
      
      const state = usePlayerStore.getState();
      expect(state.currentSurah).toEqual(mockSurah1);
      expect(state.isPlaying).toBe(true);
    });

    it('should add to recently played when playing surah', () => {
      const { playSurah } = usePlayerStore.getState();
      
      playSurah(mockSurah1);
      playSurah(mockSurah2);
      
      const { recentlyPlayed } = usePlayerStore.getState();
      expect(recentlyPlayed).toHaveLength(2);
      expect(recentlyPlayed[0]).toEqual(mockSurah2);
      expect(recentlyPlayed[1]).toEqual(mockSurah1);
    });
  });

  describe('Repeat Mode', () => {
    it('should cycle through repeat modes', () => {
      const { cycleRepeatMode } = usePlayerStore.getState();
      
      expect(usePlayerStore.getState().repeatMode).toBe('none');
      
      cycleRepeatMode();
      expect(usePlayerStore.getState().repeatMode).toBe('all');
      
      cycleRepeatMode();
      expect(usePlayerStore.getState().repeatMode).toBe('one');
      
      cycleRepeatMode();
      expect(usePlayerStore.getState().repeatMode).toBe('none');
    });
  });

  describe('Favorites', () => {
    it('should toggle favorite', () => {
      const { toggleFavorite, isFavorite } = usePlayerStore.getState();
      
      // Add to favorites
      toggleFavorite(mockSurah1);
      expect(usePlayerStore.getState().favorites).toHaveLength(1);
      expect(isFavorite(mockSurah1)).toBe(true);
      
      // Remove from favorites
      toggleFavorite(mockSurah1);
      expect(usePlayerStore.getState().favorites).toHaveLength(0);
    });

    it('should not duplicate favorites', () => {
      const { toggleFavorite } = usePlayerStore.getState();
      
      toggleFavorite(mockSurah1);
      toggleFavorite(mockSurah1);
      
      expect(usePlayerStore.getState().favorites).toHaveLength(0);
    });
  });

  describe('Playlists', () => {
    it('should create a playlist', () => {
      const { createPlaylist } = usePlayerStore.getState();
      
      const playlist = createPlaylist('قائمتي', 'قائمة تشغيل تجريبية');
      
      expect(playlist.name).toBe('قائمتي');
      expect(playlist.description).toBe('قائمة تشغيل تجريبية');
      expect(playlist.surahs).toHaveLength(0);
      expect(usePlayerStore.getState().playlists).toHaveLength(1);
    });

    it('should delete a playlist', () => {
      const { createPlaylist, deletePlaylist } = usePlayerStore.getState();
      
      const playlist = createPlaylist('للحذف');
      deletePlaylist(playlist.id);
      
      expect(usePlayerStore.getState().playlists).toHaveLength(0);
    });

    it('should add surah to playlist', () => {
      const { createPlaylist, addToPlaylist, getPlaylist } = usePlayerStore.getState();
      
      const playlist = createPlaylist('قائمتي');
      addToPlaylist(playlist.id, mockSurah1);
      
      const updated = getPlaylist(playlist.id);
      expect(updated.surahs).toHaveLength(1);
      expect(updated.surahs[0]).toEqual(mockSurah1);
    });

    it('should not duplicate surah in playlist', () => {
      const { createPlaylist, addToPlaylist, getPlaylist } = usePlayerStore.getState();
      
      const playlist = createPlaylist('قائمتي');
      addToPlaylist(playlist.id, mockSurah1);
      addToPlaylist(playlist.id, mockSurah1);
      
      const updated = getPlaylist(playlist.id);
      expect(updated.surahs).toHaveLength(1);
    });

    it('should remove surah from playlist', () => {
      const { createPlaylist, addToPlaylist, removeFromPlaylist, getPlaylist } = usePlayerStore.getState();
      
      const playlist = createPlaylist('قائمتي');
      addToPlaylist(playlist.id, mockSurah1);
      addToPlaylist(playlist.id, mockSurah2);
      removeFromPlaylist(playlist.id, mockSurah1.number);
      
      const updated = getPlaylist(playlist.id);
      expect(updated.surahs).toHaveLength(1);
      expect(updated.surahs[0].number).toBe(2);
    });
  });

  describe('Search', () => {
    it('should search surahs by Arabic name', () => {
      const { searchSurahs } = usePlayerStore.getState();
      
      const results = searchSurahs('الفاتحة');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].name).toBe('الفاتحة');
    });

    it('should search surahs by English name', () => {
      const { searchSurahs } = usePlayerStore.getState();
      
      const results = searchSurahs('fatiha');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should search surahs by number', () => {
      const { searchSurahs } = usePlayerStore.getState();
      
      const results = searchSurahs('1');
      expect(results.length).toBeGreaterThan(0);
    });

    it('should return all surahs for empty query', () => {
      const { searchSurahs } = usePlayerStore.getState();
      
      const results = searchSurahs('');
      expect(results.length).toBe(114);
    });
  });

  describe('Playback Speed', () => {
    it('should set playback speed', () => {
      const { setPlaybackSpeed } = usePlayerStore.getState();

      setPlaybackSpeed(1.5);
      expect(usePlayerStore.getState().playbackSpeed).toBe(1.5);
    });
  });

  describe('previousSurah', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      usePlayerStore.setState({
        queue: [mockSurah1, mockSurah2],
        currentSurah: mockSurah2,
        isPlaying: true
      });
    });

    it('يرجّع الصوت لأول السورة لو عدّى 3 ثواني (مش بس العدّاد)', () => {
      usePlayerStore.setState({ currentTime: 42 });

      usePlayerStore.getState().previousSurah();

      const state = usePlayerStore.getState();
      expect(audioPlayer.seek).toHaveBeenCalledWith(0);
      expect(state.currentTime).toBe(0);
      expect(state.currentSurah).toEqual(mockSurah2);
    });

    it('ينتقل للسورة السابقة لو لسه في أول 3 ثواني', () => {
      usePlayerStore.setState({ currentTime: 1 });

      usePlayerStore.getState().previousSurah();

      const state = usePlayerStore.getState();
      expect(audioPlayer.seek).not.toHaveBeenCalled();
      expect(state.currentSurah).toEqual(mockSurah1);
      expect(state.isPlaying).toBe(true);
    });

    it('ما يعملش حاجة لو إحنا على أول سورة في القائمة', () => {
      usePlayerStore.setState({ currentSurah: mockSurah1, currentTime: 1 });

      usePlayerStore.getState().previousSurah();

      expect(usePlayerStore.getState().currentSurah).toEqual(mockSurah1);
    });
  });

  describe('nextSurah & repeatMode & autoplay', () => {
    beforeEach(() => {
      vi.clearAllMocks();
      usePlayerStore.setState({
        queue: [mockSurah1, mockSurah2],
        currentSurah: mockSurah1,
        isPlaying: true,
        repeatMode: 'none',
        autoplay: true,
        currentTime: 50,
        savedTime: 50,
        recentlyPlayed: []
      });
    });

    it('يعيد تشغيل نفس السورة فعلياً في وضع repeatMode === one', () => {
      usePlayerStore.setState({ repeatMode: 'one' });

      usePlayerStore.getState().nextSurah({ auto: true });

      const state = usePlayerStore.getState();
      expect(audioPlayer.seek).toHaveBeenCalledWith(0);
      expect(audioPlayer.resume).toHaveBeenCalled();
      expect(state.currentSurah).toEqual(mockSurah1);
      expect(state.currentTime).toBe(0);
      expect(state.savedTime).toBe(0);
      expect(state.isPlaying).toBe(true);
    });

    it('يوقف التشغيل عند انتهاء السورة تلقائياً لو autoplay مقفول', () => {
      usePlayerStore.setState({ autoplay: false, repeatMode: 'none' });

      usePlayerStore.getState().nextSurah({ auto: true });

      const state = usePlayerStore.getState();
      expect(state.isPlaying).toBe(false);
      expect(state.currentSurah).toEqual(mockSurah1);
    });

    it('ينتقل للسورة التالية عند الضغط اليدوي حتى لو autoplay مقفول ويحدّث recentlyPlayed', () => {
      usePlayerStore.setState({ autoplay: false, repeatMode: 'none' });

      usePlayerStore.getState().nextSurah();

      const state = usePlayerStore.getState();
      expect(state.currentSurah).toEqual(mockSurah2);
      expect(state.isPlaying).toBe(true);
      expect(state.recentlyPlayed[0]).toEqual(mockSurah2);
    });

    it('يحفظ الموضع عبر savePosition ويصفره عند تشغيل سورة جديدة', () => {
      usePlayerStore.getState().savePosition(125.7);
      expect(usePlayerStore.getState().savedTime).toBe(125);

      usePlayerStore.getState().playSurah(mockSurah2);
      expect(usePlayerStore.getState().savedTime).toBe(0);
      expect(usePlayerStore.getState().currentTime).toBe(0);
    });
  });

  describe('Sleep Timer, Bookmarks & playSurahAtAyah', () => {
    beforeEach(() => {
      usePlayerStore.setState({
        queue: [mockSurah1, mockSurah2],
        currentSurah: mockSurah1,
        isPlaying: true,
        sleepTimerMode: 'off',
        sleepTimerEndsAt: null,
        bookmarks: [],
        pendingAyahJump: null
      });
    });

    it('يوقف التشغيل تلقائياً عند نهاية السورة في وضع sleepTimerMode === end_of_surah', () => {
      usePlayerStore.getState().setSleepTimerEndOfSurah();
      expect(usePlayerStore.getState().sleepTimerMode).toBe('end_of_surah');

      usePlayerStore.getState().nextSurah({ auto: true });

      const state = usePlayerStore.getState();
      expect(state.isPlaying).toBe(false);
      expect(state.sleepTimerMode).toBe('off');
      expect(state.currentSurah).toEqual(mockSurah1);
    });

    it('يضبط ويلغي مؤقت النوم بالدقائق', () => {
      usePlayerStore.getState().setSleepTimerMinutes(15);
      expect(usePlayerStore.getState().sleepTimerMode).toBe('minutes');
      expect(usePlayerStore.getState().sleepTimerEndsAt).toBeGreaterThan(Date.now());

      usePlayerStore.getState().clearSleepTimer();
      expect(usePlayerStore.getState().sleepTimerMode).toBe('off');
      expect(usePlayerStore.getState().sleepTimerEndsAt).toBeNull();
    });

    it('يضيف ويزيل العلامات المرجعية للآيات بدون تكرار', () => {
      const { toggleBookmark, isBookmarked, removeBookmark } = usePlayerStore.getState();

      toggleBookmark({
        surahNumber: 2,
        surahName: 'البقرة',
        ayahNumber: 255,
        ayahText: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ'
      });

      expect(isBookmarked(2, 255)).toBe(true);
      expect(usePlayerStore.getState().bookmarks).toHaveLength(1);

      removeBookmark('2:255');
      expect(isBookmarked(2, 255)).toBe(false);
      expect(usePlayerStore.getState().bookmarks).toHaveLength(0);
    });

    it('يضبط pendingAyahJump عند تشغيل سورة عند آية معينة عبر playSurahAtAyah', () => {
      usePlayerStore.getState().playSurahAtAyah(mockSurah2, 255);

      const state = usePlayerStore.getState();
      expect(state.currentSurah).toEqual(mockSurah2);
      expect(state.isPlaying).toBe(true);
      expect(state.pendingAyahJump).toEqual({ surahNumber: 2, ayahNumber: 255 });

      state.clearPendingAyahJump();
      expect(usePlayerStore.getState().pendingAyahJump).toBeNull();
    });

    it('يعيد البداية في أول ضغطة بعد 3 ثوانٍ ويرجع للسورة السابقة في الثانية', () => {
      usePlayerStore.setState({
        queue: [mockSurah1, mockSurah2],
        currentSurah: mockSurah2,
        currentTime: 10,
        lastRestartAt: 0,
        repeatMode: 'none'
      });

      usePlayerStore.getState().previousSurah();
      expect(usePlayerStore.getState().currentSurah.number).toBe(2);
      expect(usePlayerStore.getState().currentTime).toBe(0);
      expect(audioPlayer.seek).toHaveBeenCalledWith(0);

      // ضغطة ثانية مباشرة ترجع للسورة السابقة حتى لو رجعت قراءة الوقت قديمة
      usePlayerStore.setState({ currentTime: 5 });
      usePlayerStore.getState().previousSurah();
      expect(usePlayerStore.getState().currentSurah.number).toBe(1);
    });

    it('يحفظ بيانات القارئ الكاملة في currentReciterMeta كمصدر واحد للحقيقة', () => {
      const meta = {
        id: 'mp3q-901',
        name: 'قارئ اختبار',
        nameEn: 'Test Reciter',
        audioFolder: 'https://cdn.mp3quran.net/audio/test',
        timingReadId: 901,
        rewaya: 'حفص عن عاصم',
        soarCount: 114
      };
      usePlayerStore.getState().setCurrentReciter(meta.id, meta);

      const state = usePlayerStore.getState();
      expect(state.currentReciter).toBe('mp3q-901');
      expect(state.currentReciterMeta?.name).toBe('قارئ اختبار');
      expect(state.currentReciterMeta?.timingReadId).toBe(901);
    });
  });
});
