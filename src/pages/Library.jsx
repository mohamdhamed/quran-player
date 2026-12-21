import { useState, useMemo, memo, useRef } from 'react';
import { Play, Search, Heart, BookOpen, ListPlus, Download } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useOfflineStore } from '../store/offlineStore';
import { makeOfflineKey } from '../services/offlineStorage';
import surahsData from '../data/surahs.json';
import AddToPlaylistMenu from '../components/Playlist/AddToPlaylistMenu';
import DownloadButton from '../components/Offline/DownloadButton';
import { useTranslation } from '../i18n';

const Library = memo(function Library() {
  const { t } = useTranslation();
  // استخدام selectors لتجنب re-render غير ضروري
  const playSurah = usePlayerStore((state) => state.playSurah);
  const currentSurah = usePlayerStore((state) => state.currentSurah);
  const currentReciter = usePlayerStore((state) => state.currentReciter);
  const favorites = usePlayerStore((state) => state.favorites);
  const toggleFavorite = usePlayerStore((state) => state.toggleFavorite);
  const downloaded = useOfflineStore((state) => state.downloaded);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'offline'
  const [showPlaylistMenu, setShowPlaylistMenu] = useState(null); // Track which surah's menu is open

  // أشهر 10 سور (حسب الشعبية)
  const popularSurahs = useMemo(() => [
    surahsData[0],   // الفاتحة
    surahsData[1],   // البقرة
    surahsData[17],  // الكهف
    surahsData[35],  // يس
    surahsData[54],  // الرحمن
    surahsData[66],  // الملك
    surahsData[77],  // النبأ
    surahsData[111], // الإخلاص
    surahsData[112], // الفلق
    surahsData[113], // الناس
  ], []);

  const offlineSurahsForReciter = useMemo(
    () => surahsData.filter((s) => Boolean(downloaded[makeOfflineKey(currentReciter, s.number)])),
    [downloaded, currentReciter]
  );

  const filteredSurahs = useMemo(() => {
    const base = filterMode === 'offline' ? offlineSurahsForReciter : surahsData;
    if (!searchQuery.trim()) return base;
    
    const query = searchQuery.toLowerCase();
    return base.filter(
      (surah) =>
        surah.name.includes(searchQuery) ||
        surah.nameEn.toLowerCase().includes(query) ||
        surah.nameTranslation?.toLowerCase().includes(query) ||
        surah.number.toString() === searchQuery
    );
  }, [searchQuery, filterMode, offlineSurahsForReciter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn">
      {/* Header */}
      <div className="mb-8 animate-slideDown">
        <h1 className="text-3xl md:text-4xl font-bold text-content mb-4">
          {t('المكتبة')}
        </h1>
        
        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative max-w-md flex-1">
            <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 text-content-secondary transition-all" size={20} />
            <input
              type="text"
              placeholder={t('ابحث عن سورة...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input pr-12"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap" role="group" aria-label={t('تصفية السور')}>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                filterMode === 'all'
                  ? 'bg-accent text-on-accent'
                  : 'bg-surface-raised border border-gray-800 text-content-secondary hover:text-content hover:border-accent/40'
              }`}
            >
              {t('الكل')} ({surahsData.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('offline')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors flex items-center gap-1.5 ${
                filterMode === 'offline'
                  ? 'bg-accent text-on-accent'
                  : 'bg-surface-raised border border-gray-800 text-content-secondary hover:text-content hover:border-accent/40'
              }`}
            >
              <Download size={15} />
              <span>{t('المحفوظة بدون نت')} ({offlineSurahsForReciter.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* لو في بحث أو فلتر أوفلاين، نعرض النتائج مباشرة */}
      {searchQuery.trim() || filterMode === 'offline' ? (
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-content mb-5 flex items-center gap-2">
            {filterMode === 'offline' ? (
              <Download size={22} className="text-accent" />
            ) : (
              <Search size={22} className="text-accent" />
            )}
            <span>{filterMode === 'offline' ? t('المحفوظة بدون نت') : t('نتائج البحث')} ({filteredSurahs.length})</span>
          </h2>
          {filteredSurahs.length > 0 && (
            <SurahsList 
              surahs={filteredSurahs} 
              currentSurah={currentSurah} 
              playSurah={playSurah} 
              favorites={favorites} 
              toggleFavorite={toggleFavorite}
              showPlaylistMenu={showPlaylistMenu}
              setShowPlaylistMenu={setShowPlaylistMenu}
            />
          )}
        </div>
      ) : (
        <>
          {/* Popular Surahs Grid */}
          <div className="mb-12">
            <h2 className="text-xl md:text-2xl font-bold text-content mb-5 flex items-center gap-2">
              <Heart size={22} className="text-accent" />
              <span>{t('الأكثر استماعاً')}</span>
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
              {popularSurahs.map((surah, index) => (
                <SurahCard 
                  key={surah.number} 
                  surah={surah} 
                  isPlaying={currentSurah?.number === surah.number}
                  playSurah={playSurah}
                  isFavorite={favorites.some(fav => fav.number === surah.number)}
                  toggleFavorite={toggleFavorite}
                  delay={index * 40}
                />
              ))}
            </div>
          </div>

          {/* All Surahs List */}
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-content mb-5 flex items-center gap-2">
              <BookOpen size={22} className="text-accent" />
              <span>{t('جميع السور')}</span>
            </h2>
            <SurahsList 
              surahs={surahsData} 
              currentSurah={currentSurah} 
              playSurah={playSurah} 
              favorites={favorites} 
              toggleFavorite={toggleFavorite}
              showPlaylistMenu={showPlaylistMenu}
              setShowPlaylistMenu={setShowPlaylistMenu}
            />
          </div>
        </>
      )}

      {filteredSurahs.length === 0 && (
        <div className="text-center py-20 text-content-secondary animate-fadeIn">
          {filterMode === 'offline' ? (
            <>
              <Download size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-xl text-content">{t('لا توجد سور محفوظة بدون نت لهذا القارئ')}</p>
              <p className="text-sm mt-2">{t('اضغط على زر التحميل بجانب أي سورة لحفظها للاستماع بدون إنترنت')}</p>
            </>
          ) : (
            <>
              <Search size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-xl text-content">{t('لم يتم العثور على نتائج')}</p>
              <p className="text-sm mt-2">{t('جرب البحث بكلمات مختلفة')}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
});

// Surah Card Component (Grid)
function SurahCard({ surah, isPlaying, playSurah, isFavorite, toggleFavorite, delay = 0 }) {
  const { t, tVerses } = useTranslation();
  const tiltRef = useRef(null);

  const handleMouseMove = (e) => {
    const el = tiltRef.current;
    if (!el) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -14;

    el.style.setProperty('--tilt-y', `${x}deg`);
    el.style.setProperty('--tilt-x', `${y}deg`);
  };

  const resetTilt = () => {
    const el = tiltRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-y', '0deg');
    el.style.setProperty('--tilt-x', '0deg');
  };

  const isMeccan = surah.revelationType === 'Meccan';

  return (
    <div 
      className="group cursor-pointer animate-slideUp relative"
      style={{ animationDelay: `${delay}ms` }}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      onClick={() => playSurah(surah)}
    >
      <div
        ref={tiltRef}
        className={`tilt-card bg-surface-raised hover:bg-surface-overlay/70 rounded-2xl p-4 sm:p-5 relative overflow-hidden h-56 sm:h-60 border transition-colors flex flex-col ${
          isPlaying ? 'border-accent/60 bg-accent/10' : 'border-gray-800 hover:border-accent/45'
        }`}
      >
        {/* Header: Number + Favorite Button */}
        <div className="flex justify-between items-center relative z-10">
          <div className="w-9 h-9 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center">
            <span className="text-sm font-bold text-accent">{surah.number}</span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(surah);
            }}
            aria-label={isFavorite ? t('إزالة من المفضلة') : t('إضافة للمفضلة')}
            className="p-2 hover:bg-accent/15 rounded-full transition-colors z-10"
          >
            <Heart 
              size={18} 
              fill={isFavorite ? 'currentColor' : 'none'}
              className={`transition-colors ${isFavorite ? 'text-accent' : 'text-content-secondary hover:text-accent'}`}
            />
          </button>
        </div>

        {/* Surah Name - متوازن بدون فراغ كبير */}
        <div className="flex-1 flex flex-col justify-center items-center text-center py-2 relative z-10">
          <h3 className="text-2xl sm:text-3xl font-bold font-arabic text-content group-hover:text-accent transition-colors leading-snug" dir="rtl">
            {surah.name}
          </h3>
          <p className="text-sm text-content-secondary mt-1 truncate max-w-full">{surah.nameEn}</p>
        </div>

        {/* Footer Info + Inline Play/Playing Indicator */}
        <div className="mt-auto flex items-center justify-between gap-2 text-xs pt-2.5 border-t border-gray-800/80 relative z-10">
          <span className={`px-2 py-0.5 rounded-full font-semibold whitespace-nowrap border ${
            isMeccan
              ? 'bg-meccan/15 text-meccan border-meccan/30'
              : 'bg-medinan/15 text-medinan border-medinan/30'
          }`}>
            {t(isMeccan ? 'مكية' : 'مدنية')}
          </span>
          <span className="text-content-secondary font-medium whitespace-nowrap">
            {tVerses(surah.verses)}
          </span>
        </div>

        {/* Playing indicator bar cleanly at bottom edge */}
        {isPlaying && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-accent" aria-hidden="true" />
        )}

        {/* Hover play pill inside card bounds (never clips!) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playSurah(surah);
          }}
          className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-accent text-on-accent hover:bg-accent-hover shadow-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20"
          aria-label={`تشغيل سورة ${surah.name}`}
        >
          <Play size={20} fill="currentColor" className="ms-0.5" />
        </button>
      </div>
    </div>
  );
}

// Surahs List Component (Responsive Table — بدون سكرول مزدوج)
function SurahsList({ surahs, currentSurah, playSurah, favorites, toggleFavorite, showPlaylistMenu, setShowPlaylistMenu }) {
  const { t, tVerses } = useTranslation();
  return (
    <div className="bg-surface-raised rounded-2xl overflow-hidden animate-slideUp shadow-sm border border-gray-800" dir="rtl">
      <div className="overflow-x-auto">
        <table className="w-full table-fixed md:table-auto" dir="rtl">
          <thead className="border-b border-gray-800 bg-surface-overlay/70">
            <tr className="text-content-secondary text-xs md:text-sm font-bold">
              <th className="p-3 md:p-4 w-12 md:w-16 text-center">
                <span className="text-accent">#</span>
              </th>
              <th className="p-3 md:p-4 text-right">
                <span>{t('اسم السورة')}</span>
              </th>
              <th className="p-4 hidden md:table-cell w-48 text-right">
                <span>{t('الاسم الإنجليزي')}</span>
              </th>
              <th className="p-4 hidden sm:table-cell w-28">{t('الآيات')}</th>
              <th className="p-4 hidden lg:table-cell w-28">{t('النوع')}</th>
              <th className="p-3 md:p-4 w-28 md:w-40"></th>
            </tr>
          </thead>
          <tbody>
          {surahs.map((surah) => {
            const isFavorite = favorites.some(fav => fav.number === surah.number);
            const isPlaying = currentSurah?.number === surah.number;
            
            return (
              <tr
                key={surah.number}
                className={`group border-b border-gray-800/60 last:border-b-0 hover:bg-surface-overlay/60 transition-colors cursor-pointer ${
                  isPlaying ? 'bg-accent/10 border-accent/30' : ''
                }`}
                onClick={() => playSurah(surah)}
              >
                <td className="p-3 md:p-4 text-center">
                  <div className={`w-8 h-8 md:w-9 md:h-9 mx-auto rounded-lg flex items-center justify-center transition-colors ${
                    isPlaying 
                      ? 'bg-accent/20 border border-accent/50' 
                      : 'bg-surface-overlay border border-gray-700/50 group-hover:border-accent/40'
                  }`}>
                    <span className={`font-bold text-xs md:text-sm ${
                      isPlaying ? 'text-accent' : 'text-content-secondary group-hover:text-accent'
                    }`}>
                      {surah.number}
                    </span>
                  </div>
                </td>
                <td className="p-3 md:p-4 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isPlaying && (
                      <div className="flex gap-0.5 items-end h-5 flex-shrink-0" aria-hidden="true">
                        <div className="w-0.5 bg-accent rounded-full sound-wave" style={{ animationDelay: '0s' }}></div>
                        <div className="w-0.5 bg-accent rounded-full sound-wave" style={{ animationDelay: '0.15s' }}></div>
                        <div className="w-0.5 bg-accent rounded-full sound-wave" style={{ animationDelay: '0.3s' }}></div>
                      </div>
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className={`text-base md:text-lg arabic-text font-bold truncate transition-colors ${isPlaying ? 'text-accent' : 'text-content group-hover:text-accent'}`}>
                        {surah.name}
                      </span>
                      <span className="text-[11px] text-content-secondary sm:hidden truncate">
                        {tVerses(surah.verses)} • {t(surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية')}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="p-4 text-content-secondary hidden md:table-cell text-sm" dir="ltr">
                  <span className="block text-left">{surah.nameEn}</span>
                </td>
                <td className="p-4 hidden sm:table-cell text-sm font-medium">
                  <span className={isPlaying ? 'text-accent' : 'text-content-secondary'}>
                    {tVerses(surah.verses)}
                  </span>
                </td>
                <td className="p-4 hidden lg:table-cell">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    surah.revelationType === 'Meccan' 
                      ? 'bg-meccan/15 text-meccan border-meccan/30'
                      : 'bg-medinan/15 text-medinan border-medinan/30'
                  }`}>
                    {t(surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية')}
                  </span>
                </td>
                <td className="p-2 md:p-4">
                  <div className="flex items-center justify-end gap-1 md:gap-1.5 relative">
                    <DownloadButton surahNumber={surah.number} />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(surah);
                      }}
                      aria-label={isFavorite ? t('إزالة من المفضلة') : t('إضافة للمفضلة')}
                      className="p-2 hover:bg-accent/15 rounded-lg transition-colors"
                    >
                      <Heart 
                        size={17} 
                        fill={isFavorite ? 'currentColor' : 'none'}
                        className={`transition-colors ${isFavorite ? 'text-accent' : 'text-content-secondary hover:text-accent'}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowPlaylistMenu(showPlaylistMenu === surah.number ? null : surah.number);
                      }}
                      aria-label={t('إضافة لقائمة تشغيل')}
                      className="hidden sm:inline-flex p-2 hover:bg-accent/15 rounded-lg transition-colors"
                    >
                      <ListPlus 
                        size={17} 
                        className="text-content-secondary hover:text-accent transition-colors"
                      />
                    </button>
                    {showPlaylistMenu === surah.number && (
                      <AddToPlaylistMenu 
                        surah={surah} 
                        onClose={() => setShowPlaylistMenu(null)} 
                      />
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Library;
