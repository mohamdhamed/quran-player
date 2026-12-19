import { Play, Heart, Bookmark, Trash2 } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { EmptyFavorites } from '../components/EmptyStates/EmptyStates';
import WaveAnimation from '../components/UI/WaveAnimation';
import surahsData from '../data/surahs.json';
import { useTranslation } from '../i18n';

export default function Favorites() {
  const { t, tVerses } = useTranslation();
  // استخدام selectors لتجنب re-render غير ضروري
  const favorites = usePlayerStore((state) => state.favorites);
  const bookmarks = usePlayerStore((state) => state.bookmarks);
  const playSurah = usePlayerStore((state) => state.playSurah);
  const playSurahAtAyah = usePlayerStore((state) => state.playSurahAtAyah);
  const currentSurah = usePlayerStore((state) => state.currentSurah);
  const toggleFavorite = usePlayerStore((state) => state.toggleFavorite);
  const removeBookmark = usePlayerStore((state) => state.removeBookmark);

  const handleOpenBookmark = (bookmark) => {
    const surah = surahsData.find((s) => s.number === bookmark.surahNumber);
    if (surah) {
      playSurahAtAyah(surah, bookmark.ayahNumber);
    }
  };

  if (favorites.length === 0 && bookmarks.length === 0) {
    return (
      <div className="p-8 pb-32 animate-fadeIn">
        <h1 className="text-4xl font-bold mb-8 animate-slideDown">{t('المفضلة')}</h1>
        <EmptyFavorites />
      </div>
    );
  }

  return (
    <div className="p-8 pb-32 animate-fadeIn space-y-10">
      {/* العلامات المرجعية للآيات */}
      {bookmarks.length > 0 && (
        <section>
          <div className="mb-6 animate-slideDown">
            <h2 className="text-2xl font-bold mb-1 flex items-center gap-2">
              <Bookmark size={24} className="text-spotify-green" />
              <span>{t('العلامات المرجعية')}</span>
            </h2>
            <p className="text-gray-400 text-sm">
              {bookmarks.length} {t('آية محفوظة')}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookmarks.map((bookmark) => (
              <div
                key={bookmark.id}
                onClick={() => handleOpenBookmark(bookmark)}
                className="bg-spotify-lightGray hover:bg-gray-700/80 border border-spotify-green/20 hover:border-spotify-green/50 rounded-xl p-4 cursor-pointer transition-all flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-spotify-green/20 text-spotify-green text-xs font-bold">
                      {bookmark.surahName} • {t('الآية')} {bookmark.ayahNumber}
                    </span>
                  </div>
                  {bookmark.ayahText && (
                    <p className="font-arabic text-lg text-gray-100 leading-relaxed line-clamp-2">
                      {bookmark.ayahText}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeBookmark(bookmark.id);
                  }}
                  className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/20 rounded-lg transition-colors flex-shrink-0"
                  aria-label={t('إزالة العلامة المرجعية')}
                  title={t('إزالة العلامة المرجعية')}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* السور المفضلة */}
      {favorites.length > 0 && (
      <section>
      {/* Header */}
      <div className="mb-8 animate-slideDown">
        <h1 className="text-4xl font-bold mb-2">{t('المفضلة')}</h1>
        <p className="text-gray-400">{favorites.length} {t('سورة')}</p>
      </div>

      {/* Favorites Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {favorites.map((surah, index) => {
          const delayClass = index % 3 === 0 ? '' : index % 3 === 1 ? 'delay-100' : 'delay-200';
          const isPlaying = currentSurah?.number === surah.number;
          const isMeccan = surah.revelationType === 'Meccan';

          const typeColors = isMeccan
            ? {
              bg: 'bg-blue-500/10',
              bgHover: 'group-hover:bg-blue-500/20',
              border: 'border-blue-500/30',
              text: 'text-blue-400',
              glow: 'group-hover:shadow-blue-500/20'
            }
            : {
              bg: 'bg-green-500/10',
              bgHover: 'group-hover:bg-green-500/20',
              border: 'border-green-500/30',
              text: 'text-green-400',
              glow: 'group-hover:shadow-green-500/20'
            };

          return (
            <div
              key={surah.number}
              className={`surah-card group relative animate-slideUp overflow-hidden ${delayClass} ${typeColors.bg} ${typeColors.bgHover} border ${typeColors.border}`}
              style={{
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
            >
              <div className="flex items-center gap-4 relative z-10">
                {/* Thumbnail مع Wave */}
                <div className="relative w-20 h-20 bg-spotify-gray rounded-xl flex flex-col items-center justify-center flex-shrink-0 transition-all duration-300 group-hover:scale-110 p-2">
                  <span className={`text-base font-arabic ${typeColors.text} font-bold transition-transform duration-300 group-hover:scale-110 text-center leading-tight`}>
                    {surah.name}
                  </span>
                  <span className="text-xs text-gray-400 mt-0.5 transition-colors duration-300 group-hover:text-white">
                    {surah.nameEn}
                  </span>

                  {/* Wave Animation */}
                  {isPlaying && (
                    <div className="absolute -bottom-1 -left-1 bg-spotify-green rounded-full px-1.5 py-1 shadow-lg animate-fadeIn" aria-hidden="true">
                      <WaveAnimation size="sm" color="white" />
                    </div>
                  )}
                </div>

                <div className="flex-1 text-right cursor-pointer" onClick={() => playSurah(surah)}>
                  <h3 className={`text-lg font-semibold arabic-text mb-1 transition-colors duration-300 group-hover:${typeColors.text}`}>
                    سورة {surah.name}
                  </h3>
                  <p className="text-xs text-content-secondary mt-1 transition-colors duration-300 group-hover:text-gray-300">
                    {tVerses(surah.verses)} • {t(isMeccan ? 'مكية' : 'مدنية')}
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    className="play-button-sm opacity-0 group-hover:opacity-100 transition-all duration-300"
                    onClick={() => playSurah(surah)}
                    aria-label={`تشغيل سورة ${surah.name}`}
                  >
                    <Play size={20} fill="white" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(surah);
                    }}
                    className="text-spotify-green hover:scale-125 active:scale-95 transition-all duration-300"
                    style={{
                      animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                    }}
                    aria-label={`إزالة سورة ${surah.name} من المفضلة`}
                  >
                    <Heart size={20} fill="#1DB954" />
                  </button>
                </div>
              </div>
              {/* Progress Bar */}
              {isPlaying && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-l from-spotify-green to-green-400 shadow-lg shadow-spotify-green/50" aria-hidden="true"></div>
              )}

              {/* Glow Effect */}
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${typeColors.glow} blur-xl -z-10`} aria-hidden="true"></div>
            </div>
          );
        })}
      </div>
      </section>
      )}
    </div>
  );
}
