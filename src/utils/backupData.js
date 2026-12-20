/**
 * Backup & Restore Utility (Export / Import JSON)
 *
 * بيسمح للمستخدم يحفظ نسخه احتياطية من بياناته الشخصية (المفضلة،
 * العلامات المرجعية، قوائم التشغيل، آخر سورة وموضع، والإعدادات)
 * ويسترجعها على أي جهاز بدون سيرفر.
 */

export const BACKUP_SCHEMA_VERSION = 1;

const VALID_REPEAT_MODES = new Set(['none', 'one', 'all']);
const VALID_THEMES = new Set(['dark', 'light']);
const VALID_LANGUAGES = new Set(['ar', 'en']);

/**
 * تجهيز كائن النسخة الاحتياطية من حالة المتجر (بدون حقول الجلسة المؤقتة زي isPlaying)
 * @param {Object} state - حالة usePlayerStore
 * @returns {Object} كائن النسخة الاحتياطية
 */
export function createBackupPayload(state) {
  return {
    version: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      currentSurah: state.currentSurah ?? null,
      savedTime: typeof state.savedTime === 'number' && state.savedTime >= 0 ? state.savedTime : 0,
      currentReciter: state.currentReciter,
      volume: state.volume,
      repeatMode: state.repeatMode,
      playbackSpeed: state.playbackSpeed,
      autoplay: state.autoplay,
      downloadOnCellular: state.downloadOnCellular,
      favorites: Array.isArray(state.favorites) ? state.favorites : [],
      bookmarks: Array.isArray(state.bookmarks) ? state.bookmarks : [],
      recentlyPlayed: Array.isArray(state.recentlyPlayed) ? state.recentlyPlayed : [],
      playlists: Array.isArray(state.playlists) ? state.playlists : [],
      theme: state.theme,
      language: state.language
    }
  };
}

/**
 * قراءة والتحقق من ملف النسخة الاحتياطية وتنقيته قبل الدمج في الـ store
 * @param {string} jsonText - محتوى ملف JSON
 * @returns {Object} كائن حالة منقّى جاهز لـ importBackupData
 */
export function parseBackupPayload(jsonText) {
  let raw;
  try {
    raw = JSON.parse(jsonText);
  } catch {
    throw new Error('ملف النسخة الاحتياطية غير صالح (JSON تالف)');
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('الملف لا يحتوي على بيانات صالحة للتطبيق');
  }

  const source =
    raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
      ? raw.data
      : raw;

  const sanitized = {};

  if (source.currentSurah === null || (source.currentSurah && typeof source.currentSurah === 'object' && !Array.isArray(source.currentSurah))) {
    sanitized.currentSurah = source.currentSurah;
  }

  if (typeof source.savedTime === 'number' && Number.isFinite(source.savedTime) && source.savedTime >= 0) {
    sanitized.savedTime = source.savedTime;
  }

  if (typeof source.currentReciter === 'string' && source.currentReciter.trim()) {
    sanitized.currentReciter = source.currentReciter.trim();
  }

  if (typeof source.volume === 'number' && Number.isFinite(source.volume) && source.volume >= 0 && source.volume <= 1) {
    sanitized.volume = source.volume;
  }

  if (typeof source.repeatMode === 'string' && VALID_REPEAT_MODES.has(source.repeatMode)) {
    sanitized.repeatMode = source.repeatMode;
  }

  if (
    typeof source.playbackSpeed === 'number' &&
    Number.isFinite(source.playbackSpeed) &&
    source.playbackSpeed >= 0.5 &&
    source.playbackSpeed <= 2
  ) {
    sanitized.playbackSpeed = source.playbackSpeed;
  }

  if (typeof source.autoplay === 'boolean') {
    sanitized.autoplay = source.autoplay;
  }

  if (typeof source.downloadOnCellular === 'boolean') {
    sanitized.downloadOnCellular = source.downloadOnCellular;
  }

  if (Array.isArray(source.favorites)) {
    sanitized.favorites = source.favorites;
  }

  if (Array.isArray(source.bookmarks)) {
    sanitized.bookmarks = source.bookmarks;
  }

  if (Array.isArray(source.recentlyPlayed)) {
    sanitized.recentlyPlayed = source.recentlyPlayed;
  }

  if (Array.isArray(source.playlists)) {
    sanitized.playlists = source.playlists;
  }

  if (typeof source.theme === 'string' && VALID_THEMES.has(source.theme)) {
    sanitized.theme = source.theme;
  }

  if (typeof source.language === 'string' && VALID_LANGUAGES.has(source.language)) {
    sanitized.language = source.language;
  }

  if (Object.keys(sanitized).length === 0) {
    throw new Error('الملف لا يحتوي على بيانات صالحة للتطبيق');
  }

  return sanitized;
}
