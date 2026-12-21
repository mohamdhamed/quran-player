import { Play, Heart, Bookmark, Trash2 } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { EmptyFavorites } from '../components/EmptyStates/EmptyStates';
import WaveAnimation from '../components/UI/WaveAnimation';
import surahsData from '../data/surahs.json';
import { useTranslation } from '../i18n';

export default function Favorites() {
  const { t, tVerses } = useTranslation();
  const favorites = usePlayerStore((state) => state.favorites);
  const bookmarks = usePlayerStore((state) => state.bookmarks);
  const playSurah = usePlayerStore((state) => state.playSurah);
  const playSurahAtAyah = usePlayerStore((state) => state.playSurahAtAyah);
  const currentSurah = usePlayerStore((state) => state.currentSurah);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn">
        <h1 className="text-3xl md:text-4xl font-bold text-content mb-8">{t('المفضلة')}</h1>
        <EmptyFavorites />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn space-y-10">
      {/* العلامات المرجعية للآيات */}
      {bookmarks.length > 0 && (
        <section>
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-content mb-1 flex items-center gap-2">
              <Bookmark size={22} className="text-accent" />
              <span>{t('العلامات المرجعية')}</span>
            </h2>
            <p className="text-content-secondary text-sm">
              {bookmarks.length} {t('آية محفوظة')}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookmarks.map((bookmark) => (
              <div
                key={bookmark.id}
                onClick={() => handleOpenBookmark(bookmark)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenBookmark(bookmark);
                  }
                }}
                className="bg-surface-raised hover:bg-surface-overlay/70 border border-gray-800 hover:border-accent/45 rounded-2xl p-4 cursor-pointer transition-all flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30 text-xs font-semibold">
                      {bookmark.surahName} • {t('الآية')} {bookmark.ayahNumber}
                    </span>
                  </div>
                  {bookmark.ayahText && (
                    <p className="font-arabic text-xl text-content leading-relaxed line-clamp-2">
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
                  className="p-2 text-content-secondary hover:text-red-400 hover:bg-red-500/15 rounded-lg transition-colors flex-shrink-0"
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
          <div className="mb-6">
            <h1 className="text-3xl md:text-4xl font-bold text-content mb-2">{t('المفضلة')}</h1>
            <p className="text-content-secondary text-sm">{favorites.length} {t('سورة')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {favorites.map((surah) => {
              const isCurrent = currentSurah?.number === surah.number;
              const isMeccan = surah.revelationType === 'Meccan';

              return (
                <div
                  key={surah.number}
                  onClick={() => playSurah(surah)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      playSurah(surah);
                    }
                  }}
                  className={`group relative overflow-hidden rounded-2xl border p-4 cursor-pointer transition-all duration-200 ${
                    isCurrent
                      ? 'bg-accent/10 border-accent/60'
                      : 'bg-surface-raised border-gray-800 hover:border-accent/45 hover:bg-surface-overlay/60'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    {/* رقم السورة ونوع الوحي */}
                    <div
                      className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center flex-shrink-0 transition-colors ${
                        isCurrent
                          ? 'bg-accent/20 border-accent/40'
                          : 'bg-surface-overlay border-accent/20 group-hover:border-accent/40'
                      }`}
                    >
                      <span className="text-base font-bold text-accent leading-none">{surah.number}</span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-2 ${isMeccan ? 'bg-meccan' : 'bg-medinan'}`}
                        aria-hidden="true"
                      />
                    </div>

                    {/* التفاصيل */}
                    <div className="flex-1 min-w-0 text-right">
                      <h3 className="font-arabic text-xl font-bold text-content group-hover:text-accent transition-colors truncate leading-snug">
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

                    {/* الأزرار */}
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(surah);
                        }}
                        className="p-2 rounded-full text-accent hover:bg-accent/15 transition-colors"
                        aria-label={`إزالة سورة ${surah.name} من المفضلة`}
                        title={t('إزالة من المفضلة')}
                      >
                        <Heart size={18} fill="currentColor" />
                      </button>
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                          isCurrent && isPlaying
                            ? 'bg-accent text-on-accent'
                            : 'bg-accent/15 text-accent group-hover:bg-accent group-hover:text-on-accent'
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
                  </div>

                  {isCurrent && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
