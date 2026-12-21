import { useMemo, memo, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Volume2,
  Gauge,
  User,
  Users,
  Download,
  Upload,
  Wifi,
  Moon,
  Sun,
  Globe,
  Palette,
  Shield,
  Info,
  Trash2,
  HardDrive,
  Keyboard,
  Check,
  Heart,
  SlidersHorizontal,
  ChevronLeft,
  ArrowRight
} from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useOfflineStore } from '../store/offlineStore';
import { useRecitersStore } from '../store/recitersStore';
import quranService from '../services/QuranService';
import { dropLegacyAudioCache } from '../services/audioCacheCleanup';
import { getStorageEstimate, formatBytes } from '../services/offlineStorage';
import { getQuickAccessReciters, getReciter } from '../services/reciterRegistry';
import { createBackupPayload, parseBackupPayload } from '../utils/backupData';
import surahsData from '../data/surahs.json';
import { KEYBOARD_SHORTCUTS } from '../hooks/useKeyboardShortcuts';
import { useTranslation } from '../i18n';

const SPEEDS = [
  { value: 0.5, label: '0.5x - بطيء جداً' },
  { value: 0.75, label: '0.75x - بطيء' },
  { value: 1, label: '1x - عادي' },
  { value: 1.25, label: '1.25x - سريع' },
  { value: 1.5, label: '1.5x - سريع جداً' },
  { value: 2, label: '2x - أسرع' }
];

const Settings = memo(function Settings() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const currentReciter = usePlayerStore((state) => state.currentReciter);
  const pinnedIds = useRecitersStore((state) => state.pinnedIds);
  const setCurrentReciter = usePlayerStore((state) => state.setCurrentReciter);
  const volume = usePlayerStore((state) => state.volume);
  const setVolume = usePlayerStore((state) => state.setVolume);
  const playbackSpeed = usePlayerStore((state) => state.playbackSpeed);
  const setPlaybackSpeed = usePlayerStore((state) => state.setPlaybackSpeed);
  const theme = usePlayerStore((state) => state.theme);
  const setTheme = usePlayerStore((state) => state.setTheme);
  const setLanguage = usePlayerStore((state) => state.setLanguage);
  const autoplay = usePlayerStore((state) => state.autoplay);
  const setAutoplay = usePlayerStore((state) => state.setAutoplay);
  const downloadOnCellular = usePlayerStore((state) => state.downloadOnCellular);
  const setDownloadOnCellular = usePlayerStore((state) => state.setDownloadOnCellular);

  const downloadedMap = useOfflineStore((state) => state.downloaded);
  const removeDownload = useOfflineStore((state) => state.removeDownload);
  const clearAllDownloads = useOfflineStore((state) => state.clearAllDownloads);

  // null = عرض شبكة البطاقات المختصرة | string = عرض تفاصيل البطاقة المختارة
  const [activeCategory, setActiveCategory] = useState(null);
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

  const reciters = useMemo(
    () => getQuickAccessReciters(pinnedIds, currentReciter),
    [pinnedIds, currentReciter]
  );
  const activeReciterObj = useMemo(() => getReciter(currentReciter), [currentReciter]);
  const activeReciterLabel = language === 'en' ? activeReciterObj.nameEn : activeReciterObj.name;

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

  const categories = [
    {
      id: 'appearance',
      title: 'المظهر واللغة',
      description: 'الوضع الليلي والفاتح ولغة الواجهة',
      value: `${t(theme === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح')} • ${language === 'ar' ? t('العربية') : 'English'}`,
      Icon: Palette
    },
    {
      id: 'reciter',
      title: 'القارئ',
      description: 'اختر القارئ المفضل للتلاوة',
      value: activeReciterLabel,
      Icon: User
    },
    {
      id: 'playback',
      title: 'الصوت والتشغيل',
      description: 'السرعة ومستوى الصوت والتشغيل التلقائي',
      value: `${playbackSpeed}x • ${Math.round(volume * 100)}%`,
      Icon: SlidersHorizontal
    },
    {
      id: 'storage',
      title: 'التحميلات والتخزين',
      description: 'السور المحفوظة والذاكرة المؤقتة',
      value: `${storageEstimate.downloadedCount} ${t('سورة محفوظة')} • ${formatBytes(storageEstimate.downloadedBytes)}`,
      Icon: HardDrive
    },
    {
      id: 'backup',
      title: 'النسخ الاحتياطي',
      description: 'تصدير واستيراد بياناتك كملف JSON',
      value: t('تصدير / استيراد'),
      Icon: Download
    },
    {
      id: 'about',
      title: 'عن التطبيق والاختصارات',
      description: 'الاختصارات والخصوصية ومعلومات الإصدار',
      value: (
        <>
          <bdi>v2.0.0</bdi> • <bdi>{reciters.length} {t('قراء')}</bdi>
        </>
      ),
      Icon: Info
    }
  ];

  const activeCategoryMeta = categories.find((c) => c.id === activeCategory);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn">
      {/* Header */}
      <div className="mb-7">
        {activeCategory ? (
          <>
            <button
              type="button"
              onClick={() => setActiveCategory(null)}
              className="inline-flex items-center gap-2 text-sm font-medium text-content-secondary hover:text-accent transition-colors mb-4"
            >
              <ArrowRight size={18} className={language === 'en' ? 'rotate-180' : ''} />
              <span>{t('العودة للإعدادات')}</span>
            </button>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center flex-shrink-0">
                {activeCategoryMeta && <activeCategoryMeta.Icon size={22} className="text-accent" />}
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-content">
                  {activeCategoryMeta ? t(activeCategoryMeta.title) : t('الإعدادات')}
                </h1>
                <p className="text-sm text-content-secondary mt-0.5">
                  {activeCategoryMeta ? t(activeCategoryMeta.description) : ''}
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-3xl md:text-4xl font-bold text-content mb-1.5">{t('الإعدادات')}</h1>
            <p className="text-sm sm:text-base text-content-secondary">
              {t('تخصيص تجربة الاستماع الخاصة بك')}
            </p>
          </>
        )}
      </div>

      {/* الشبكة الرئيسية للبطاقات (Compact 2×3 Hub) */}
      {!activeCategory && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-fadeIn">
          {categories.map(({ id, title, description, value, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveCategory(id)}
              className="group bg-surface-raised border border-gray-800 hover:border-accent/50 hover:bg-surface-overlay/60 rounded-2xl p-4 sm:p-5 text-start transition-all duration-200 hover:-translate-y-0.5 flex flex-col justify-between sm:min-h-[164px]"
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent flex-shrink-0">
                  <Icon size={20} />
                </div>
                <ChevronLeft
                  size={18}
                  className={`text-content-muted group-hover:text-accent transition-colors mt-1 flex-shrink-0 ${
                    language === 'en' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </div>

              <div className="mt-3.5 sm:mt-5 w-full min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-content group-hover:text-accent transition-colors truncate">
                  {t(title)}
                </h2>
                <p className="text-xs text-content-secondary mt-0.5 sm:mt-1 line-clamp-1">
                  {t(description)}
                </p>
                <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-gray-800/80">
                  <span className="inline-block max-w-full truncate px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface-overlay text-accent border border-accent/20">
                    {value}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* تفاصيل: المظهر واللغة */}
      {activeCategory === 'appearance' && (
        <div className="space-y-5 max-w-4xl animate-fadeIn">
          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Palette className="text-accent" size={20} />
              <h2 className="text-xl font-bold text-content">{t('المظهر')}</h2>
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
                  <div className="flex-1 min-w-0 text-start">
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
                  <div className="flex-1 min-w-0 text-start">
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

          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Globe className="text-accent" size={20} />
              <h2 className="text-xl font-bold text-content">{t('اللغة')}</h2>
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
                  <div className="flex-1 min-w-0 text-start">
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
                  <div className="flex-1 min-w-0 text-start">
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
        </div>
      )}

      {/* تفاصيل: اختيار القارئ */}
      {activeCategory === 'reciter' && (
        <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6 space-y-5 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-accent/10 border border-accent/25">
            <div className="min-w-0">
              <p className="font-bold text-content">{t('مكتبة كل القراء (277+)')}</p>
              <p className="text-xs text-content-secondary mt-0.5">
                {t('ابحث وثبّت أي قارئ من فهرس mp3quran.net الكامل بتوقيتات دقيقة')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/reciters')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-on-accent text-sm font-semibold transition-colors flex-shrink-0"
            >
              <Users size={16} />
              <span>{t('فتح المكتبة')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {reciters.map((reciter) => {
              const isSelected = currentReciter === reciter.id;
              return (
                <button
                  key={reciter.id}
                  type="button"
                  onClick={() => setCurrentReciter(reciter.id)}
                  className={`p-4 rounded-xl text-start transition-all duration-200 border ${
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
                        className={`text-xs truncate ${
                          language === 'en' ? 'text-left' : 'text-right'
                        } ${isSelected ? 'text-on-accent/85' : 'text-content-secondary'}`}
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
      )}

      {/* تفاصيل: الصوت والتشغيل */}
      {activeCategory === 'playback' && (
        <div className="space-y-5 max-w-4xl animate-fadeIn">
          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Gauge className="text-accent" size={20} />
              <h2 className="text-xl font-bold text-content">{t('سرعة التشغيل')}</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SPEEDS.map((speed) => {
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
                        : 'bg-surface-overlay/60 border-gray-800 hover:border-accent/40 text-content'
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

          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-5">
              <Volume2 className="text-accent" size={20} />
              <h2 className="text-xl font-bold text-content">{t('مستوى الصوت')}</h2>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Volume2 size={20} className="text-content-secondary flex-shrink-0" />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  aria-label={t('مستوى الصوت')}
                  className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-accent"
                  style={{
                    background: `linear-gradient(${language === 'en' ? 'to right' : 'to left'}, rgb(var(--accent)) ${volume * 100}%, rgb(var(--gray-700)) ${volume * 100}%)`
                  }}
                />
                <span className="text-sm font-bold w-14 text-center bg-accent/15 text-accent px-2.5 py-1 rounded-full border border-accent/25">
                  {Math.round(volume * 100)}%
                </span>
              </div>

              <div className="flex flex-wrap gap-2 justify-center pt-1">
                {[0, 0.25, 0.5, 0.75, 1].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setVolume(preset)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors border ${
                      Math.abs(volume - preset) < 0.01
                        ? 'bg-accent text-on-accent border-accent'
                        : 'bg-surface-overlay/60 border-gray-800 text-content-secondary hover:text-content hover:border-accent/40'
                    }`}
                  >
                    {Math.round(preset * 100)}%
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-content">{t('التشغيل التلقائي')}</h2>
                <p className="text-sm text-content-secondary mt-0.5">{t('تشغيل السورة التالية تلقائياً')}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoplay}
                aria-label={t('التشغيل التلقائي')}
                onClick={() => setAutoplay(!autoplay)}
                className={`w-14 h-7 rounded-full relative transition-colors flex-shrink-0 ${
                  autoplay ? 'bg-accent' : 'bg-gray-600'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-all duration-200 ${
                    autoplay ? 'end-1' : 'start-1'
                  }`}
                />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* تفاصيل: التحميلات والتخزين */}
      {activeCategory === 'storage' && (
        <div className="space-y-5 max-w-4xl animate-fadeIn">
          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Download className="text-accent" size={20} />
              <h2 className="text-xl font-bold text-content">{t('التحميلات بدون إنترنت')}</h2>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 bg-surface-overlay/60 border border-gray-800 rounded-xl">
              <div className="flex items-center gap-3 min-w-0">
                <Wifi className="text-accent flex-shrink-0" size={20} />
                <div className="min-w-0">
                  <p className="font-semibold text-content">{t('التحميل على البيانات الخلوية')}</p>
                  <p className="text-xs sm:text-sm text-content-secondary">{t('السماح بالتحميل عبر شبكة الجوال')}</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={downloadOnCellular}
                aria-label={t('التحميل على البيانات الخلوية')}
                onClick={() => setDownloadOnCellular(!downloadOnCellular)}
                className={`w-14 h-7 rounded-full relative transition-colors flex-shrink-0 ${
                  downloadOnCellular ? 'bg-accent' : 'bg-gray-600'
                }`}
              >
                <div
                  className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-all duration-200 ${
                    downloadOnCellular ? 'end-1' : 'start-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-surface-overlay/60 border border-gray-800 rounded-xl">
              <div className="flex items-center gap-3 min-w-0">
                <HardDrive className="text-accent flex-shrink-0" size={20} />
                <div className="min-w-0">
                  <p className="font-semibold text-content">{t('مساحة التخزين')}</p>
                  <p className="text-xs sm:text-sm text-content-secondary">
                    {formatBytes(storageEstimate.downloadedBytes)} • {storageEstimate.downloadedCount} {t('سورة محفوظة')}
                    {storageEstimate.quotaBytes ? ` / ${formatBytes(storageEstimate.quotaBytes)} ${t('متاحة')}` : ''}
                  </p>
                </div>
              </div>
              {downloadedList.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllDownloads}
                  className="bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"
                >
                  <Trash2 size={15} />
                  <span>{t('حذف الكل')}</span>
                </button>
              )}
            </div>

            {downloadedList.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto subtle-scrollbar">
                {downloadedList.map((item) => {
                  const surah = surahsData.find((s) => s.number === item.surahNumber);
                  const reciter = getReciter(item.reciterId);
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between p-3 bg-surface-overlay/40 rounded-xl border border-gray-800"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold arabic-text text-content truncate">
                          {surah?.name || `#${item.surahNumber}`}
                        </p>
                        <p className="text-xs text-content-secondary truncate">
                          {reciter?.name} • {formatBytes(item.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDownload(item.reciterId, item.surahNumber)}
                        className="p-2 text-red-400 hover:bg-red-500/15 rounded-lg transition-colors"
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
              <p className="text-sm text-content-secondary px-1">
                {t('لم تقم بتحميل أي سورة بعد. يمكنك التحميل من صفحة المكتبة للاستماع بدون إنترنت.')}
              </p>
            )}
          </section>

          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <HardDrive className="text-accent" size={20} />
              <h2 className="text-xl font-bold text-content">{t('الذاكرة المؤقتة')}</h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-surface-overlay/60 border border-gray-800 rounded-xl">
              <div>
                <p className="font-semibold text-content">{t('البيانات المخزنة في الجلسة')}</p>
                <p className="text-xs sm:text-sm text-content-secondary">
                  {cachedItemsCount} {t('عنصر مخزّن (نصوص وتوقيتات ونتائج بحث)')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClearCache}
                className="bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-400 px-4 py-2 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"
              >
                <Trash2 size={15} />
                <span>{t('مسح الذاكرة')}</span>
              </button>
            </div>

            {cacheMessage && (
              <p className="text-sm text-accent font-semibold px-1" role="status" aria-live="polite">
                {cacheMessage}
              </p>
            )}

            <div className="p-4 bg-surface-overlay/40 rounded-xl border border-gray-800 flex items-start gap-3">
              <Info className="text-accent mt-0.5 flex-shrink-0" size={18} />
              <div className="text-xs sm:text-sm text-content-secondary">
                <p className="font-semibold text-content mb-0.5">{t('نصيحة:')}</p>
                <p>{t('يتم حفظ النصوص والتوقيتات مؤقتاً أثناء الجلسة لتسريع التصفح، ويمكنك مسحها في أي وقت.')}</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* تفاصيل: النسخ الاحتياطي */}
      {activeCategory === 'backup' && (
        <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6 max-w-4xl space-y-4 animate-fadeIn">
          <p className="text-sm text-content-secondary leading-relaxed">
            {t('احفظ نسخة من المفضلة وقوائم التشغيل والعلامات المرجعية والإعدادات كملف JSON لاستعادتها على أي جهاز.')}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportBackup}
              className="bg-accent hover:bg-accent-hover text-on-accent px-5 py-2.5 rounded-full text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <Download size={16} />
              <span>{t('تصدير نسخة احتياطية')}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="bg-surface-overlay border border-gray-700 hover:border-accent text-content px-5 py-2.5 rounded-full text-sm font-semibold transition-colors flex items-center gap-2"
            >
              <Upload size={16} className="text-accent" />
              <span>{t('استيراد نسخة احتياطية')}</span>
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
            <p className="text-sm text-accent font-semibold" role="status" aria-live="polite">
              {backupMessage}
            </p>
          )}

          {backupError && (
            <p className="text-sm text-red-400 font-semibold" role="alert">
              {backupError}
            </p>
          )}
        </section>
      )}

      {/* تفاصيل: عن التطبيق والاختصارات والخصوصية */}
      {activeCategory === 'about' && (
        <div className="space-y-5 max-w-4xl animate-fadeIn">
          {/* اختصارات لوحة المفاتيح */}
          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Keyboard className="text-accent" size={20} />
              <h2 className="text-xl font-bold text-content">{t('اختصارات لوحة المفاتيح')}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {KEYBOARD_SHORTCUTS.map((shortcut) => (
                <div
                  key={shortcut.key}
                  className="flex items-center justify-between p-3 bg-surface-overlay/60 border border-gray-800 rounded-xl"
                >
                  <span className="text-sm text-content">{t(shortcut.action)}</span>
                  <kbd className="bg-surface px-2.5 py-1 rounded-lg text-accent font-mono text-xs border border-gray-700">
                    {shortcut.key}
                  </kbd>
                </div>
              ))}
            </div>
          </section>

          {/* الخصوصية والأمان */}
          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <Shield className="text-accent" size={20} />
              <h2 className="text-xl font-bold text-content">{t('الخصوصية والأمان')}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { title: 'لا نجمع بيانات شخصية', desc: 'جميع البيانات محفوظة محلياً على جهازك فقط' },
                { title: 'اتصال آمن (HTTPS)', desc: 'جميع الطلبات مشفرة ومحمية' },
                { title: 'بدون إعلانات', desc: 'تجربة استماع نقية دون إزعاج' }
              ].map((item) => (
                <div key={item.title} className="p-4 bg-surface-overlay/60 border border-gray-800 rounded-xl">
                  <div className="w-7 h-7 bg-accent/15 rounded-full flex items-center justify-center mb-2.5">
                    <Check size={14} className="text-accent" strokeWidth={2.5} />
                  </div>
                  <p className="font-semibold text-sm text-content">{t(item.title)}</p>
                  <p className="text-xs text-content-secondary mt-1">{t(item.desc)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* معلومات التطبيق */}
          <section className="bg-surface-raised border border-gray-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-surface-overlay/60 border border-gray-800 p-3.5 rounded-xl text-center">
                <p className="text-content-secondary text-xs mb-1">{t('الإصدار')}</p>
                <p className="text-content font-bold">2.0.0</p>
              </div>
              <div className="bg-surface-overlay/60 border border-gray-800 p-3.5 rounded-xl text-center">
                <p className="text-content-secondary text-xs mb-1">{t('تاريخ الإصدار')}</p>
                <p className="text-content font-bold text-sm">{t('أكتوبر 2025')}</p>
              </div>
              <div className="bg-surface-overlay/60 border border-gray-800 p-3.5 rounded-xl text-center">
                <p className="text-content-secondary text-xs mb-1">{t('عدد القراء')}</p>
                <p className="text-content font-bold">{reciters.length} {t('قراء')}</p>
              </div>
              <div className="bg-surface-overlay/60 border border-gray-800 p-3.5 rounded-xl text-center">
                <p className="text-content-secondary text-xs mb-1">{t('عدد السور')}</p>
                <p className="text-content font-bold">{t('114 سورة')}</p>
              </div>
            </div>

            <div className="bg-surface-overlay/40 border border-gray-800 p-4 rounded-xl">
              <p className="font-semibold text-sm text-content mb-2.5">{t('التقنيات المستخدمة:')}</p>
              <div className="flex flex-wrap gap-2">
                {['React 18', 'Vite', 'Tailwind CSS', 'Zustand', 'Howler.js', 'IndexedDB', 'PWA'].map((tech) => (
                  <span key={tech} className="bg-accent/15 text-accent border border-accent/20 px-3 py-1 rounded-full text-xs font-semibold">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-surface-overlay/40 border border-gray-800 p-4 rounded-xl">
              <p className="font-semibold text-sm text-content mb-2">{t('الشكر والتقدير:')}</p>
              <ul className="text-xs sm:text-sm text-content-secondary space-y-1">
                <li>{t('• mp3quran.net - التلاوات الصوتية وتوقيتات الآيات والمصحف')}</li>
                <li>{t('• api.alquran.cloud - نص القرآن الكريم والتفسير الميسر')}</li>
              </ul>
            </div>

            <div className="pt-4 border-t border-gray-800 text-center">
              <p className="text-sm text-content-secondary mb-1.5 flex items-center justify-center gap-1.5">
                <span>{t('صُنع بـ')}</span>
                <Heart size={14} fill="currentColor" className="text-accent" aria-hidden="true" />
                <span>{t('للمسلمين في كل مكان')}</span>
              </p>
              <p className="text-xs text-content-muted">
                {t('جميع الحقوق محفوظة © 2025 مشغل القرآن الكريم')}
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
});

export default Settings;
