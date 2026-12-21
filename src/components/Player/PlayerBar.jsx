import { useEffect, useRef, useState, useCallback, lazy, Suspense } from 'react';
import { BookOpen } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { usePlayerStore } from '../../store/playerStore';
import audioPlayer from '../../services/audioPlayer';
import quranService from '../../services/QuranService';
import errorHandler from '../../utils/errorHandler';
import { ApiError } from '../../utils/ApiError';
import { hasSurahInReciter } from '../../services/reciterRegistry';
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
  const lastAudioKeyRef = useRef(null);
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
    favorites,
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
      favorites: state.favorites,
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

  // تشغيل الصوت + تحديث المدة فورياً عند تبديل القارئ حتى أثناء الإيقاف
  useEffect(() => {
    if (!currentSurah) return;

    const audioKey = `${currentReciter}-${currentSurah.number}`;
    let cancelled = false;
    let probeAudio = null;

    const isAvailable = hasSurahInReciter(currentReciter, currentSurah.number);
    if (!isAvailable) {
      if (audioPlayer.isPlaying()) audioPlayer.pause();
      currentAudioRef.current = null;
      setDuration(0);
      setCurrentTime(0);
      if (isPlaying) {
        const reciterObj = quranService.getReciterById(currentReciter);
        errorHandler.handle(
          ApiError.audioLoadError(
            audioKey,
            null,
            `سورة ${currentSurah.name} غير متوفرة في تلاوة ${reciterObj?.name || 'القارئ الحالي'} (${reciterObj?.soarCount || 0} سورة)`
          )
        );
        usePlayerStore.getState().setIsPlaying(false);
      }
      return;
    }

    if (isPlaying) {
      lastAudioKeyRef.current = audioKey;
      if (currentAudioRef.current === audioKey && audioPlayer.howl) {
        audioPlayer.resume();
      } else {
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
                if (Math.abs(time - lastSavedSecondRef.current) >= 5) {
                  lastSavedSecondRef.current = time;
                  savePosition(time);
                }
              },
              () => {
                usePlayerStore.getState().setIsPlaying(false);
              },
              resumeFrom
            );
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
      if (audioPlayer.isPlaying()) {
        savePosition(audioPlayer.getCurrentTime());
        audioPlayer.pause();
      }

      const prevKey = lastAudioKeyRef.current;
      const isInitialMount = prevKey === null;
      lastAudioKeyRef.current = audioKey;

      // عند تبديل القارئ/السورة أثناء الإيقاف (وليس عند أول تحميل للصفحة): إعادة تحميل المدة فورياً بدون تشغيل الصوت
      if (currentAudioRef.current !== audioKey) {
        currentAudioRef.current = null;
        setDuration(0);
        if (!isInitialMount && prevKey !== audioKey) {
          setCurrentTime(0);
          savePosition(0);
        }

        quranService.getAudioUrl(currentReciter, currentSurah.number)
          .then((audioUrl) => {
            if (cancelled || !audioUrl || typeof Audio === 'undefined') return;
            probeAudio = new Audio();
            probeAudio.preload = 'metadata';
            probeAudio.src = audioUrl;
            const onLoaded = () => {
              if (!cancelled && Number.isFinite(probeAudio.duration) && probeAudio.duration > 0) {
                setDuration(probeAudio.duration);
              }
            };
            probeAudio.addEventListener('loadedmetadata', onLoaded, { once: true });
            probeAudio.load();
          })
          .catch(() => {
            // تجاهل فشل فحص المدة الصامت أثناء الإيقاف
          });
      }
    }

    return () => {
      cancelled = true;
      if (probeAudio) {
        probeAudio.src = '';
        probeAudio = null;
      }
    };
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
        className="fixed left-0 right-0 z-30 bg-surface-raised px-6 py-3.5 border-t border-gray-700/60"
        style={{ bottom: 'var(--bottom-nav-height)' }}
      >
        <div className="text-center text-content-secondary text-sm">
          <p>{t('اختر سورة للبدء')}</p>
        </div>
      </div>
    );
  }

  const activeReciter = quranService.getReciterById(currentReciter);
  const isCurrentFavorite = favorites.some((fav) => fav.number === currentSurah.number);

  return (
    <>
      {/* Quran Text Viewer Modal */}
      {showTextViewer && (
        <Suspense fallback={null}>
          <QuranTextViewer isOpen onClose={() => setShowTextViewer(false)} />
        </Suspense>
      )}

      {/* Main Player Bar */}
      <div
        className="fixed left-0 right-0 z-30 bg-surface-raised border-t border-gray-700/60 shadow-2xl"
        style={{ bottom: 'var(--bottom-nav-height)' }}
      >
        {/* Progress Bar */}
        <ProgressBar variant="full" />

        {/* Mobile Mini Player — صف واحد مضغوط (~64px) بدل 4 صفوف */}
        <div className="md:hidden px-3 pb-2.5 pt-1 flex items-center justify-between gap-2">
          <button
            type="button"
            data-surah-name-button
            onClick={handleOpenExpanded}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-right"
            aria-label={`فتح المشغل الموسع - سورة ${currentSurah.name}`}
          >
            <div className="w-10 h-10 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-arabic font-bold text-accent truncate px-1">
                {currentSurah.name}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-content arabic-text truncate leading-tight">
                {currentSurah.name}
              </p>
              <p className="text-[11px] text-content-secondary truncate">
                {activeReciter?.name || currentSurah.nameEn}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              type="button"
              data-text-viewer-button
              onClick={handleOpenTextViewer}
              className="p-2 rounded-lg text-content-secondary hover:text-accent hover:bg-surface-overlay transition-colors"
              title={t('عرض النص القرآني')}
              aria-label={t('عرض النص القرآني')}
            >
              <BookOpen size={19} />
            </button>
            <PlayerControls
              isPlaying={isPlaying}
              repeatMode={repeatMode}
              onTogglePlay={togglePlay}
              onNextSurah={nextSurah}
              onPreviousSurah={previousSurah}
              onCycleRepeatMode={cycleRepeatMode}
              size="mini"
            />
          </div>
        </div>

        {/* Desktop Balanced 3-Column Player Bar */}
        <div className="hidden md:grid px-6 pb-3.5 pt-1 grid-cols-[1fr_auto_1fr] items-center gap-6">
          {/* Right (Start in RTL): Surah Info */}
          <div className="justify-self-start min-w-0 max-w-full">
            <SurahInfo
              currentSurah={currentSurah}
              isPlaying={isPlaying}
              isFavorite={isCurrentFavorite}
              onToggleFavorite={toggleFavorite}
              onExpand={handleOpenExpanded}
            />
          </div>

          {/* Center: Pure Playback Controls */}
          <div className="justify-self-center">
            <PlayerControls
              isPlaying={isPlaying}
              repeatMode={repeatMode}
              onTogglePlay={togglePlay}
              onNextSurah={nextSurah}
              onPreviousSurah={previousSurah}
              onCycleRepeatMode={cycleRepeatMode}
              size="normal"
            />
          </div>

          {/* Left (End in RTL): Reciter, Sleep Timer, Text Viewer, Volume */}
          <div className="flex items-center gap-2 justify-self-end">
            <ReciterSelector />
            <SleepTimerMenu />

            <button
              type="button"
              data-text-viewer-button
              onClick={handleOpenTextViewer}
              className="p-2 hover:bg-surface-overlay rounded-lg transition-colors group"
              title={t('عرض النص القرآني')}
              aria-label={t('عرض النص القرآني')}
            >
              <BookOpen size={18} className="text-content-secondary group-hover:text-accent transition-colors" />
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
        onOpenTextViewer={handleOpenTextViewer}
        isFavorite={isCurrentFavorite}
      />
    </>
  );
}
