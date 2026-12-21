import { useNavigate } from 'react-router-dom';
import { Play, Trash2, ArrowRight, BookOpen, ListMusic } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import WaveAnimation from '../components/UI/WaveAnimation';
import BrandLogo from '../components/UI/BrandLogo';
import { useTranslation } from '../i18n';

export default function PlaylistDetail({ playlistId, onBack }) {
  const { t, tVerses, language } = useTranslation();
  const navigate = useNavigate();
  const playlist = usePlayerStore((state) => state.getPlaylist(playlistId));
  const removeFromPlaylist = usePlayerStore((state) => state.removeFromPlaylist);
  const playSurah = usePlayerStore((state) => state.playSurah);
  const playPlaylist = usePlayerStore((state) => state.playPlaylist);
  const currentSurah = usePlayerStore((state) => state.currentSurah);
  const isPlayingNow = usePlayerStore((state) => state.isPlaying);

  if (!playlist) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-32">
        <p className="text-content-secondary">{t('القائمة غير موجودة')}</p>
      </div>
    );
  }

  const handleRemove = (surahNumber) => {
    if (confirm(t('هل تريد إزالة هذه السورة من القائمة؟'))) {
      removeFromPlaylist(playlistId, surahNumber);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn">
      {/* Header */}
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 text-content-secondary hover:text-accent mb-6 transition-colors text-sm font-medium"
      >
        <ArrowRight size={18} className={language === 'en' ? 'rotate-180' : ''} />
        <span>{t('رجوع')}</span>
      </button>

      <div className="flex flex-col sm:flex-row sm:items-start gap-6 mb-8">
        {/* Playlist Cover — هوية مصحف ومسك */}
        <div className="w-36 h-36 sm:w-44 sm:h-44 bg-gradient-to-br from-accent/20 via-surface-overlay to-surface border border-accent/30 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg relative overflow-hidden">
          <BrandLogo
            size={120}
            className="pointer-events-none select-none absolute -bottom-6 -left-6 opacity-10"
          />
          <BookOpen size={48} className="text-accent relative z-10" />
        </div>

        {/* Playlist Info */}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-accent mb-2">{t('قائمة تشغيل')}</p>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-content mb-3 break-words">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-content-secondary mb-4 max-w-2xl">{playlist.description}</p>
          )}
          <div className="flex items-center gap-3 text-sm text-content-secondary">
            <span>{playlist.surahs.length} {t('سورة')}</span>
            <span className="text-content-muted">•</span>
            <span>{new Date(playlist.createdAt).toLocaleDateString(language === 'en' ? 'en-US' : 'ar-EG')}</span>
          </div>

          {playlist.surahs.length > 0 && (
            <button
              type="button"
              onClick={() => playPlaylist(playlistId)}
              className="mt-6 px-7 py-3 bg-accent hover:bg-accent-hover rounded-full text-on-accent font-semibold transition-colors flex items-center gap-2 shadow-glow"
            >
              <Play size={18} fill="currentColor" />
              <span>{t('تشغيل الكل')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Surahs List */}
      {playlist.surahs.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-16 px-4 bg-surface-raised border border-gray-800 rounded-2xl">
          <ListMusic size={44} className="mb-4 text-accent/70" />
          <p className="text-lg font-semibold text-content">{t('القائمة فارغة')}</p>
          <p className="text-sm text-content-secondary mt-1.5 mb-6">{t('أضف سوراً من صفحة المكتبة')}</p>
          <button
            type="button"
            onClick={() => navigate('/library')}
            className="px-6 py-2.5 bg-accent hover:bg-accent-hover text-on-accent rounded-full font-semibold text-sm transition-colors flex items-center gap-2"
          >
            <BookOpen size={16} />
            <span>{t('تصفح المكتبة')}</span>
          </button>
        </div>
      ) : (
        <div className="bg-surface-raised border border-gray-800 rounded-2xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800 bg-surface-overlay/50">
                <th className="p-3 sm:p-4 text-right text-xs sm:text-sm text-content-secondary font-semibold w-12">#</th>
                <th className="p-3 sm:p-4 text-right text-xs sm:text-sm text-content-secondary font-semibold">{t('السورة')}</th>
                <th className="p-3 sm:p-4 text-right text-xs sm:text-sm text-content-secondary font-semibold hidden sm:table-cell">{t('الآيات')}</th>
                <th className="p-3 sm:p-4 text-right text-xs sm:text-sm text-content-secondary font-semibold hidden md:table-cell">{t('النوع')}</th>
                <th className="p-3 sm:p-4 w-14"></th>
              </tr>
            </thead>
            <tbody>
              {playlist.surahs.map((surah, index) => {
                const isCurrent = currentSurah?.number === surah.number;
                const isMeccan = surah.revelationType === 'Meccan';

                return (
                  <tr
                    key={surah.number}
                    className={`group border-b border-gray-800/60 last:border-b-0 hover:bg-surface-overlay/60 transition-colors cursor-pointer ${
                      isCurrent ? 'bg-accent/10' : ''
                    }`}
                    onClick={() => playSurah(surah)}
                  >
                    <td className="p-3 sm:p-4 text-center">
                      <span className={`text-sm ${isCurrent ? 'text-accent font-bold' : 'text-content-secondary'}`}>
                        {index + 1}
                      </span>
                    </td>
                    <td className="p-3 sm:p-4">
                      <div className="flex items-center gap-3">
                        {isCurrent && isPlayingNow && (
                          <div className="text-accent flex items-center" aria-hidden="true">
                            <WaveAnimation size="sm" color="current" bars={3} />
                          </div>
                        )}
                        <div>
                          <div className={`text-base font-bold arabic-text transition-colors ${isCurrent ? 'text-accent' : 'text-content group-hover:text-accent'}`}>
                            {surah.name}
                          </div>
                          <div className="text-xs text-content-secondary">{surah.nameEn}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 sm:p-4 hidden sm:table-cell">
                      <span className="text-sm text-content-secondary">{tVerses(surah.verses)}</span>
                    </td>
                    <td className="p-3 sm:p-4 hidden md:table-cell">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                          isMeccan
                            ? 'bg-meccan/15 text-meccan border-meccan/30'
                            : 'bg-medinan/15 text-medinan border-medinan/30'
                        }`}
                      >
                        {t(isMeccan ? 'مكية' : 'مدنية')}
                      </span>
                    </td>
                    <td className="p-3 sm:p-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemove(surah.number);
                        }}
                        aria-label={t('حذف')}
                        className="p-2 hover:bg-red-500/15 rounded-lg transition-colors text-content-secondary hover:text-red-400"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
