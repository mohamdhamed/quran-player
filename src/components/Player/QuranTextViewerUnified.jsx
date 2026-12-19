import { useState, useEffect, useRef, useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { X, Loader, CheckCircle, Zap, BookOpen, AlignRight, Maximize2, Minimize2, BookMarked, Bookmark, Repeat } from 'lucide-react';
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
      
      {/* Popup على اليمين - متجاوب على الموبايل */}
      <div 
        ref={textViewerRef}
        role="dialog"
        aria-modal="true"
        aria-label={`نص سورة ${currentSurah?.name || ''}`}
        tabIndex={-1}
        className={
          isFullscreen
            ? 'fixed inset-0 bg-spotify-gray z-50 flex flex-col pointer-events-auto'
            : `fixed bottom-24 inset-x-3 md:inset-x-auto md:left-6 ${mode === 'mushaf' ? 'md:w-[560px]' : 'md:w-[500px]'} max-h-[80vh] bg-spotify-gray/98 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-700/50 z-50 flex flex-col animate-slideUp pointer-events-auto`
        }
        style={
          isFullscreen
            ? undefined
            : {
                animation: 'slideUpScale 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
                boxShadow: '0 -10px 40px rgba(0,0,0,0.5), 0 0 100px rgba(29, 185, 84, 0.1)'
              }
        }
      >
        {/* Header مدمج */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700/50 gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <Zap className="text-spotify-green" size={18} />
              <CheckCircle className="text-spotify-green" size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-white truncate">
                {currentSurah?.name}
              </h2>
              <p className="text-xs text-gray-400 truncate">
                {tVerses(currentSurah?.verses || 0)}
                {reciterInfo && ` • ${reciterInfo.name || reciterInfo.nameEn}`}
              </p>
            </div>
          </div>

          {/* التبديل بين قائمة الآيات وصفحة المصحف والتفسير */}
          <div className="flex items-center gap-1 bg-black/30 rounded-lg p-1 flex-shrink-0" role="group" aria-label={t('طريقة العرض')}>
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`p-1.5 rounded-md transition-colors ${mode === 'text' ? 'bg-spotify-green text-on-accent' : 'text-content-secondary hover:text-white'}`}
              aria-pressed={mode === 'text'}
              aria-label={t('عرض النص كقائمة آيات')}
              title={t('قائمة الآيات')}
            >
              <AlignRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => setMode('mushaf')}
              className={`p-1.5 rounded-md transition-colors ${mode === 'mushaf' ? 'bg-spotify-green text-on-accent' : 'text-content-secondary hover:text-white'}`}
              aria-pressed={mode === 'mushaf'}
              aria-label={t('عرض صفحة المصحف')}
              title={t('صفحة المصحف')}
            >
              <BookOpen size={16} />
            </button>
            <button
              type="button"
              onClick={() => setMode('tafsir')}
              className={`p-1.5 rounded-md transition-colors ${mode === 'tafsir' ? 'bg-spotify-green text-on-accent' : 'text-content-secondary hover:text-white'}`}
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
                  ? 'bg-spotify-green text-on-accent'
                  : showLoopBar
                    ? 'bg-gray-700 text-white'
                    : 'hover:bg-gray-700/60 text-content-secondary hover:text-white'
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
              className="p-1.5 hover:bg-gray-700/60 rounded-lg transition-all hover:scale-110 active:scale-95 flex-shrink-0 text-content-secondary hover:text-white"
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
            className="p-1.5 hover:bg-gray-700/60 rounded-lg transition-all hover:scale-110 active:scale-95 flex-shrink-0"
            aria-label={t('إغلاق عارض النص')}
          >
            <X size={20} className="text-gray-400 hover:text-white transition-colors" />
          </button>
        </div>

        {/* شريط تكرار الآيات للحفظ (A-B Loop) */}
        {showLoopBar && timings.length > 0 && (
          <div className="px-4 py-3 bg-black/30 border-b border-gray-700/50 flex flex-wrap items-center gap-2 text-xs" dir="rtl">
            <span className="font-bold text-spotify-green">{t('تكرار للحفظ:')}</span>
            <label className="flex items-center gap-1 text-gray-300">
              <span>{t('من')}</span>
              <input
                type="number"
                min={1}
                max={maxAyahs}
                value={loopStart}
                onChange={(e) => setLoopStart(Math.max(1, Math.min(maxAyahs, Number(e.target.value) || 1)))}
                className="w-14 px-2 py-1 rounded bg-spotify-lightGray border border-gray-700 text-white text-center"
                disabled={loopActive}
              />
            </label>
            <label className="flex items-center gap-1 text-gray-300">
              <span>{t('إلى')}</span>
              <input
                type="number"
                min={1}
                max={maxAyahs}
                value={loopEnd}
                onChange={(e) => setLoopEnd(Math.max(1, Math.min(maxAyahs, Number(e.target.value) || 1)))}
                className="w-14 px-2 py-1 rounded bg-spotify-lightGray border border-gray-700 text-white text-center"
                disabled={loopActive}
              />
            </label>
            <select
              value={loopRepeats}
              onChange={(e) => setLoopRepeats(Number(e.target.value))}
              disabled={loopActive}
              aria-label={t('عدد التكرار')}
              className="px-2 py-1 rounded bg-spotify-lightGray border border-gray-700 text-white"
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
                  : 'bg-spotify-green text-on-accent hover:bg-spotify-darkGreen'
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
              <Loader className="animate-spin text-spotify-green mb-4" size={48} />
              <p className="text-white text-lg mb-2">{t('جاري تحميل التوقيتات الدقيقة...')}</p>
              <p className="text-gray-400 text-sm">{t('من mp3quran.net ⚡')}</p>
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
              <Loader className="animate-spin text-spotify-green mb-4" size={40} />
              <p className="text-gray-300">{t('جاري تحميل التفسير الميسر...')}</p>
            </div>
          ) : ayahs.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-400">{t('لا توجد بيانات متاحة')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {ayahs.map((ayah) => {
                const timing = timings.find(item => item.ayah === ayah.numberInSurah);
                const isActive = currentAyah === ayah.numberInSurah;
                const bookmarkId = `${currentSurah?.number}:${ayah.numberInSurah}`;
                const bookmarked = bookmarks.some((b) => b.id === bookmarkId);
                const tafsirEntry =
                  mode === 'tafsir'
                    ? tafsirAyahs.find((item) => item.numberInSurah === ayah.numberInSurah)
                    : null;
                
                return (
                  <div
                    key={ayah.number}
                    ref={(el) => (ayahRefs.current[ayah.numberInSurah] = el)}
                    className={`p-4 rounded-lg transition-all duration-300 ${
                      isActive
                        ? 'bg-spotify-green bg-opacity-20 border-2 border-spotify-green shadow-lg'
                        : 'bg-gray-800 border-2 border-transparent hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => timing && handleSeekToAyah(timing.startTime)}
                        disabled={!timing}
                        className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                          isActive
                            ? 'bg-spotify-green text-on-accent shadow-lg scale-110'
                            : 'bg-gray-700 text-gray-300 hover:bg-spotify-green/30'
                        }`}
                        title={timing ? t('الانتقال إلى هذه الآية') : undefined}
                      >
                        {ayah.numberInSurah}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-2xl leading-loose font-arabic ${
                            isActive
                              ? 'text-white font-semibold'
                              : 'text-gray-300'
                          }`}
                        >
                          {ayah.text}
                        </p>
                        {mode === 'tafsir' && tafsirEntry && (
                          <p className="mt-3 p-3 rounded-lg bg-black/30 border-r-2 border-spotify-green text-sm leading-relaxed text-gray-200">
                            {tafsirEntry.text}
                          </p>
                        )}
                        {timing && (
                          <div className="mt-2 flex items-center gap-4 text-xs">
                            <div className="text-content-secondary">
                              ⏱️ {timing.startTime.toFixed(1)}s - {timing.endTime.toFixed(1)}s
                            </div>
                            <div className="text-spotify-green">
                              ⚡ {timing.duration.toFixed(1)}s
                            </div>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          toggleBookmark({
                            surahNumber: currentSurah.number,
                            surahName: currentSurah.name,
                            ayahNumber: ayah.numberInSurah,
                            ayahText: ayah.text
                          })
                        }
                        className={`p-2 rounded-lg transition-colors flex-shrink-0 ${
                          bookmarked
                            ? 'text-spotify-green bg-spotify-green/15'
                            : 'text-gray-400 hover:text-spotify-green hover:bg-gray-700/60'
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
        <div className="p-4 border-t border-gray-700">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Zap className="text-spotify-green" size={16} />
              <CheckCircle className="text-spotify-green" size={14} />
              <span className="text-spotify-green font-semibold">
                {t('تزامن آية بآية • mp3quran.net')}
              </span>
            </div>
            {timings.length > 0 && (
              <div className="text-gray-400">
                {timings.length} {t('آية موقّتة')} ⚡
              </div>
            )}
          </div>
          {reciterInfo && (
            <div className="mt-2 text-xs text-content-secondary">
              🎙️ القارئ: {reciterInfo.name} • {reciterInfo.rewaya || 'حفص عن عاصم'}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
