import { useMemo, memo, useState, useEffect } from 'react';
import { Volume2, Gauge, User, Download, Wifi, Moon, Sun, Globe, Palette, Shield, Info, Trash2, HardDrive, Keyboard } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useOfflineStore } from '../store/offlineStore';
import quranService from '../services/QuranService';
import { dropLegacyAudioCache } from '../services/audioCacheCleanup';
import { getStorageEstimate, formatBytes } from '../services/offlineStorage';
import { getReciter } from '../services/reciterRegistry';
import surahsData from '../data/surahs.json';
import { KEYBOARD_SHORTCUTS } from '../hooks/useKeyboardShortcuts';
import { useTranslation } from '../i18n';

const Settings = memo(function Settings() {
  const { t } = useTranslation();
  const currentReciter = usePlayerStore((state) => state.currentReciter);
  const setCurrentReciter = usePlayerStore((state) => state.setCurrentReciter);
  const volume = usePlayerStore((state) => state.volume);
  const setVolume = usePlayerStore((state) => state.setVolume);
  const playbackSpeed = usePlayerStore((state) => state.playbackSpeed);
  const setPlaybackSpeed = usePlayerStore((state) => state.setPlaybackSpeed);
  const theme = usePlayerStore((state) => state.theme);
  const setTheme = usePlayerStore((state) => state.setTheme);
  const language = usePlayerStore((state) => state.language);
  const setLanguage = usePlayerStore((state) => state.setLanguage);
  const autoplay = usePlayerStore((state) => state.autoplay);
  const setAutoplay = usePlayerStore((state) => state.setAutoplay);
  const downloadOnCellular = usePlayerStore((state) => state.downloadOnCellular);
  const setDownloadOnCellular = usePlayerStore((state) => state.setDownloadOnCellular);

  const downloadedMap = useOfflineStore((state) => state.downloaded);
  const removeDownload = useOfflineStore((state) => state.removeDownload);
  const clearAllDownloads = useOfflineStore((state) => state.clearAllDownloads);

  const [cacheMessage, setCacheMessage] = useState('');
  const [cacheInfo, setCacheInfo] = useState(() => quranService.getCacheInfo());
  const [storageEstimate, setStorageEstimate] = useState({
    downloadedBytes: 0,
    downloadedCount: 0,
    usageBytes: null,
    quotaBytes: null
  });

  const downloadedList = useMemo(
    () => Object.values(downloadedMap).sort((a, b) => (b.downloadedAt || 0) - (a.downloadedAt || 0)),
    [downloadedMap]
  );

  useEffect(() => {
    let cancelled = false;
    getStorageEstimate().then((estimate) => {
      if (!cancelled) setStorageEstimate(estimate);
    });
    return () => {
      cancelled = true;
    };
  }, [downloadedMap]);

  // استخدام useMemo لحفظ reciters
  const reciters = useMemo(() => quranService.getReciters(), []);

  const speeds = [
    { value: 0.5, label: '0.5x - بطيء جداً', icon: '🐢' },
    { value: 0.75, label: '0.75x - بطيء', icon: '🚶' },
    { value: 1, label: '1x - عادي', icon: '▶️' },
    { value: 1.25, label: '1.25x - سريع', icon: '🏃' },
    { value: 1.5, label: '1.5x - سريع جداً', icon: '🚀' },
    { value: 2, label: '2x - أسرع', icon: '⚡' }
  ];

  const handleClearCache = async () => {
    quranService.clearAllCaches();
    await dropLegacyAudioCache();
    setCacheInfo(quranService.getCacheInfo());
    setCacheMessage(t('تم مسح الذاكرة المؤقتة بنجاح'));
    setTimeout(() => setCacheMessage(''), 3000);
  };

  const handleClearAllDownloads = async () => {
    await clearAllDownloads();
    setCacheMessage(t('تم حذف جميع التحميلات الأوفلاين'));
    setTimeout(() => setCacheMessage(''), 3000);
  };

  const cachedItemsCount =
    (cacheInfo?.surahs || 0) +
    (cacheInfo?.timing?.timings || 0) +
    (cacheInfo?.search?.searches || 0);

  return (
    <div className="p-8 pb-32 animate-fadeIn">
      {/* Header */}
      <div className="mb-8 animate-slideDown">
        <h1 className="text-4xl font-bold mb-2">{t('الإعدادات')}</h1>
        <p className="text-gray-400">{t('تخصيص تجربة الاستماع الخاصة بك')}</p>
      </div>

      <div className="max-w-4xl space-y-6">
        {/* Theme Settings */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Palette className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('المظهر')}</h2>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-lg transition-all duration-300 hover-lift ${
                theme === 'dark'
                  ? 'bg-spotify-green text-on-accent shadow-lg shadow-spotify-green/30'
                  : 'bg-spotify-gray hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  theme === 'dark' ? 'bg-white/20' : 'bg-spotify-green/20'
                }`}>
                  <Moon size={24} className={theme === 'dark' ? 'text-white' : 'text-spotify-green'} />
                </div>
                <div className="flex-1 text-right">
                  <p className="font-semibold">{t('الوضع الداكن')}</p>
                  <p className="text-sm opacity-70">{t('افتراضي')}</p>
                </div>
                {theme === 'dark' && (
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center animate-scaleIn">
                    <span className="text-spotify-green text-lg">✓</span>
                  </div>
                )}
              </div>
            </button>

            <button
              onClick={() => setTheme('light')}
              className={`p-4 rounded-lg transition-all duration-300 hover-lift ${
                theme === 'light'
                  ? 'bg-spotify-green text-on-accent shadow-lg shadow-spotify-green/30'
                  : 'bg-spotify-gray hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  theme === 'light' ? 'bg-white/20' : 'bg-spotify-green/20'
                }`}>
                  <Sun size={24} className={theme === 'light' ? 'text-white' : 'text-spotify-green'} />
                </div>
                <div className="flex-1 text-right">
                  <p className="font-semibold">{t('الوضع الفاتح')}</p>
                  <p className="text-sm opacity-70">{t('خلفية فاتحة للقراءة نهاراً')}</p>
                </div>
                {theme === 'light' && (
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center animate-scaleIn">
                    <span className="text-spotify-green text-lg">✓</span>
                  </div>
                )}
              </div>
            </button>
          </div>
        </section>

        {/* Language Settings */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Globe className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('اللغة')}</h2>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setLanguage('ar')}
              className={`p-4 rounded-lg transition-all duration-300 hover-lift ${
                language === 'ar'
                  ? 'bg-spotify-green text-on-accent shadow-lg shadow-spotify-green/30'
                  : 'bg-spotify-gray hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center gap-3 justify-between">
                <span className="text-2xl">🇸🇦</span>
                <div className="flex-1 text-right">
                  <p className="font-semibold">{t('العربية')}</p>
                  <p className="text-sm opacity-70">{t('الافتراضية')}</p>
                </div>
                {language === 'ar' && (
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center animate-scaleIn">
                    <span className="text-spotify-green text-lg">✓</span>
                  </div>
                )}
              </div>
            </button>

            <button
              onClick={() => setLanguage('en')}
              className={`p-4 rounded-lg transition-all duration-300 hover-lift ${
                language === 'en'
                  ? 'bg-spotify-green text-on-accent shadow-lg shadow-spotify-green/30'
                  : 'bg-spotify-gray hover:bg-gray-700'
              }`}
            >
              <div className="flex items-center gap-3 justify-between">
                <span className="text-2xl">🇬🇧</span>
                <div className="flex-1 text-right">
                  <p className="font-semibold">English</p>
                  <p className="text-sm opacity-70">{t('واجهة إنجليزية')}</p>
                </div>
                {language === 'en' && (
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center animate-scaleIn">
                    <span className="text-spotify-green text-lg">✓</span>
                  </div>
                )}
              </div>
            </button>
          </div>
        </section>

        {/* Reciter Selection */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <User className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('اختيار القارئ')}</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reciters.map((reciter) => (
              <button
                key={reciter.id}
                onClick={() => setCurrentReciter(reciter.id)}
                className={`p-4 rounded-lg text-right transition-all duration-300 hover-lift animate-scaleIn ${
                  currentReciter === reciter.id
                    ? 'bg-spotify-green text-on-accent shadow-lg shadow-spotify-green/30'
                    : 'bg-spotify-gray hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                    currentReciter === reciter.id ? 'bg-white/20 scale-110' : 'bg-spotify-green/20 group-hover:scale-105'
                  }`}>
                    <User size={24} className={`transition-transform ${currentReciter === reciter.id ? 'text-white' : 'text-spotify-green'}`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold arabic-text transition-colors">{reciter.name}</p>
                    <p className="text-sm opacity-80 transition-opacity">{reciter.nameEn}</p>
                    <p className="text-xs opacity-60 mt-1 transition-opacity">{reciter.country}</p>
                  </div>
                  {currentReciter === reciter.id && (
                    <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center animate-scaleIn">
                      <span className="text-spotify-green text-lg">✓</span>
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Playback Speed */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Gauge className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('سرعة التشغيل')}</h2>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {speeds.map((speed) => (
              <button
                key={speed.value}
                onClick={() => setPlaybackSpeed(speed.value)}
                className={`p-4 rounded-lg text-center transition-all duration-300 hover-lift ${
                  playbackSpeed === speed.value
                    ? 'bg-spotify-green text-on-accent shadow-lg shadow-spotify-green/30 scale-105'
                    : 'bg-spotify-gray hover:bg-gray-700'
                }`}
              >
                <div className="text-3xl mb-2">{speed.icon}</div>
                <p className="font-semibold text-sm">{t(speed.label).split(' - ')[0]}</p>
                <p className="text-xs opacity-70 mt-1">{t(speed.label).split(' - ')[1]}</p>
                {playbackSpeed === speed.value && (
                  <div className="mt-2 w-6 h-6 bg-white rounded-full flex items-center justify-center mx-auto animate-scaleIn">
                    <span className="text-spotify-green text-lg">✓</span>
                  </div>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Volume Control */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-6">
            <Volume2 className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('مستوى الصوت')}</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Volume2 size={20} className="text-gray-400" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="flex-1 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-spotify-green"
                style={{
                  background: `linear-gradient(to left, #1DB954 ${volume * 100}%, #4b5563 ${volume * 100}%)`
                }}
              />
              <span className="text-lg font-bold w-16 text-center bg-spotify-green/20 px-3 py-1 rounded-full">
                {Math.round(volume * 100)}%
              </span>
            </div>

            {/* Quick Volume Presets */}
            <div className="flex gap-2 justify-center pt-2">
              {[0, 0.25, 0.5, 0.75, 1].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setVolume(preset)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    Math.abs(volume - preset) < 0.01
                      ? 'bg-spotify-green text-on-accent'
                      : 'bg-spotify-gray hover:bg-gray-700'
                  }`}
                >
                  {Math.round(preset * 100)}%
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Playback Settings */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Gauge className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('إعدادات التشغيل')}</h2>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-spotify-gray rounded-lg hover:bg-gray-700 transition-all">
              <div>
                <p className="font-semibold">{t('التشغيل التلقائي')}</p>
                <p className="text-sm text-gray-400">{t('تشغيل السورة التالية تلقائياً')}</p>
              </div>
              <button 
                type="button"
                role="switch"
                aria-checked={autoplay}
                aria-label={t('التشغيل التلقائي')}
                onClick={() => setAutoplay(!autoplay)}
                className={`w-14 h-7 rounded-full relative transition-all duration-300 ${
                  autoplay ? 'bg-spotify-green' : 'bg-gray-600'
                }`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-all duration-300 ${
                  autoplay ? 'right-1' : 'right-8'
                }`}></div>
              </button>
            </div>
          </div>
        </section>

        {/* Offline Downloads */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Download className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('التحميلات بدون إنترنت')}</h2>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-spotify-gray rounded-lg hover:bg-gray-700 transition-all">
              <div className="flex items-center gap-3">
                <Wifi className="text-spotify-green" size={20} />
                <div>
                  <p className="font-semibold">{t('التحميل على البيانات الخلوية')}</p>
                  <p className="text-sm text-gray-400">{t('السماح بالتحميل عبر شبكة الجوال')}</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={downloadOnCellular}
                aria-label={t('التحميل على البيانات الخلوية')}
                onClick={() => setDownloadOnCellular(!downloadOnCellular)}
                className={`w-14 h-7 rounded-full relative transition-all duration-300 ${
                  downloadOnCellular ? 'bg-spotify-green' : 'bg-gray-600'
                }`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-all duration-300 ${
                  downloadOnCellular ? 'right-1' : 'right-8'
                }`}></div>
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-spotify-gray rounded-lg">
              <div className="flex items-center gap-3">
                <HardDrive className="text-spotify-green" size={20} />
                <div>
                  <p className="font-semibold">{t('مساحة التخزين')}</p>
                  <p className="text-sm text-gray-400">
                    {formatBytes(storageEstimate.downloadedBytes)} • {storageEstimate.downloadedCount} {t('سورة محفوظة')}
                    {storageEstimate.quotaBytes ? ` / ${formatBytes(storageEstimate.quotaBytes)} ${t('متاحة')}` : ''}
                  </p>
                </div>
              </div>
              {downloadedList.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllDownloads}
                  className="bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2"
                >
                  <Trash2 size={16} />
                  {t('حذف الكل')}
                </button>
              )}
            </div>

            {downloadedList.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                {downloadedList.map((item) => {
                  const surah = surahsData.find((s) => s.number === item.surahNumber);
                  const reciter = getReciter(item.reciterId);
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between p-3 bg-spotify-gray/70 rounded-lg border border-gray-700/50"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold arabic-text truncate">
                          {surah?.name || `#${item.surahNumber}`}
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                          {reciter?.name} • {formatBytes(item.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDownload(item.reciterId, item.surahNumber)}
                        className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                        title={t('حذف التحميل')}
                        aria-label={t('حذف التحميل')}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-400 px-2">
                {t('لم تقم بتحميل أي سورة بعد. يمكنك التحميل من صفحة المكتبة للاستماع بدون إنترنت.')}
              </p>
            )}
          </div>
        </section>

        {/* Cache & Storage */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <HardDrive className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('الذاكرة المؤقتة')}</h2>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-spotify-gray rounded-lg">
              <div className="flex items-center gap-3">
                <HardDrive className="text-spotify-green" size={20} />
                <div>
                  <p className="font-semibold">{t('البيانات المخزنة في الجلسة')}</p>
                  <p className="text-sm text-gray-400">
                    {cachedItemsCount} {t('عنصر مخزّن (نصوص وتوقيتات ونتائج بحث)')}
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={handleClearCache}
                className="bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2"
              >
                <Trash2 size={16} />
                {t('مسح الذاكرة')}
              </button>
            </div>

            {cacheMessage && (
              <p className="text-sm text-spotify-green font-semibold px-2" role="status" aria-live="polite">
                {cacheMessage}
              </p>
            )}

            <div className="p-4 bg-spotify-gray/50 rounded-lg border border-gray-700">
              <div className="flex items-start gap-3">
                <Info className="text-spotify-green mt-0.5" size={20} />
                <div className="text-sm text-gray-400">
                  <p className="font-semibold text-white mb-1">{t('💡 نصيحة:')}</p>
                  <p>{t('يتم حفظ النصوص والتوقيتات مؤقتاً أثناء الجلسة لتسريع التصفح، ويمكنك مسحها في أي وقت.')}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Security & Privacy */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Shield className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('الخصوصية والأمان')}</h2>
          </div>
          
          <div className="space-y-3">
            <div className="p-4 bg-spotify-gray rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-spotify-green/20 rounded-full flex items-center justify-center">
                  <span className="text-spotify-green text-lg">✓</span>
                </div>
                <p className="font-semibold">{t('لا نجمع بيانات شخصية')}</p>
              </div>
              <p className="text-sm text-gray-400 mr-11">
                {t('جميع البيانات محفوظة محلياً على جهازك فقط')}
              </p>
            </div>

            <div className="p-4 bg-spotify-gray rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-spotify-green/20 rounded-full flex items-center justify-center">
                  <span className="text-spotify-green text-lg">✓</span>
                </div>
                <p className="font-semibold">{t('اتصال آمن (HTTPS)')}</p>
              </div>
              <p className="text-sm text-gray-400 mr-11">
                {t('جميع الطلبات مشفرة ومحمية')}
              </p>
            </div>

            <div className="p-4 bg-spotify-gray rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 bg-spotify-green/20 rounded-full flex items-center justify-center">
                  <span className="text-spotify-green text-lg">✓</span>
                </div>
                <p className="font-semibold">{t('بدون إعلانات')}</p>
              </div>
              <p className="text-sm text-gray-400 mr-11">
                {t('تجربة استماع نقية دون إزعاج')}
              </p>
            </div>
          </div>
        </section>

        {/* Keyboard Shortcuts */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Keyboard className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('اختصارات لوحة المفاتيح')}</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {KEYBOARD_SHORTCUTS.map((shortcut) => (
              <div 
                key={shortcut.key}
                className="flex items-center justify-between p-3 bg-spotify-gray rounded-lg hover:bg-gray-700 transition-all"
              >
                <span className="text-gray-300">{t(shortcut.action)}</span>
                <kbd className="bg-spotify-black px-3 py-1 rounded-lg text-spotify-green font-mono text-sm border border-gray-600">
                  {shortcut.key}
                </kbd>
              </div>
            ))}
          </div>
          
          <div className="mt-4 p-4 bg-spotify-gray/50 rounded-lg border border-gray-700">
            <div className="flex items-start gap-3">
              <Info className="text-spotify-green mt-0.5" size={20} />
              <p className="text-sm text-gray-400">
                {t('💡 استخدم اختصارات لوحة المفاتيح للتحكم السريع بالمشغل دون استخدام الماوس')}
              </p>
            </div>
          </div>
        </section>

        {/* About */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all hover:shadow-xl hover:shadow-spotify-green/10 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Info className="text-spotify-green transition-transform hover:scale-110" size={24} />
            <h2 className="text-2xl font-bold">{t('عن التطبيق')}</h2>
          </div>
          
          <div className="space-y-4">
            {/* App Info Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-spotify-gray p-4 rounded-lg text-center">
                <p className="text-gray-400 text-sm mb-1">{t('الإصدار')}</p>
                <p className="text-white font-bold text-lg">2.0.0</p>
              </div>
              <div className="bg-spotify-gray p-4 rounded-lg text-center">
                <p className="text-gray-400 text-sm mb-1">{t('تاريخ الإصدار')}</p>
                <p className="text-white font-bold text-lg">{t('أكتوبر 2025')}</p>
              </div>
              <div className="bg-spotify-gray p-4 rounded-lg text-center">
                <p className="text-gray-400 text-sm mb-1">{t('عدد القراء')}</p>
                <p className="text-white font-bold text-lg">{t('5 قراء')}</p>
              </div>
              <div className="bg-spotify-gray p-4 rounded-lg text-center">
                <p className="text-gray-400 text-sm mb-1">{t('عدد السور')}</p>
                <p className="text-white font-bold text-lg">{t('114 سورة')}</p>
              </div>
            </div>

            {/* Tech Stack */}
            <div className="bg-spotify-gray p-4 rounded-lg">
              <p className="font-semibold mb-3">{t('التقنيات المستخدمة:')}</p>
              <div className="flex flex-wrap gap-2">
                {['React 18', 'Vite', 'Tailwind CSS', 'Zustand', 'Howler.js', 'PWA'].map((tech) => (
                  <span key={tech} className="bg-spotify-green/20 text-spotify-green px-3 py-1 rounded-full text-xs font-semibold">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Credits */}
            <div className="bg-spotify-gray p-4 rounded-lg">
              <p className="font-semibold mb-2">{t('الشكر والتقدير:')}</p>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>{t('• mp3quran.net - مصدر التلاوات الصوتية')}</li>
                <li>{t('• api.alquran.cloud - بيانات القرآن الكريم')}</li>
                <li>{t('• api.qurani.ai - التزامن الدقيق للآيات')}</li>
              </ul>
            </div>

            {/* Copyright */}
            <div className="mt-6 pt-6 border-t border-gray-700 text-center">
              <p className="text-sm text-gray-400 mb-2">
                {t('صُنع بـ')} <span className="text-red-500">❤️</span> {t('للمسلمين في كل مكان')}
              </p>
              <p className="text-xs text-content-secondary">
                {t('جميع الحقوق محفوظة © 2025 مشغل القرآن الكريم')}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
});

export default Settings;
