/**
 * Backup & Restore Tests
 *
 * اختبارات وحدة لتصدير واستيراد النسخ الاحتياطية (JSON) والتحقق من صحة البيانات
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  BACKUP_SCHEMA_VERSION,
  createBackupPayload,
  parseBackupPayload
} from '../utils/backupData';
import { usePlayerStore } from '../store/playerStore';

const mockSurah = {
  number: 18,
  name: 'الكهف',
  nameEn: 'Al-Kahf',
  nameTranslation: 'The Cave',
  verses: 110,
  revelationType: 'Meccan'
};

describe('backupData utility', () => {
  it('createBackupPayload يصدر الحقول المحفوظة فقط بدون حقول الجلسة المؤقتة', () => {
    const payload = createBackupPayload({
      currentSurah: mockSurah,
      savedTime: 145,
      currentReciter: 'husary',
      volume: 0.7,
      repeatMode: 'all',
      playbackSpeed: 1.25,
      autoplay: false,
      downloadOnCellular: false,
      favorites: [mockSurah],
      bookmarks: [{ id: '18:10', surahNumber: 18, surahName: 'الكهف', ayahNumber: 10, ayahText: 'إذ أوى الفتية' }],
      recentlyPlayed: [mockSurah],
      playlists: [{ id: 'p1', name: 'الجمعة', description: '', surahs: [mockSurah], createdAt: '2026-01-01T00:00:00.000Z' }],
      theme: 'light',
      language: 'en',
      isPlaying: true,
      currentTime: 200
    });

    expect(payload.version).toBe(BACKUP_SCHEMA_VERSION);
    expect(typeof payload.exportedAt).toBe('string');
    expect(payload.data.currentReciter).toBe('husary');
    expect(payload.data.savedTime).toBe(145);
    expect(payload.data.favorites).toHaveLength(1);
    expect(payload.data.bookmarks).toHaveLength(1);
    expect(payload.data.playlists).toHaveLength(1);
    expect(payload.data).not.toHaveProperty('isPlaying');
    expect(payload.data).not.toHaveProperty('currentTime');
  });

  it('parseBackupPayload يعيد قراءة نسخه صالحة (round-trip) ويتجاهل القيم خارج النطاق', () => {
    const raw = JSON.stringify({
      version: 1,
      data: {
        currentSurah: mockSurah,
        savedTime: 90,
        currentReciter: 'minshawi',
        volume: 5, // خارج النطاق [0,1] -> يتجاهل
        playbackSpeed: 9, // خارج النطاق [0.5,2] -> يتجاهل
        repeatMode: 'invalid', // غير معروف -> يتجاهل
        theme: 'light',
        language: 'ar',
        autoplay: false,
        downloadOnCellular: true,
        favorites: [mockSurah],
        bookmarks: 'not-an-array', // غير صالح -> يتجاهل
        playlists: []
      }
    });

    const parsed = parseBackupPayload(raw);

    expect(parsed.currentSurah).toEqual(mockSurah);
    expect(parsed.savedTime).toBe(90);
    expect(parsed.currentReciter).toBe('minshawi');
    expect(parsed.theme).toBe('light');
    expect(parsed.language).toBe('ar');
    expect(parsed.autoplay).toBe(false);
    expect(parsed.downloadOnCellular).toBe(true);
    expect(parsed.favorites).toEqual([mockSurah]);
    expect(parsed.playlists).toEqual([]);
    expect(parsed).not.toHaveProperty('volume');
    expect(parsed).not.toHaveProperty('playbackSpeed');
    expect(parsed).not.toHaveProperty('repeatMode');
    expect(parsed).not.toHaveProperty('bookmarks');
  });

  it('parseBackupPayload يقبل كائن خام يحتوي على بيانات التطبيق مباشرة', () => {
    const parsed = parseBackupPayload(JSON.stringify({ favorites: [mockSurah] }));
    expect(parsed).toEqual({ favorites: [mockSurah] });
  });

  it('parseBackupPayload يرفض JSON التالف أو غير المتعلق بالتطبيق برسالة واضحة', () => {
    expect(() => parseBackupPayload('{bad json')).toThrow('ملف النسخة الاحتياطية غير صالح (JSON تالف)');
    expect(() => parseBackupPayload('[]')).toThrow('الملف لا يحتوي على بيانات صالحة للتطبيق');
    expect(() => parseBackupPayload('{"foo":"bar"}')).toThrow('الملف لا يحتوي على بيانات صالحة للتطبيق');
  });
});

describe('playerStore.importBackupData', () => {
  beforeEach(() => {
    usePlayerStore.setState({
      currentSurah: null,
      savedTime: 0,
      currentTime: 0,
      currentReciter: 'mishary',
      isPlaying: true,
      favorites: [],
      bookmarks: [],
      playlists: [],
      theme: 'dark',
      language: 'ar'
    });
  });

  it('يستعيد البيانات ويحدّث currentTime من savedTime دون بدء التشغيل تلقائياً', () => {
    const bookmark = { id: '18:10', surahNumber: 18, surahName: 'الكهف', ayahNumber: 10, ayahText: '' };
    const playlist = { id: 'pl1', name: 'الورد اليومي', description: '', surahs: [mockSurah], createdAt: '2026-01-01T00:00:00.000Z' };

    usePlayerStore.getState().importBackupData({
      currentSurah: mockSurah,
      savedTime: 240,
      currentReciter: 'husary',
      favorites: [mockSurah],
      bookmarks: [bookmark],
      playlists: [playlist],
      theme: 'light',
      language: 'en'
    });

    const state = usePlayerStore.getState();
    expect(state.currentSurah).toEqual(mockSurah);
    expect(state.savedTime).toBe(240);
    expect(state.currentTime).toBe(240);
    expect(state.currentReciter).toBe('husary');
    expect(state.favorites).toEqual([mockSurah]);
    expect(state.bookmarks).toEqual([bookmark]);
    expect(state.playlists).toEqual([playlist]);
    expect(state.theme).toBe('light');
    expect(state.language).toBe('en');
    expect(state.isPlaying).toBe(false);
  });
});
