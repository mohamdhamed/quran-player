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
    <div className="p-8 pb-32 animate-fadeIn">
      {/* Header */}
      <div className="mb-8 animate-slideDown">
        <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-white to-spotify-green bg-clip-text text-transparent">
          {t('المكتبة')}
        </h1>
        
        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="relative max-w-md flex-1">
            <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 transition-all" size={20} />
            <input
              type="text"
              placeholder={t('ابحث عن سورة...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input pr-12 transition-smooth focus:scale-[1.02]"
            />
          </div>

          <div className="flex items-center gap-2" role="group" aria-label={t('تصفية السور')}>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
                filterMode === 'all'
                  ? 'bg-spotify-green text-on-accent'
                  : 'bg-spotify-lightGray text-gray-300 hover:bg-gray-700'
              }`}
            >
              {t('الكل')} ({surahsData.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('offline')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-1.5 ${
                filterMode === 'offline'
                  ? 'bg-spotify-green text-on-accent'
                  : 'bg-spotify-lightGray text-gray-300 hover:bg-gray-700'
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
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            {filterMode === 'offline' ? (
              <Download size={24} className="text-spotify-green" />
            ) : (
              <Search size={24} className="text-spotify-green" />
            )}
            {filterMode === 'offline' ? t('المحفوظة بدون نت') : t('نتائج البحث')} ({filteredSurahs.length})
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
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <Heart size={24} className="text-spotify-green" />
              {t('الأكثر استماعاً')}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {popularSurahs.map((surah, index) => (
                <SurahCard 
                  key={surah.number} 
                  surah={surah} 
                  isPlaying={currentSurah?.number === surah.number}
                  playSurah={playSurah}
                  isFavorite={favorites.some(fav => fav.number === surah.number)}
                  toggleFavorite={toggleFavorite}
                  delay={index * 50}
                />
              ))}
            </div>
          </div>

          {/* All Surahs List */}
          <div>
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <BookOpen size={24} className="text-spotify-green" />
              {t('جميع السور')}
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
        <div className="text-center py-20 text-gray-400 animate-fadeIn">
          {filterMode === 'offline' ? (
            <>
              <Download size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-xl">{t('لا توجد سور محفوظة بدون نت لهذا القارئ')}</p>
              <p className="text-sm mt-2">{t('اضغط على زر التحميل بجانب أي سورة لحفظها للاستماع بدون إنترنت')}</p>
            </>
          ) : (
            <>
              <Search size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-xl">{t('لم يتم العثور على نتائج')}</p>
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

  // الزاوية بتتكتب كمتغيرات CSS على العنصر مباشرةً.
  // كانت في useState، يعني كل حركة ماوس = re-render للكارت.
  const handleMouseMove = (e) => {
    const el = tiltRef.current;
    if (!el) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -20;

    el.style.setProperty('--tilt-y', `${x}deg`);
    el.style.setProperty('--tilt-x', `${y}deg`);
  };

  const resetTilt = () => {
    const el = tiltRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-y', '0deg');
    el.style.setProperty('--tilt-x', '0deg');
  };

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
        className="tilt-card bg-gradient-to-br from-spotify-lightGray to-gray-800/50 rounded-2xl p-6 hover:from-gray-700/70 hover:to-gray-800/70 relative overflow-hidden h-72 border border-gray-700/30 hover:border-spotify-green/50"
      >
      {/* Background Pattern - Enhanced */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            radial-gradient(circle at 20% 30%, rgba(200, 162, 83, 0.35) 0%, transparent 50%),
            radial-gradient(circle at 80% 70%, rgba(200, 162, 83, 0.25) 0%, transparent 50%),
            linear-gradient(135deg, rgba(200, 162, 83, 0.06) 0%, transparent 50%)
          `
        }} />
      </div>

      {/* Decorative Corner */}
      <div className="absolute top-0 right-0 w-32 h-32 opacity-5">
        <div className="absolute inset-0 bg-gradient-to-br from-spotify-green to-transparent rounded-bl-full"></div>
      </div>

      {/* Content */}
      <div className="relative h-full flex flex-col">
        {/* Header: Number + Favorite Button */}
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-spotify-green/10 border-2 border-spotify-green/30 flex items-center justify-center backdrop-blur-sm group-hover:bg-spotify-green/20 group-hover:border-spotify-green/50 transition-all">
              <span className="text-sm font-bold text-spotify-green">{surah.number}</span>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(surah);
            }}
            className="p-2 hover:bg-red-500/20 rounded-full transition-all z-10 backdrop-blur-sm"
          >
            <Heart 
              size={20} 
              className={`transition-all ${isFavorite ? 'fill-red-500 text-red-500 animate-pulse' : 'text-gray-400 hover:text-red-500'}`}
            />
          </button>
        </div>

        {/* Surah Name - كبير ومركزي */}
        <div className="flex-1 flex flex-col justify-center items-center text-center transition-all duration-500 ease-out group-hover:-translate-y-4">
          <h3 className="text-3xl font-bold arabic-text mb-2 group-hover:text-spotify-green transition-all duration-300 group-hover:scale-110" dir="rtl" style={{ lineHeight: '1.4' }}>
            {surah.name}
          </h3>
          <p className="text-base text-gray-400 mb-1 transition-all duration-400 group-hover:opacity-70">{surah.nameEn}</p>
          <p className="text-xs text-content-secondary mb-4 transition-all duration-400 group-hover:opacity-50">{surah.nameTranslation}</p>
          
          {/* Play Button - تحت الاسم */}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              playSurah(surah);
            }}
            className="w-14 h-14 rounded-full bg-accent text-on-accent hover:bg-accent-hover hover:scale-105 transition-all duration-200 shadow-lg flex items-center justify-center opacity-0 group-hover:opacity-100"
            aria-label={`تشغيل سورة ${surah.name}`}
          >
            <Play size={22} fill="currentColor" className="mr-0.5" />
          </button>
        </div>
        
        {/* Info - أسفل الكارت */}
        <div className="mt-auto flex items-center justify-between gap-2 text-xs pt-2 border-t border-gray-700/40">
          <span className={`px-2.5 py-1 rounded-full font-semibold whitespace-nowrap ${
            surah.revelationType === 'Meccan' 
              ? 'bg-meccan/15 text-meccan border border-meccan/30' 
              : 'bg-medinan/15 text-medinan border border-medinan/30'
          }`}>
            {t(surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية')}
          </span>
          <span className="text-content-secondary font-medium whitespace-nowrap">
            {tVerses(surah.verses)}
          </span>
        </div>

        {/* Playing Indicator - في المنتصف فوق الفوتر بعيداً عن الرقم والقلب */}
        {isPlaying && (
          <div className="mb-2 flex justify-center" aria-hidden="true">
            <div className="px-2.5 py-1 rounded-full bg-accent/20 border border-accent/40 flex gap-0.5 items-end">
              <div className="w-0.5 h-2.5 bg-accent rounded-full animate-pulse"></div>
              <div className="w-0.5 h-4 bg-accent rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-0.5 h-3 bg-accent rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
            </div>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}

// Surahs List Component (Responsive Table)
function SurahsList({ surahs, currentSurah, playSurah, favorites, toggleFavorite, showPlaylistMenu, setShowPlaylistMenu }) {
  const { t, tVerses } = useTranslation();
  return (
    <div className="bg-surface-raised rounded-2xl overflow-hidden animate-slideUp shadow-xl border border-gray-700/50" dir="rtl">
      {/* Scrollable Container */}
      <div className="overflow-y-auto max-h-[600px] custom-scrollbar">
        <table className="w-full table-fixed md:table-auto" dir="rtl">
          {/* Fixed Header */}
          <thead className="sticky top-0 z-10 border-b border-gray-700/60 bg-surface-overlay">
            <tr className="text-content-secondary text-xs md:text-sm font-bold">
              <th className="p-3 md:p-4 w-12 md:w-16 text-center">
                <span className="text-accent">#</span>
              </th>
              <th className="p-3 md:p-4 text-right">
                <span>{t('اسم السورة')}</span>
              </th>
              <th className="p-4 hidden md:table-cell w-48" dir="ltr">
                <span className="block text-left">Name</span>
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
                className={`group border-b border-gray-800/60 hover:bg-surface-overlay/70 transition-colors cursor-pointer ${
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
