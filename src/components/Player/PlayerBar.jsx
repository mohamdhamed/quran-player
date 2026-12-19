import { useEffect, useRef, useState, useCallback, lazy, Suspense } from 'react';
import { BookOpen } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { usePlayerStore } from '../../store/playerStore';
import audioPlayer from '../../services/audioPlayer';
import quranService from '../../services/QuranService';
import errorHandler from '../../utils/errorHandler';
import { ApiError } from '../../utils/ApiError';
import ReciterSelector from './ReciterSelector';

// الاتنين دول بيتفتحوا عند الطلب بس، فمالهمش لزمة في أول تحميل
const QuranTextViewer = lazy(() => import('./QuranTextViewerUnified'));

// المكونات المقسمة
import { useTranslation } from '../../i18n';
import {
  PlayerControls,
  ProgressBar,
  VolumeControl,
  ExpandedPlayer,
  SurahInfo
} from './components';
import SleepTimerMenu from './components/SleepTimerMenu';

/**
 * شريط المشغل الرئيسي
 * تم إعادة هيكلته ليستخدم مكونات صغيرة ومنفصلة
 * 
 * المكونات:
 * - SurahInfo: معلومات السورة الحالية
 * - PlayerControls: أزرار التحكم (Play, Pause, Next, Previous)
 * - ProgressBar: شريط التقدم
 * - VolumeControl: التحكم بالصوت
 * - ExpandedPlayer: المشغل الموسع (Popup)
 */
export default function PlayerBar() {
  const { t } = useTranslation();
  // State المحلي
  const [showTextViewer, setShowTextViewer] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [previousVolume, setPreviousVolume] = useState(1);
  const [isExpanded, setIsExpanded] = useState(false);

  // Ref لتتبع الصوت الحالي وآخر ثانية محفوظة
  const currentAudioRef = useRef(null);
  const lastSavedSecondRef = useRef(0);

  // Store
  // مهم: currentTime و duration مش هنا عن قصد.
  // دول بيتحدّثوا 10 مرات في الثانية، ولو اشتركنا فيهم هنا كان المشغل
  // كله (وكل المكوّنات اللي تحته) هيعمل re-render بنفس المعدّل.
  // ProgressBar بيقراهم من الـ store لوحده.
  const {
    currentSurah,
    currentReciter,
    isPlaying,
    volume,
    repeatMode,
    playbackSpeed,
    pendingAyahJump,
    sleepTimerMode,
    sleepTimerEndsAt,
    togglePlay,
    nextSurah,
    previousSurah,
    setVolume,
    setCurrentTime,
    savePosition,
    setDuration,
    cycleRepeatMode,
    toggleFavorite,
    isFavorite,
    clearPendingAyahJump,
    clearSleepTimer
  } = usePlayerStore(
    useShallow((state) => ({
      currentSurah: state.currentSurah,
      currentReciter: state.currentReciter,
      isPlaying: state.isPlaying,
      volume: state.volume,
      repeatMode: state.repeatMode,
      playbackSpeed: state.playbackSpeed,
      pendingAyahJump: state.pendingAyahJump,
      sleepTimerMode: state.sleepTimerMode,
      sleepTimerEndsAt: state.sleepTimerEndsAt,
      togglePlay: state.togglePlay,
      nextSurah: state.nextSurah,
      previousSurah: state.previousSurah,
      setVolume: state.setVolume,
      setCurrentTime: state.setCurrentTime,
      savePosition: state.savePosition,
      setDuration: state.setDuration,
      cycleRepeatMode: state.cycleRepeatMode,
      toggleFavorite: state.toggleFavorite,
      isFavorite: state.isFavorite,
      clearPendingAyahJump: state.clearPendingAyahJump,
      clearSleepTimer: state.clearSleepTimer
    }))
  );

  // فتح واحدة بيقفل التانية مباشرة من غير useEffect مزدوج
  const handleOpenExpanded = useCallback(() => {
    setShowTextViewer(false);
    setIsExpanded(true);
  }, []);

  const handleOpenTextViewer = useCallback(() => {
    setIsExpanded(false);
    setShowTextViewer(true);
  }, []);

  /**
   * معالج Mute/Unmute
   */
  const handleToggleMute = useCallback(() => {
    if (isMuted) {
      setVolume(previousVolume);
      setIsMuted(false);
    } else {
      setPreviousVolume(volume);
      setVolume(0);
      setIsMuted(true);
    }
  }, [isMuted, previousVolume, volume, setVolume]);

  /**
   * معالج تغيير الصوت
   */
  const handleVolumeChange = useCallback((newVolume) => {
    setVolume(newVolume);
    if (isMuted && newVolume > 0) {
      setIsMuted(false);
    }
  }, [setVolume, isMuted]);

  // القفز لآية محددة (من نتائج البحث أو العلامات المرجعية)
  useEffect(() => {
    if (!pendingAyahJump || !currentSurah) return;
    if (pendingAyahJump.surahNumber !== currentSurah.number) return;

    let cancelled = false;
    const { ayahNumber } = pendingAyahJump;

    quranService.getTimings(currentSurah.number, currentReciter).then((timings) => {
      if (cancelled) return;
      const target = timings?.find((item) => item.ayah === ayahNumber);
      if (target && typeof target.startTime === 'number') {
        audioPlayer.seek(target.startTime);
        setCurrentTime(target.startTime);
        savePosition(target.startTime);
      }
      setIsExpanded(false);
      setShowTextViewer(true);
      clearPendingAyahJump();
    });

    return () => {
      cancelled = true;
    };
  }, [pendingAyahJump, currentSurah, currentReciter, setCurrentTime, savePosition, clearPendingAyahJump]);

  // مؤقت النوم بالدقائق مع خفض تدريجي ناعم للصوت في آخر 3 ثواني
  useEffect(() => {
    if (sleepTimerMode !== 'minutes' || !sleepTimerEndsAt) return;

    const id = setInterval(() => {
      const remaining = sleepTimerEndsAt - Date.now();
      const baseVolume = usePlayerStore.getState().volume;

      if (remaining <= 0) {
        clearInterval(id);
        audioPlayer.pause();
        audioPlayer.setVolume(baseVolume);
        usePlayerStore.getState().setIsPlaying(false);
        clearSleepTimer();
      } else if (remaining <= 3000) {
        audioPlayer.setVolume(baseVolume * (remaining / 3000));
      }
    }, 500);

    return () => {
      clearInterval(id);
      audioPlayer.setVolume(usePlayerStore.getState().volume);
    };
  }, [sleepTimerMode, sleepTimerEndsAt, clearSleepTimer]);

  // تشغيل الصوت
  useEffect(() => {
    if (!currentSurah) return;

    const audioKey = `${currentReciter}-${currentSurah.number}`;

    // حارس ضد الطلبات القديمة: لو المستخدم غيّر السورة أو القارئ أو عمل Pause
    // والتحميل لسه شغال، الـ cleanup بيرفع الفلاج والنتيجة القديمة تتجاهل
    let cancelled = false;

    if (isPlaying) {
      // تحقق: هل نفس السورة والقارئ وهناك صوت محمّل؟
      if (currentAudioRef.current === audioKey && audioPlayer.howl) {
        // نفس الصوت موجود → استئناف فقط
        audioPlayer.resume();
      } else {
        // صوت جديد → تحميل
        quranService.getAudioUrl(currentReciter, currentSurah.number)
          .then(audioUrl => {
            if (cancelled) return;

            if (!audioUrl) {
              errorHandler.handle(
                ApiError.audioLoadError(audioKey, null, 'مفيش رابط للسورة دي')
              );
              usePlayerStore.getState().setIsPlaying(false);
              return;
            }

            // حفظ المرجع قبل التشغيل
            currentAudioRef.current = audioKey;
            const resumeFrom = usePlayerStore.getState().savedTime || 0;
            lastSavedSecondRef.current = resumeFrom;

            audioPlayer.play(
              audioUrl,
              () => {
                nextSurah({ auto: true });
              },
              (time, dur) => {
                setCurrentTime(time);
                setDuration(dur);
                // حفظ الموضع كل 5 ثواني بس عشان مانكتبش في localStorage 10 مرات/ثانية
                if (Math.abs(time - lastSavedSecondRef.current) >= 5) {
                  lastSavedSecondRef.current = time;
                  savePosition(time);
                }
              },
              () => {
                // التلاوة فشلت أو فصلت - لازم الواجهة وشاشة القفل
                // يعرفوا، وإلا يفضلوا مكتوب عليهم "شغال" وهو واقف
                usePlayerStore.getState().setIsPlaying(false);
              },
              resumeFrom
            );
            // الصوت الجديد بيبدأ بـ volume = 1 افتراضياً، فنضبطه من الـ store
            audioPlayer.setVolume(usePlayerStore.getState().volume);
          })
          .catch(error => {
            if (cancelled) return;
            errorHandler.handle(
              ApiError.audioLoadError(audioKey, error, 'فشل تجهيز الرابط')
            );
            usePlayerStore.getState().setIsPlaying(false);
          });
      }
    } else {
      // إيقاف مؤقت فقط + حفظ الموضع الحالي
      if (audioPlayer.isPlaying()) {
        savePosition(audioPlayer.getCurrentTime());
        audioPlayer.pause();
      }
    }

    return () => {
      cancelled = true;
    };
    // volume مش في الـ deps عن قصد: تغيير الصوت مالوش دعوة بإعادة تحميل
    // الملف، وفيه effect منفصل تحت بيتولاه
  }, [currentSurah, isPlaying, currentReciter, nextSurah, setCurrentTime, savePosition, setDuration]);

  // تحديث الصوت
  useEffect(() => {
    audioPlayer.setVolume(volume);
  }, [volume]);

  // تحديث سرعة التشغيل
  useEffect(() => {
    if (playbackSpeed) {
      audioPlayer.setRate(playbackSpeed);
    }
  }, [playbackSpeed]);

  // إذا لم يكن هناك سورة محددة
  if (!currentSurah) {
    return (
      <div
        className="fixed left-0 right-0 z-50 bg-gradient-to-t from-black via-spotify-gray to-transparent px-6 py-4 border-t border-gray-800/50"
        style={{ bottom: 'var(--bottom-nav-height)' }}
      >
        <div className="text-center text-content-secondary text-sm">
          <p>{t('اختر سورة للبدء 🎵')}</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Quran Text Viewer Modal */}
      {showTextViewer && (
        <Suspense fallback={null}>
          <QuranTextViewer isOpen onClose={() => setShowTextViewer(false)} />
        </Suspense>
      )}

      {/* Main Player Bar */}
      {/*
        بيقف فوق شريط التنقل مش عليه. و backdrop-blur على الشاشات
        الكبيرة بس: الشريط ده ثابت على الشاشة طول الوقت، والـ blur
        بيتحسب من الأول كل مرة اللي تحته يتحرّك - وده غالي جداً على
        الموبايل. الخلفية أصلاً 95-98% معتمة فالفرق مش باين.
      */}
      <div
        className="fixed left-0 right-0 z-50 bg-gradient-to-t from-black via-spotify-lightGray/98 to-spotify-gray/95 md:backdrop-blur-xl border-t border-gray-700/40 shadow-2xl"
        style={{ bottom: 'var(--bottom-nav-height)' }}
      >
        {/* Progress Bar */}
        <ProgressBar variant="full" />

        {/* Main Controls */}
        <div className="px-3 md:px-6 pb-3 md:pb-5 grid grid-cols-1 md:grid-cols-[2fr_auto_2fr] items-center gap-3 md:gap-8">
          {/* Right: Surah Info */}
          <SurahInfo
            currentSurah={currentSurah}
            isPlaying={isPlaying}
            isFavorite={isFavorite(currentSurah)}
            onToggleFavorite={toggleFavorite}
            onExpand={handleOpenExpanded}
          />

          {/* Center: Playback Controls */}
          <PlayerControls
            isPlaying={isPlaying}
            repeatMode={repeatMode}
            onTogglePlay={togglePlay}
            onNextSurah={nextSurah}
            onPreviousSurah={previousSurah}
            onCycleRepeatMode={cycleRepeatMode}
            size="normal"
          >
            <ReciterSelector />
          </PlayerControls>

          {/* Left: Volume, Sleep Timer & Text Viewer */}
          <div className="flex items-center gap-2 md:gap-3 justify-self-start">
            <SleepTimerMenu />

            <button
              data-text-viewer-button
              onClick={handleOpenTextViewer}
              className="p-2 hover:bg-gray-700/50 rounded-lg transition-all hover:scale-110 active:scale-95 group"
              title={t('عرض النص القرآني')}
              aria-label={t('عرض النص القرآني')}
            >
              <BookOpen size={18} className="text-gray-400 group-hover:text-spotify-green transition-colors" />
            </button>

            <VolumeControl
              volume={volume}
              isMuted={isMuted}
              onVolumeChange={handleVolumeChange}
              onToggleMute={handleToggleMute}
            />
          </div>
        </div>
      </div>

      {/* Expanded Player Popup */}
      <ExpandedPlayer
        isOpen={isExpanded}
        onClose={() => setIsExpanded(false)}
        currentSurah={currentSurah}
        isPlaying={isPlaying}
        repeatMode={repeatMode}
        onTogglePlay={togglePlay}
        onNextSurah={nextSurah}
        onPreviousSurah={previousSurah}
        onCycleRepeatMode={cycleRepeatMode}
        onToggleFavorite={toggleFavorite}
        isFavorite={isFavorite(currentSurah)}
      />
    </>
  );
}
