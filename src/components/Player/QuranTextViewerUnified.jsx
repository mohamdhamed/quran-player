import { useState, useEffect, useRef, useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { X, Loader, BookOpen, AlignRight, Maximize2, Minimize2, BookMarked, Bookmark, Repeat } from 'lucide-react';
import { usePlayerStore } from '../../store/playerStore';
import audioPlayer from '../../services/audioPlayer';
import { useModal } from '../../hooks/useModal';
import MushafPage from './MushafPage';
import quranService from '../../services/QuranService';
import { useTranslation } from '../../i18n';

/**
 * غلاف بسيط: بيمنع المحتوى من الاشتراك في الـ store وهو مقفول.
 * قبل كده كان المكوّن بيشترك في currentTime طول الوقت، فكان بيعمل
 * re-render 10 مرات في الثانية حتى لو العارض مش ظاهر أصلاً.
 */
export default function QuranTextViewer({ isOpen, onClose }) {
  if (!isOpen) return null;

  return <QuranTextViewerContent onClose={onClose} />;
}

function QuranTextViewerContent({ onClose }) {
  const { t, tVerses } = useTranslation();
  // مهم: مش بنشترك في currentTime هنا عشان سورة طويلة (زي البقرة 286 آية)
  // ماتعملش re-render 10 مرات/ثانية. الاشتراك في useEffect تحت بيحدّث
  // فقط لما رقم الآية نفسه يتغير.
  const { currentSurah, currentReciter, bookmarks, toggleBookmark } = usePlayerStore(
    useShallow((state) => ({
      currentSurah: state.currentSurah,
      currentReciter: state.currentReciter,
      bookmarks: state.bookmarks,
      toggleBookmark: state.toggleBookmark
    }))
  );
  const [ayahs, setAyahs] = useState([]);
  const [tafsirAyahs, setTafsirAyahs] = useState([]);
  const [isTafsirLoading, setIsTafsirLoading] = useState(false);
  const [currentAyah, setCurrentAyah] = useState(0);
  const [timings, setTimings] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [reciterInfo, setReciterInfo] = useState(null);
  const [mode, setMode] = useState('text'); // 'text' | 'mushaf' | 'tafsir'
  const [isFullscreen, setIsFullscreen] = useState(false);

  // تكرار نطاق آيات للحفظ (A-B Loop)
  const [showLoopBar, setShowLoopBar] = useState(false);
  const [loopActive, setLoopActive] = useState(false);
  const [loopStart, setLoopStart] = useState(1);
  const [loopEnd, setLoopEnd] = useState(1);
  const [loopRepeats, setLoopRepeats] = useState(0); // 0 = لا نهائي
  const loopStateRef = useRef({ active: false, start: 1, end: 1, remaining: 0 });

  const scrollContainerRef = useRef(null);
  const ayahRefs = useRef({});
  const currentAyahRef = useRef(0);
  // Escape بيخرج من ملء الشاشة الأول لو كان مفتوح، وبعدين يقفل العارض
  const handleEscape = useCallback(() => {
    if (isFullscreen) {
      setIsFullscreen(false);
    } else {
      onClose();
    }
  }, [isFullscreen, onClose]);

  // بيدّي الفوكس للمودال، بيلفّه جواه، وبيقفل بـ Escape
  const textViewerRef = useModal(true, handleEscape);

  // الضغط على آية في المصحف أو القائمة بينقل التلاوة لبدايتها
  const setCurrentTime = usePlayerStore((state) => state.setCurrentTime);

  const handleSeekToAyah = useCallback(
    (startTime) => {
      audioPlayer.seek(startTime);
      setCurrentTime(startTime);
    },
    [setCurrentTime]
  );

  const scrollToAyah = useCallback((ayahNumber) => {
    const ayahElement = ayahRefs.current[ayahNumber];
    if (ayahElement && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const elementTop = ayahElement.offsetTop;
      const elementHeight = ayahElement.offsetHeight;
      const containerHeight = container.offsetHeight;
      
      container.scrollTo({
        top: elementTop - containerHeight / 2 + elementHeight / 2,
        behavior: 'smooth'
      });
    }
  }, []);

  // تحميل السورة والتوقيتات مع حارس ضد الـ race conditions
  useEffect(() => {
    if (!currentSurah) return;

    let cancelled = false;
    setIsLoading(true);
    setCurrentAyah(0);
    setTafsirAyahs([]);
    setLoopActive(false);
    setLoopStart(1);
    setLoopEnd(Math.min(3, currentSurah.verses || 1));
    loopStateRef.current = { active: false, start: 1, end: Math.min(3, currentSurah.verses || 1), remaining: 0 };
    currentAyahRef.current = 0;

    const loadSurahData = async () => {
      try {
        // 1️⃣ معلومات القارئ
        setReciterInfo(quranService.getReciterById(currentReciter));

        // 2️⃣ النص القرآني + 3️⃣ توقيتات الآيات بالتوازي
        const [textData, preciseTimings] = await Promise.all([
          quranService.getSurahText(currentSurah.number),
          quranService.getTimings(currentSurah.number, currentReciter)
        ]);

        if (cancelled) return;

        if (textData && textData.ayahs) {
          setAyahs(textData.ayahs);
        }
        setTimings(preciseTimings || []);
      } catch (error) {
        if (!cancelled) {
          console.error('Error loading surah data:', error);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadSurahData();

    return () => {
      cancelled = true;
    };
  }, [currentSurah, currentReciter]);

  // تحميل التفسير الميسر عند الطلب فقط (لما المستخدم يفتح تبويب التفسير)
  useEffect(() => {
    if (mode !== 'tafsir' || !currentSurah || tafsirAyahs.length > 0) return;

    let cancelled = false;
    setIsTafsirLoading(true);

    quranService.getSurahTafsir(currentSurah.number).then((data) => {
      if (!cancelled) {
        setTafsirAyahs(Array.isArray(data) ? data : []);
        setIsTafsirLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [mode, currentSurah, tafsirAyahs.length]);

  // مزامنة إعدادات الـ Loop مع الـ ref عشان ما نعيدش الاشتراك مع كل تعديل
  const handleToggleLoop = () => {
    if (loopActive) {
      setLoopActive(false);
      loopStateRef.current.active = false;
      return;
    }

    const from = Math.max(1, Math.min(loopStart, loopEnd));
    const to = Math.max(from, loopEnd);
    const startTiming = timings.find((item) => item.ayah === from);

    loopStateRef.current = {
      active: true,
      start: from,
      end: to,
      remaining: loopRepeats // 0 = لا نهائي
    };
    setLoopStart(from);
    setLoopEnd(to);
    setLoopActive(true);

    if (startTiming) {
      handleSeekToAyah(startTiming.startTime);
    }
  };

  // تحديث الآية الحالية + تنفيذ تكرار نطاق الآيات (بدون re-render مع كل 100ms)
  useEffect(() => {
    if (timings.length === 0) return;

    const syncAyah = (time) => {
      if (time < 0) return;

      // فحص نطاق التكرار للحفظ (A-B Loop)
      const loop = loopStateRef.current;
      if (loop.active) {
        const endTiming = timings.find((item) => item.ayah === loop.end);
        const startTiming = timings.find((item) => item.ayah === loop.start);
        if (endTiming && startTiming && time >= endTiming.endTime) {
          if (loop.remaining === 0) {
            // تكرار لا نهائي
            audioPlayer.seek(startTiming.startTime);
            setCurrentTime(startTiming.startTime);
            return;
          }
          if (loop.remaining > 1) {
            loop.remaining -= 1;
            audioPlayer.seek(startTiming.startTime);
            setCurrentTime(startTiming.startTime);
            return;
          }
          // انتهى عدد التكرارات المطلوبة
          loop.active = false;
          setLoopActive(false);
        }
      }

      const ayahNumber = quranService.findCurrentAyah(time, timings);
      if (ayahNumber !== currentAyahRef.current) {
        currentAyahRef.current = ayahNumber;
        setCurrentAyah(ayahNumber);
        scrollToAyah(ayahNumber);
      }
    };

    syncAyah(usePlayerStore.getState().currentTime);

    return usePlayerStore.subscribe((state, prevState) => {
      if (state.currentTime !== prevState.currentTime) {
        syncAyah(state.currentTime);
      }
    });
  }, [timings, scrollToAyah, setCurrentTime]);

  // قفل المربع لما تضغط برة
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isFullscreen) return; // في ملء الشاشة مفيش "برّه" أصلاً

      if (textViewerRef.current && !textViewerRef.current.contains(event.target)) {
        // تأكد إنه مش ضاغط على زرار الكتاب
        const bookButton = event.target.closest('[data-text-viewer-button]');
        if (!bookButton) {
          onClose();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, isFullscreen, textViewerRef]);

  // توقيت الآية اللي بتتقري دلوقتي - منه بنجيب الـ polygon
  const activeTiming = timings.find((t) => t.ayah === currentAyah);

  // الصفحة المعروضة: صفحة الآية الحالية، وقبل ما التلاوة تبدأ (الاستعاذة)
  // بنعرض صفحة أول آية عشان المصحف ما يفضلش فاضي
  const mushafTiming = activeTiming?.page ? activeTiming : timings.find((t) => t.page);

  const maxAyahs = currentSurah?.verses || ayahs.length || 1;

  return (
    <>
      {/* Overlay خفيف */}
      <div 
        className="fixed inset-0 bg-black/20 z-40 animate-fadeIn pointer-events-none"
        style={{ animation: 'fadeIn 0.2s ease-out' }}
      />
      
      {/* Popup متجاوب: فوق الـ Mini Player على الموبايل وعلى اليسار في الديسكتوب */}
      <div 
        ref={textViewerRef}
        role="dialog"
        aria-modal="true"
        aria-label={`نص سورة ${currentSurah?.name || ''}`}
        tabIndex={-1}
        className={
          isFullscreen
            ? 'fixed inset-0 bg-surface-raised z-50 flex flex-col pointer-events-auto'
            : `fixed inset-x-2 top-16 md:top-auto md:inset-x-auto md:left-6 ${mode === 'mushaf' ? 'md:w-[560px]' : 'md:w-[500px]'} md:max-h-[78vh] bg-surface-raised rounded-2xl shadow-2xl border border-gray-700/70 z-50 flex flex-col animate-slideUp pointer-events-auto overflow-hidden`
        }
        style={
          isFullscreen
            ? undefined
            : {
                bottom: 'calc(var(--bottom-nav-height) + var(--player-bar-height) + 0.5rem)',
                animation: 'slideUpScale 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                boxShadow: '0 -10px 40px rgba(0,0,0,0.45), 0 0 60px rgba(200, 162, 83, 0.1)'
              }
        }
      >
        {/* Header مدمج */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700/50 gap-2">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center flex-shrink-0">
              <BookOpen className="text-accent" size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-content truncate">
                سورة {currentSurah?.name}
              </h2>
              <p className="text-xs text-content-secondary truncate">
                {tVerses(currentSurah?.verses || 0)}
                {reciterInfo && ` • ${reciterInfo.name || reciterInfo.nameEn}`}
              </p>
            </div>
          </div>

          {/* التبديل بين قائمة الآيات وصفحة المصحف والتفسير */}
          <div className="flex items-center gap-1 bg-surface-overlay rounded-lg p-1 flex-shrink-0" role="group" aria-label={t('طريقة العرض')}>
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`p-1.5 rounded-md transition-colors ${mode === 'text' ? 'bg-accent text-on-accent' : 'text-content-secondary hover:text-content'}`}
              aria-pressed={mode === 'text'}
              aria-label={t('عرض النص كقائمة آيات')}
              title={t('قائمة الآيات')}
            >
              <AlignRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => setMode('mushaf')}
              className={`p-1.5 rounded-md transition-colors ${mode === 'mushaf' ? 'bg-accent text-on-accent' : 'text-content-secondary hover:text-content'}`}
              aria-pressed={mode === 'mushaf'}
              aria-label={t('عرض صفحة المصحف')}
              title={t('صفحة المصحف')}
            >
              <BookOpen size={16} />
            </button>
            <button
              type="button"
              onClick={() => setMode('tafsir')}
              className={`p-1.5 rounded-md transition-colors ${mode === 'tafsir' ? 'bg-accent text-on-accent' : 'text-content-secondary hover:text-content'}`}
              aria-pressed={mode === 'tafsir'}
              aria-label={t('التفسير الميسر')}
              title={t('التفسير الميسر')}
            >
              <BookMarked size={16} />
            </button>
          </div>

          {/* زر شريط تكرار الآيات للحفظ */}
          {timings.length > 0 && (
            <button
              type="button"
              onClick={() => setShowLoopBar((v) => !v)}
              className={`p-1.5 rounded-lg transition-all flex-shrink-0 ${
                loopActive
                  ? 'bg-accent text-on-accent'
                  : showLoopBar
                    ? 'bg-surface-overlay text-accent'
                    : 'hover:bg-surface-overlay text-content-secondary hover:text-content'
              }`}
              aria-pressed={showLoopBar || loopActive}
              aria-label={t('تكرار الآيات للحفظ')}
              title={t('تكرار الآيات للحفظ')}
            >
              <Repeat size={16} />
            </button>
          )}

          {mode === 'mushaf' && (
            <button
              type="button"
              onClick={() => setIsFullscreen((v) => !v)}
              className="p-1.5 hover:bg-surface-overlay rounded-lg transition-all flex-shrink-0 text-content-secondary hover:text-content"
              aria-pressed={isFullscreen}
              aria-label={isFullscreen ? 'الخروج من وضع القراءة' : 'وضع القراءة بملء الشاشة'}
              title={isFullscreen ? 'خروج' : 'ملء الشاشة'}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-surface-overlay rounded-lg transition-all flex-shrink-0"
            aria-label={t('إغلاق عارض النص')}
          >
            <X size={20} className="text-content-secondary hover:text-content transition-colors" />
          </button>
        </div>

        {/* شريط تكرار الآيات للحفظ (A-B Loop) */}
        {showLoopBar && timings.length > 0 && (
          <div className="px-4 py-3 bg-surface-overlay/70 border-b border-gray-700/50 flex flex-wrap items-center gap-2 text-xs" dir="rtl">
            <span className="font-bold text-accent">{t('تكرار للحفظ:')}</span>
            <label className="flex items-center gap-1 text-content-secondary">
              <span>{t('من')}</span>
              <input
                type="number"
                min={1}
                max={maxAyahs}
                value={loopStart}
                onChange={(e) => setLoopStart(Math.max(1, Math.min(maxAyahs, Number(e.target.value) || 1)))}
                className="w-14 px-2 py-1 rounded bg-surface-raised border border-gray-700 text-content text-center"
                disabled={loopActive}
              />
            </label>
            <label className="flex items-center gap-1 text-content-secondary">
              <span>{t('إلى')}</span>
              <input
                type="number"
                min={1}
                max={maxAyahs}
                value={loopEnd}
                onChange={(e) => setLoopEnd(Math.max(1, Math.min(maxAyahs, Number(e.target.value) || 1)))}
                className="w-14 px-2 py-1 rounded bg-surface-raised border border-gray-700 text-content text-center"
                disabled={loopActive}
              />
            </label>
            <select
              value={loopRepeats}
              onChange={(e) => setLoopRepeats(Number(e.target.value))}
              disabled={loopActive}
              aria-label={t('عدد التكرار')}
              className="px-2 py-1 rounded bg-surface-raised border border-gray-700 text-content"
            >
              <option value={0}>{t('بلا توقف')} (∞)</option>
              <option value={3}>3×</option>
              <option value={5}>5×</option>
              <option value={10}>10×</option>
            </select>
            <button
              type="button"
              onClick={handleToggleLoop}
              className={`px-3 py-1 rounded-lg font-bold transition-colors ms-auto ${
                loopActive
                  ? 'bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30'
                  : 'bg-accent text-on-accent hover:bg-accent-hover'
              }`}
            >
              {loopActive ? t('إيقاف التكرار') : t('بدء التكرار')}
            </button>
          </div>
        )}

        {/* Content */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto p-4"
          dir="rtl"
        >
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader className="animate-spin text-accent mb-4" size={44} />
              <p className="text-content text-lg mb-2">{t('جاري تحميل التوقيتات الدقيقة...')}</p>
              <p className="text-content-secondary text-sm">{t('تزامن آية بآية • mp3quran.net')}</p>
            </div>
          ) : mode === 'mushaf' ? (
            mushafTiming ? (
              <div className={isFullscreen ? 'mx-auto max-w-[min(90vw,700px)]' : ''}>
                <MushafPage
                  pageUrl={mushafTiming.page}
                  timings={timings}
                  currentAyah={currentAyah}
                  onSeek={handleSeekToAyah}
                />
              </div>
            ) : (
              <div className="text-center py-20">
                <p className="text-content-secondary">{t('صفحة المصحف غير متاحة لهذا القارئ')}</p>
              </div>
            )
          ) : mode === 'tafsir' && isTafsirLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader className="animate-spin text-accent mb-4" size={40} />
              <p className="text-content-secondary">{t('جاري تحميل التفسير الميسر...')}</p>
            </div>
          ) : ayahs.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-content-secondary">{t('لا توجد بيانات متاحة')}</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* البسملة منفصلة عن الآية الأولى في السور غير الفاتحة والتوبة */}
              {currentSurah && currentSurah.number !== 1 && currentSurah.number !== 9 && (
                <p className="text-center font-arabic text-2xl text-accent py-2">
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
              )}

              {ayahs.map((ayah, idx) => {
                const timing = timings.find((item) => item.ayah === ayah.numberInSurah);
                const isActive = currentAyah === ayah.numberInSurah;
                const bookmarkId = `${currentSurah?.number}:${ayah.numberInSurah}`;
                const bookmarked = bookmarks.some((b) => b.id === bookmarkId);

                // فصل البسملة من نص الآية الأولى إن كانت ملصقة به
                let displayText = ayah.text;
                if (
                  ayah.numberInSurah === 1 &&
                  currentSurah?.number !== 1 &&
                  currentSurah?.number !== 9
                ) {
                  displayText = displayText
                    .replace(/^بِسْمِ\s+[\u0671ا]للَّهِ\s+[\u0671ا]لرَّحْمَٰنِ\s+[\u0671ا]لرَّحِيمِ\s*/, '')
                    .replace(/^بِسْمِ\s+اللَّهِ\s+الرَّحْمَٰنِ\s+الرَّحِيمِ\s*/, '')
                    .trim();
                }

                const tafsirEntry =
                  mode === 'tafsir'
                    ? tafsirAyahs.find((item) => item.numberInSurah === ayah.numberInSurah)
                    : null;
                const prevTafsirEntry =
                  mode === 'tafsir' && idx > 0
                    ? tafsirAyahs.find((item) => item.numberInSurah === ayahs[idx - 1].numberInSurah)
                    : null;
                const isSameTafsirAsPrev =
                  Boolean(tafsirEntry?.text) &&
                  Boolean(prevTafsirEntry?.text) &&
                  tafsirEntry.text.trim() === prevTafsirEntry.text.trim();

                return (
                  <div
                    key={ayah.number}
                    ref={(el) => (ayahRefs.current[ayah.numberInSurah] = el)}
                    className={`p-4 rounded-xl transition-all duration-200 border ${
                      isActive
                        ? 'bg-accent/15 border-accent/60 shadow-sm'
                        : 'bg-surface-overlay/50 border-transparent hover:border-gray-700/70'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => timing && handleSeekToAyah(timing.startTime)}
                        disabled={!timing}
                        className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                          isActive
                            ? 'bg-accent text-on-accent shadow-sm'
                            : 'bg-surface-raised border border-gray-700/60 text-content-secondary hover:border-accent hover:text-accent'
                        }`}
                        title={timing ? t('الانتقال إلى هذه الآية') : undefined}
                      >
                        {ayah.numberInSurah}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-2xl leading-loose font-arabic ${
                            isActive
                              ? 'text-content font-semibold'
                              : 'text-content/90'
                          }`}
                        >
                          {displayText || ayah.text}
                        </p>
                        {mode === 'tafsir' && tafsirEntry && (
                          isSameTafsirAsPrev ? (
                            <p className="mt-2 text-xs text-content-secondary italic">
                              {t('تفسير مشترك مع الآية السابقة')}
                            </p>
                          ) : (
                            <p className="mt-3 p-3.5 rounded-xl bg-surface-raised border-r-2 border-accent text-sm leading-relaxed text-content">
                              {tafsirEntry.text}
                            </p>
                          )
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          toggleBookmark({
                            surahNumber: currentSurah.number,
                            surahName: currentSurah.name,
                            ayahNumber: ayah.numberInSurah,
                            ayahText: displayText || ayah.text
                          })
                        }
                        className={`p-2 rounded-lg transition-colors flex-shrink-0 ${
                          bookmarked
                            ? 'text-accent bg-accent/15'
                            : 'text-content-secondary hover:text-accent hover:bg-surface-raised'
                        }`}
                        aria-label={bookmarked ? t('إزالة العلامة المرجعية') : t('حفظ علامة مرجعية')}
                        title={bookmarked ? t('إزالة العلامة المرجعية') : t('حفظ علامة مرجعية')}
                      >
                        <Bookmark size={16} fill={bookmarked ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-700/60 flex-shrink-0 bg-surface-raised">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-accent font-semibold truncate">
              {reciterInfo ? `${reciterInfo.name} • ${reciterInfo.rewaya || 'حفص عن عاصم'}` : t('تزامن آية بآية • mp3quran.net')}
            </span>
            {timings.length > 0 && (
              <span className="text-content-secondary flex-shrink-0">
                {timings.length} {t('آية موقّتة')}
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
