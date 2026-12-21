import { useMemo, memo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Pause, Search, BookOpen, Sun, Moon, Sparkles, ChevronLeft } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useRecitersStore } from '../store/recitersStore';
import { getQuickAccessReciters, getReciter } from '../services/reciterRegistry';
import WaveAnimation from '../components/UI/WaveAnimation';
import BrandLogo from '../components/UI/BrandLogo';
import surahsData from '../data/surahs.json';
import { useTranslation } from '../i18n';

const SurahCard = memo(function SurahCard({ surah, isCurrentSurah, isPlaying, onPlay }) {
  const { t, tVerses } = useTranslation();
  const isMeccan = surah.revelationType === 'Meccan';

  const handleClick = useCallback(() => {
    onPlay(surah);
  }, [onPlay, surah]);

  return (
    <button
      type="button"
      className={`group relative overflow-hidden rounded-2xl border p-4 w-full text-right transition-all duration-200 ${
        isCurrentSurah
          ? 'bg-accent/10 border-accent/60'
          : 'bg-surface-raised border-gray-800 hover:border-accent/45 hover:bg-surface-overlay/60'
      }`}
      onClick={handleClick}
      aria-label={`${t('تشغيل السورة')} ${surah.name} - ${surah.nameEn} - ${tVerses(surah.verses)} - ${t(isMeccan ? 'مكية' : 'مدنية')}`}
    >
      <div className="flex items-center gap-3.5 relative z-10">
        {/* رقم السورة ونوع الوحي */}
        <div
          className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center flex-shrink-0 transition-colors duration-200 ${
            isCurrentSurah
              ? 'bg-accent/20 border-accent/40'
              : 'bg-surface-overlay border-accent/20 group-hover:border-accent/40'
          }`}
        >
          <span className="text-base font-bold text-accent leading-none">{surah.number}</span>
          <span
            className={`w-1.5 h-1.5 rounded-full mt-2 ${
              isMeccan ? 'bg-meccan' : 'bg-medinan'
            }`}
            aria-hidden="true"
          />
        </div>

        {/* معلومات السورة */}
        <div className="flex-1 min-w-0 text-right">
          <h3 className="font-arabic text-xl font-bold text-content group-hover:text-accent transition-colors leading-relaxed pt-0.5 truncate">
            سورة {surah.name}
          </h3>
          <div className="flex items-center gap-2 mt-1 text-xs text-content-secondary">
            <span>{tVerses(surah.verses)}</span>
            <span aria-hidden="true" className="text-content-muted">•</span>
            <span className={isMeccan ? 'text-meccan' : 'text-medinan'}>
              {t(isMeccan ? 'مكية' : 'مدنية')}
            </span>
          </div>
        </div>

        {/* زر التشغيل / الموجة الصوتية */}
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
            isCurrentSurah && isPlaying
              ? 'bg-accent text-on-accent'
              : 'bg-accent/15 text-accent group-hover:bg-accent group-hover:text-on-accent'
          }`}
          aria-hidden="true"
        >
          {isCurrentSurah && isPlaying ? (
            <WaveAnimation size="sm" color="current" />
          ) : (
            <Play size={16} fill="currentColor" className="ms-0.5" />
          )}
        </div>
      </div>

      {/* شريط التفعيل السفلي */}
      {isCurrentSurah && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" aria-hidden="true" />
      )}
    </button>
  );
});

const DAILY_COLLECTIONS = [
  {
    surah: surahsData[0], // الفاتحة
    title: 'فاتحة الكتاب',
    subtitle: 'أم الكتاب والسبع المثاني',
    Icon: BookOpen,
    tone: 'gold'
  },
  {
    surah: surahsData[17], // الكهف
    title: 'نور الجمعة',
    subtitle: 'سنّة يوم الجمعة • 110 آية',
    Icon: Sun,
    tone: 'gold'
  },
  {
    surah: surahsData[66], // الملك
    title: 'ورد قبل النوم',
    subtitle: 'المنجية • 30 آية',
    Icon: Moon,
    tone: 'emerald'
  },
  {
    surah: surahsData[1], // البقرة
    title: 'الزهراء',
    subtitle: 'أخذها بركة • 286 آية',
    Icon: Sparkles,
    tone: 'emerald'
  }
];

function getGreetingAndWird() {
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay();

  let greeting = 'السلام عليكم';
  if (hour >= 5 && hour < 12) {
    greeting = 'صباح الخير';
  } else if (hour >= 17 && hour <= 23) {
    greeting = 'مساء الخير';
  }

  let featured;
  if (day === 5) {
    featured = {
      surah: surahsData[17], // الكهف
      badge: 'ورد يوم الجمعة',
      desc: 'نور ما بين الجمعتين • ١١٠ آية'
    };
  } else if (hour >= 20 || hour < 4) {
    featured = {
      surah: surahsData[66], // الملك
      badge: 'ورد قبل النوم',
      desc: 'المانعة المنجية • ٣٠ آية'
    };
  } else if (hour >= 4 && hour < 12) {
    featured = {
      surah: surahsData[35], // يس
      badge: 'ورد الصباح',
      desc: 'قلب القرآن • ابدأ يومك بالذكر'
    };
  } else {
    featured = {
      surah: surahsData[54], // الرحمن
      badge: 'ورد مقترح لك',
      desc: 'فبأي آلاء ربكما تكذبان • تلاوة هادئة'
    };
  }

  return { greeting, featured };
}

export default function Home() {
  const { t, tVerses, language } = useTranslation();
  const navigate = useNavigate();

  // اشتراكات انتقائية فقط — ممنوع الاشتراك في currentTime لتجنب 10fps re-renders
  const currentSurah = usePlayerStore((state) => state.currentSurah);
  const currentReciter = usePlayerStore((state) => state.currentReciter);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const recentlyPlayed = usePlayerStore((state) => state.recentlyPlayed);
  const playSurah = usePlayerStore((state) => state.playSurah);
  const togglePlay = usePlayerStore((state) => state.togglePlay);
  const setCurrentReciter = usePlayerStore((state) => state.setCurrentReciter);

  const pinnedIds = useRecitersStore((state) => state.pinnedIds);
  const currentSurahNumber = currentSurah?.number;
  const activeReciter = useMemo(() => getReciter(currentReciter), [currentReciter]);
  const reciters = useMemo(
    () => getQuickAccessReciters(pinnedIds, currentReciter),
    [pinnedIds, currentReciter]
  );
  const { greeting, featured } = useMemo(() => getGreetingAndWird(), []);

  const stableRecentlyPlayed = useMemo(() => {
    return recentlyPlayed.slice(0, 6);
  }, [recentlyPlayed]);

  const popularSurahs = useMemo(
    () => [
      surahsData[0],  // الفاتحة
      surahsData[35], // يس
      surahsData[17], // الكهف
      surahsData[54], // الرحمن
      surahsData[66], // الملك (67)
      surahsData[77]  // النبأ
    ],
    []
  );

  const activeReciterLabel = language === 'en' ? activeReciter.nameEn : activeReciter.name;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 space-y-10 animate-fadeIn">
      {/* الترحيب والبحث السريع + البطاقة الرئيسية (Hero) */}
      <section aria-label={t('الرئيسية')} className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-content">
              {t(greeting)}
            </h1>
            <p className="text-sm sm:text-base text-content-secondary mt-1">
              {t('تلاوة وتدبر في كتاب الله')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/search')}
            className="self-start sm:self-auto bg-surface-raised border border-gray-800 hover:border-accent/40 text-content-secondary hover:text-content rounded-full px-4 py-2.5 text-sm flex items-center gap-2.5 transition-colors w-full sm:w-auto sm:min-w-[240px]"
          >
            <Search size={16} className="text-accent flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{t('ابحث عن سورة أو آية...')}</span>
          </button>
        </div>

        {/* Hero Card: واصل التلاوة أو الورد اليومي */}
        <div className="relative overflow-hidden rounded-2xl border border-accent/25 bg-gradient-to-bl from-accent/15 via-surface-raised to-surface-raised p-6 md:p-8 shadow-sm">
          <BrandLogo
            size={220}
            className="pointer-events-none select-none absolute -bottom-12 -left-10 opacity-[0.06]"
          />

          <div className="relative z-10 max-w-2xl">
            {currentSurah ? (
              <>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-accent/15 text-accent border border-accent/30">
                  {isPlaying && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse"
                      aria-hidden="true"
                    />
                  )}
                  {t('واصل التلاوة')}
                </span>

                <h2 className="font-arabic text-3xl md:text-4xl font-bold text-content mt-3 leading-snug">
                  سورة {currentSurah.name}
                </h2>

                <p className="text-sm md:text-base text-content-secondary mt-2">
                  <bdi>{currentSurah.nameEn}</bdi>
                  <span className="mx-2 text-content-muted">•</span>
                  <bdi>{tVerses(currentSurah.verses)}</bdi>
                  <span className="mx-2 text-content-muted">•</span>
                  {t(currentSurah.revelationType === 'Meccan' ? 'مكية' : 'مدنية')}
                  <span className="mx-2 text-content-muted">•</span>
                  <span className="text-content">{activeReciterLabel}</span>
                </p>

                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="bg-accent text-on-accent hover:bg-accent-hover font-semibold px-6 py-3 rounded-full flex items-center gap-2 shadow-glow transition-all"
                  >
                    {isPlaying ? (
                      <>
                        <Pause size={18} fill="currentColor" aria-hidden="true" />
                        <span>{t('إيقاف مؤقت')}</span>
                      </>
                    ) : (
                      <>
                        <Play size={18} fill="currentColor" aria-hidden="true" />
                        <span>{t('متابعة الاستماع')}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/library')}
                    className="bg-surface-overlay/80 border border-gray-700 hover:border-accent/40 text-content px-5 py-3 rounded-full flex items-center gap-2 text-sm font-medium transition-colors"
                  >
                    <BookOpen size={17} aria-hidden="true" />
                    <span>{t('تصفح المكتبة')}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-accent/15 text-accent border border-accent/30">
                  <Sparkles size={13} aria-hidden="true" />
                  {t(featured.badge)}
                </span>

                <h2 className="font-arabic text-3xl md:text-4xl font-bold text-content mt-3 leading-snug">
                  سورة {featured.surah.name}
                </h2>

                <p className="text-sm md:text-base text-content-secondary mt-2">
                  {t(featured.desc)}
                  <span className="mx-2 text-content-muted">•</span>
                  <span className="text-content">{activeReciterLabel}</span>
                </p>

                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => playSurah(featured.surah)}
                    className="bg-accent text-on-accent hover:bg-accent-hover font-semibold px-6 py-3 rounded-full flex items-center gap-2 shadow-glow transition-all"
                  >
                    <Play size={18} fill="currentColor" aria-hidden="true" />
                    <span>{t('ابدأ الاستماع الآن')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate('/library')}
                    className="bg-surface-overlay/80 border border-gray-700 hover:border-accent/40 text-content px-5 py-3 rounded-full flex items-center gap-2 text-sm font-medium transition-colors"
                  >
                    <BookOpen size={17} aria-hidden="true" />
                    <span>{t('تصفح كل السور')}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* المستمع إليها مؤخراً */}
      {stableRecentlyPlayed.length > 0 && (
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-content mb-4">
            {t('المستمع إليها مؤخراً')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {stableRecentlyPlayed.map((surah) => (
              <SurahCard
                key={surah.number}
                surah={surah}
                isCurrentSurah={currentSurahNumber === surah.number}
                isPlaying={isPlaying}
                onPlay={playSurah}
              />
            ))}
          </div>
        </section>
      )}

      {/* أوراد ومختارات يومية */}
      <section>
        <h2 className="text-xl md:text-2xl font-bold text-content mb-4">
          {t('أوراد ومختارات يومية')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {DAILY_COLLECTIONS.map(({ surah, title, subtitle, Icon, tone }) => {
            const isGold = tone === 'gold';
            const isCurrent = currentSurahNumber === surah.number;
            return (
              <button
                key={surah.number}
                type="button"
                onClick={() => playSurah(surah)}
                aria-label={`${t(title)} - سورة ${surah.name}`}
                className={`group relative overflow-hidden rounded-2xl bg-surface-raised border p-5 text-right transition-all duration-300 hover:-translate-y-0.5 flex flex-col justify-between min-h-[148px] ${
                  isCurrent
                    ? 'border-accent/60 bg-accent/10'
                    : 'border-gray-800 hover:border-accent/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3 w-full">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 ${
                      isGold
                        ? 'bg-accent/15 text-accent border-accent/25'
                        : 'bg-medinan/15 text-medinan border-medinan/25'
                    }`}
                    aria-hidden="true"
                  >
                    <Icon size={20} />
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-surface-overlay text-content-secondary border border-gray-800 truncate">
                    سورة {surah.name}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3 w-full mt-5">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold text-content group-hover:text-accent transition-colors truncate">
                      {t(title)}
                    </h3>
                    <p className="text-xs text-content-secondary mt-1 truncate">
                      {t(subtitle)}
                    </p>
                  </div>

                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                      isCurrent && isPlaying
                        ? 'bg-accent text-on-accent'
                        : 'bg-surface-overlay text-accent group-hover:bg-accent group-hover:text-on-accent'
                    }`}
                    aria-hidden="true"
                  >
                    {isCurrent && isPlaying ? (
                      <WaveAnimation size="sm" color="current" />
                    ) : (
                      <Play size={15} fill="currentColor" className="ms-0.5" />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* القراء */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-xl md:text-2xl font-bold text-content">{t('القراء')}</h2>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-surface-raised border border-gray-800 text-content-secondary">
              <span>{t('القارئ الحالي')}:</span>
              <span className="text-accent font-semibold">{activeReciterLabel}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/reciters')}
            className="text-sm text-accent hover:text-accent-hover flex items-center gap-1 font-medium transition-colors flex-shrink-0"
          >
            <span>{t('مكتبة كل القراء (240+)')}</span>
            <ChevronLeft
              size={16}
              className={language === 'en' ? 'rotate-180' : ''}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2.5 -mx-1 px-1 subtle-scrollbar">
          {reciters.map((reciter) => {
            const isSelected = reciter.id === currentReciter;
            const displayName = language === 'en' ? reciter.nameEn : reciter.name;
            const subLabel = isSelected
              ? t('القارئ الحالي')
              : language === 'en'
                ? reciter.name
                : reciter.nameEn;
            const monogram = reciter.name.trim().charAt(0);

            return (
              <button
                key={reciter.id}
                type="button"
                onClick={() => setCurrentReciter(reciter.id, reciter)}
                aria-pressed={isSelected}
                className={`flex-shrink-0 w-44 sm:w-48 rounded-2xl p-4 text-center border transition-all duration-200 flex flex-col items-center ${
                  isSelected
                    ? 'bg-accent/15 border-accent/50 shadow-sm'
                    : 'bg-surface-raised border-gray-800 hover:border-accent/35 hover:bg-surface-overlay/60'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-arabic text-xl font-bold mb-2.5 transition-colors flex-shrink-0 ${
                    isSelected
                      ? 'bg-accent text-on-accent'
                      : 'bg-surface-overlay text-accent border border-accent/20'
                  }`}
                  aria-hidden="true"
                >
                  {monogram}
                </div>
                <p className="text-sm font-semibold text-content leading-relaxed pt-0.5 line-clamp-2 min-h-[2.6rem] flex items-center justify-center">
                  {displayName}
                </p>
                <p
                  dir={!isSelected ? (language === 'en' ? 'rtl' : 'ltr') : undefined}
                  className={`text-[11px] leading-snug mt-1 break-words ${
                    isSelected ? 'text-accent font-medium' : 'text-content-muted'
                  }`}
                >
                  {subLabel}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* سور مختارة */}
      <section>
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-xl md:text-2xl font-bold text-content">
            {t('سور مختارة')}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/library')}
            className="text-sm text-accent hover:text-accent-hover flex items-center gap-1 font-medium transition-colors flex-shrink-0"
          >
            <span>{t('عرض الكل (114)')}</span>
            <ChevronLeft
              size={16}
              className={language === 'en' ? 'rotate-180' : ''}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {popularSurahs.map((surah) => (
            <SurahCard
              key={`popular-${surah.number}`}
              surah={surah}
              isCurrentSurah={currentSurahNumber === surah.number}
              isPlaying={isPlaying}
              onPlay={playSurah}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
