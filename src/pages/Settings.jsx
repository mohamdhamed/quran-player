import { useMemo, memo, useState, useEffect, useRef } from 'react';
import { Volume2, Gauge, User, Download, Upload, Wifi, Moon, Sun, Globe, Palette, Shield, Info, Trash2, HardDrive, Keyboard, Check, Heart } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useOfflineStore } from '../store/offlineStore';
import quranService from '../services/QuranService';
import { dropLegacyAudioCache } from '../services/audioCacheCleanup';
import { getStorageEstimate, formatBytes } from '../services/offlineStorage';
import { getReciter } from '../services/reciterRegistry';
import { createBackupPayload, parseBackupPayload } from '../utils/backupData';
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
  const [backupMessage, setBackupMessage] = useState('');
  const [backupError, setBackupError] = useState('');
  const fileInputRef = useRef(null);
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
    { value: 0.5, label: '0.5x - بطيء جداً' },
    { value: 0.75, label: '0.75x - بطيء' },
    { value: 1, label: '1x - عادي' },
    { value: 1.25, label: '1.25x - سريع' },
    { value: 1.5, label: '1.5x - سريع جداً' },
    { value: 2, label: '2x - أسرع' }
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

  const handleExportBackup = () => {
    setBackupError('');
    const payload = createBackupPayload(usePlayerStore.getState());
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `quran-player-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setBackupMessage(t('تم تصدير النسخة الاحتياطية بنجاح'));
    setTimeout(() => setBackupMessage(''), 3000);
  };

  const handleImportBackup = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setBackupMessage('');
    setBackupError('');

    try {
      const text = await file.text();
      const parsed = parseBackupPayload(text);
      usePlayerStore.getState().importBackupData(parsed);
      setBackupMessage(t('تم استعادة النسخة الاحتياطية بنجاح'));
      setTimeout(() => setBackupMessage(''), 4000);
    } catch (error) {
      setBackupError(error?.message || t('فشل استيراد النسخة الاحتياطية'));
    }
  };

  const cachedItemsCount =
    (cacheInfo?.surahs || 0) +
    (cacheInfo?.timing?.timings || 0) +
    (cacheInfo?.search?.searches || 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn">
      {/* Header */}
      <div className="mb-8 animate-slideDown">
        <h1 className="text-3xl md:text-4xl font-bold text-content mb-2">{t('الإعدادات')}</h1>
        <p className="text-content-secondary">{t('تخصيص تجربة الاستماع الخاصة بك')}</p>
      </div>

      <div className="space-y-6">
        {/* Theme Settings */}
        <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Palette className="text-accent" size={22} />
            <h2 className="text-xl sm:text-2xl font-bold text-content">{t('المظهر')}</h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`p-4 rounded-xl transition-all duration-200 border ${
                theme === 'dark'
                  ? 'bg-accent text-on-accent border-accent shadow-md'
                  : 'bg-surface-overlay/60 border-gray-800 hover:border-accent/40 text-content'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${
                  theme === 'dark' ? 'bg-on-accent/15' : 'bg-accent/15'
                }`}>
                  <Moon size={20} className={theme === 'dark' ? 'text-on-accent' : 'text-accent'} />
                </div>
                <div className="flex-1 min-w-0 text-right">
                  <p className="font-semibold">{t('الوضع الداكن')}</p>
                  <p className={`text-xs mt-0.5 ${theme === 'dark' ? 'text-on-accent/85' : 'text-content-secondary'}`}>
                    {t('افتراضي')}
                  </p>
                </div>
                {theme === 'dark' && (
                  <div className="w-6 h-6 bg-on-accent text-accent rounded-full flex items-center justify-center flex-shrink-0">
                    <Check size={14} strokeWidth={3} />
                  </div>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`p-4 rounded-xl transition-all duration-200 border ${
                theme === 'light'
                  ? 'bg-accent text-on-accent border-accent shadow-md'
                  : 'bg-surface-overlay/60 border-gray-800 hover:border-accent/40 text-content'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${
                  theme === 'light' ? 'bg-on-accent/15' : 'bg-accent/15'
                }`}>
                  <Sun size={20} className={theme === 'light' ? 'text-on-accent' : 'text-accent'} />
                </div>
                <div className="flex-1 min-w-0 text-right">
                  <p className="font-semibold">{t('الوضع الفاتح')}</p>
                  <p className={`text-xs mt-0.5 ${theme === 'light' ? 'text-on-accent/85' : 'text-content-secondary'}`}>
                    {t('خلفية فاتحة للقراءة نهاراً')}
                  </p>
                </div>
                {theme === 'light' && (
                  <div className="w-6 h-6 bg-on-accent text-accent rounded-full flex items-center justify-center flex-shrink-0">
                    <Check size={14} strokeWidth={3} />
                  </div>
                )}
              </div>
            </button>
          </div>
        </section>

        {/* Language Settings */}
        <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Globe className="text-accent" size={22} />
            <h2 className="text-xl sm:text-2xl font-bold text-content">{t('اللغة')}</h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`p-4 rounded-xl transition-all duration-200 border ${
                language === 'ar'
                  ? 'bg-accent text-on-accent border-accent shadow-md'
                  : 'bg-surface-overlay/60 border-gray-800 hover:border-accent/40 text-content'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center font-arabic font-bold text-lg flex-shrink-0 ${
                  language === 'ar' ? 'bg-on-accent/15 text-on-accent' : 'bg-accent/15 text-accent'
                }`}>
                  ع
                </div>
                <div className="flex-1 min-w-0 text-right">
                  <p className="font-semibold">{t('العربية')}</p>
                  <p className={`text-xs mt-0.5 ${language === 'ar' ? 'text-on-accent/85' : 'text-content-secondary'}`}>
                    {t('الافتراضية')}
                  </p>
                </div>
                {language === 'ar' && (
                  <div className="w-6 h-6 bg-on-accent text-accent rounded-full flex items-center justify-center flex-shrink-0">
                    <Check size={14} strokeWidth={3} />
                  </div>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`p-4 rounded-xl transition-all duration-200 border ${
                language === 'en'
                  ? 'bg-accent text-on-accent border-accent shadow-md'
                  : 'bg-surface-overlay/60 border-gray-800 hover:border-accent/40 text-content'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                  language === 'en' ? 'bg-on-accent/15 text-on-accent' : 'bg-accent/15 text-accent'
                }`}>
                  EN
                </div>
                <div className="flex-1 min-w-0 text-right">
                  <p className="font-semibold">English</p>
                  <p className={`text-xs mt-0.5 ${language === 'en' ? 'text-on-accent/85' : 'text-content-secondary'}`}>
                    {t('واجهة إنجليزية')}
                  </p>
                </div>
                {language === 'en' && (
                  <div className="w-6 h-6 bg-on-accent text-accent rounded-full flex items-center justify-center flex-shrink-0">
                    <Check size={14} strokeWidth={3} />
                  </div>
                )}
              </div>
            </button>
          </div>
        </section>

        {/* Reciter Selection */}
        <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6 animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <User className="text-accent" size={22} />
            <h2 className="text-xl sm:text-2xl font-bold text-content">{t('اختيار القارئ')}</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {reciters.map((reciter) => {
              const isSelected = currentReciter === reciter.id;
              return (
                <button
                  key={reciter.id}
                  type="button"
                  onClick={() => setCurrentReciter(reciter.id)}
                  className={`p-4 rounded-xl text-right transition-all duration-200 border ${
                    isSelected
                      ? 'bg-accent text-on-accent border-accent shadow-md'
                      : 'bg-surface-overlay/60 border-gray-800 hover:border-accent/40 text-content'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center font-arabic font-bold text-lg flex-shrink-0 ${
                      isSelected ? 'bg-on-accent/15 text-on-accent' : 'bg-accent/15 text-accent'
                    }`}>
                      {reciter.name.trim().charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold arabic-text truncate">{reciter.name}</p>
                      <p
                        dir="ltr"
                        className={`text-xs truncate text-right ${
                          isSelected ? 'text-on-accent/85' : 'text-content-secondary'
                        }`}
                      >
                        {reciter.nameEn}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 bg-on-accent text-accent rounded-full flex items-center justify-center flex-shrink-0">
                        <Check size={14} strokeWidth={3} />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Playback Speed */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Gauge className="text-accent" size={24} />
            <h2 className="text-2xl font-bold">{t('سرعة التشغيل')}</h2>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {speeds.map((speed) => {
              const isSelected = playbackSpeed === speed.value;
              const [rateText, descText] = t(speed.label).split(' - ');
              return (
                <button
                  key={speed.value}
                  type="button"
                  onClick={() => setPlaybackSpeed(speed.value)}
                  className={`p-4 rounded-xl text-center transition-all duration-200 border ${
                    isSelected
                      ? 'bg-accent text-on-accent border-accent shadow-md'
                      : 'bg-surface-raised border-gray-700/50 hover:border-accent/40 text-content'
                  }`}
                >
                  <p className="font-bold text-xl">{rateText}</p>
                  <p className={`text-xs mt-1 ${isSelected ? 'text-on-accent/90 font-medium' : 'text-content-secondary'}`}>
                    {descText}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Volume Control */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all animate-slideUp">
          <div className="flex items-center gap-3 mb-6">
            <Volume2 className="text-accent" size={24} />
            <h2 className="text-2xl font-bold">{t('مستوى الصوت')}</h2>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Volume2 size={20} className="text-content-secondary" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="flex-1 h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-accent"
                style={{
                  background: `linear-gradient(to left, rgb(var(--accent)) ${volume * 100}%, rgb(var(--gray-600)) ${volume * 100}%)`
                }}
              />
              <span className="text-lg font-bold w-16 text-center bg-accent/15 text-accent px-3 py-1 rounded-full">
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
                  <p className="font-semibold text-content mb-1">{t('نصيحة:')}</p>
                  <p>{t('يتم حفظ النصوص والتوقيتات مؤقتاً أثناء الجلسة لتسريع التصفح، ويمكنك مسحها في أي وقت.')}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Backup & Restore */}
        <section className="bg-spotify-lightGray rounded-lg p-6 transition-all animate-slideUp">
          <div className="flex items-center gap-3 mb-4">
            <Download className="text-accent" size={24} />
            <h2 className="text-2xl font-bold">{t('النسخ الاحتياطي والاستعادة')}</h2>
          </div>

          <div className="space-y-4">
            <p className="text-sm text-gray-400">
              {t('احفظ نسخة من المفضلة وقوائم التشغيل والعلامات المرجعية والإعدادات كملف JSON لاستعادتها على أي جهاز.')}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleExportBackup}
                className="bg-accent text-on-accent hover:opacity-90 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center gap-2"
              >
                <Download size={16} />
                {t('تصدير نسخة احتياطية')}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bg-surface-raised border border-gray-700/50 hover:border-accent text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-all flex items-center gap-2"
              >
                <Upload size={16} className="text-accent" />
                {t('استيراد نسخة احتياطية')}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportBackup}
                className="hidden"
                aria-label={t('استيراد نسخة احتياطية')}
              />
            </div>

            {backupMessage && (
              <p className="text-sm text-accent font-semibold px-1" role="status" aria-live="polite">
                {backupMessage}
              </p>
            )}

            {backupError && (
              <p className="text-sm text-red-400 font-semibold px-1" role="alert">
                {backupError}
              </p>
            )}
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
                  <Check size={16} className="text-accent" strokeWidth={2.5} />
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
                  <Check size={16} className="text-accent" strokeWidth={2.5} />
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
                  <Check size={16} className="text-accent" strokeWidth={2.5} />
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
                {t('استخدم اختصارات لوحة المفاتيح للتحكم السريع بالمشغل دون استخدام الماوس')}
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
                <p className="text-content font-bold text-lg">{reciters.length} {t('قراء')}</p>
              </div>
              <div className="bg-spotify-gray p-4 rounded-lg text-center">
                <p className="text-gray-400 text-sm mb-1">{t('عدد السور')}</p>
                <p className="text-content font-bold text-lg">{t('114 سورة')}</p>
              </div>
            </div>

            {/* Tech Stack */}
            <div className="bg-spotify-gray p-4 rounded-lg">
              <p className="font-semibold mb-3">{t('التقنيات المستخدمة:')}</p>
              <div className="flex flex-wrap gap-2">
                {['React 18', 'Vite', 'Tailwind CSS', 'Zustand', 'Howler.js', 'IndexedDB', 'PWA'].map((tech) => (
                  <span key={tech} className="bg-accent/15 text-accent px-3 py-1 rounded-full text-xs font-semibold">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Credits */}
            <div className="bg-spotify-gray p-4 rounded-lg">
              <p className="font-semibold mb-2">{t('الشكر والتقدير:')}</p>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>{t('• mp3quran.net - التلاوات الصوتية وتوقيتات الآيات والمصحف')}</li>
                <li>{t('• api.alquran.cloud - نص القرآن الكريم والتفسير الميسر')}</li>
              </ul>
            </div>

            {/* Copyright */}
            <div className="mt-6 pt-6 border-t border-gray-700 text-center">
              <p className="text-sm text-content-secondary mb-2 flex items-center justify-center gap-1.5">
                <span>{t('صُنع بـ')}</span>
                <Heart size={14} fill="currentColor" className="text-accent" aria-hidden="true" />
                <span>{t('للمسلمين في كل مكان')}</span>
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
