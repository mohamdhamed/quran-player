import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, Plus, Trash2, ListMusic, X, BookOpen } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import PlaylistDetail from './PlaylistDetail';
import BrandLogo from '../components/UI/BrandLogo';
import { useTranslation } from '../i18n';

export default function Playlists() {
  const { t } = useTranslation();
  const playlists = usePlayerStore((state) => state.playlists);
  const createPlaylist = usePlayerStore((state) => state.createPlaylist);
  const deletePlaylist = usePlayerStore((state) => state.deletePlaylist);
  const playPlaylist = usePlayerStore((state) => state.playPlaylist);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);

  if (selectedPlaylistId) {
    return <PlaylistDetail playlistId={selectedPlaylistId} onBack={() => setSelectedPlaylistId(null)} />;
  }

  const handleCreatePlaylist = () => {
    if (newPlaylistName.trim()) {
      createPlaylist(newPlaylistName, newPlaylistDesc);
      setNewPlaylistName('');
      setNewPlaylistDesc('');
      setShowCreateModal(false);
    }
  };

  const handleDeletePlaylist = (playlistId) => {
    if (confirm(t('هل أنت متأكد من حذف هذه القائمة؟'))) {
      deletePlaylist(playlistId);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-32 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="min-w-0">
          <h1 className="text-3xl md:text-4xl font-bold text-content mb-1.5">{t('قوائم التشغيل')}</h1>
          <p className="text-sm sm:text-base text-content-secondary">{t('أنشئ قوائم تشغيل مخصصة لسورك المفضلة')}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-accent hover:bg-accent-hover rounded-full text-on-accent font-semibold text-sm transition-colors whitespace-nowrap flex-shrink-0 shadow-sm"
        >
          <Plus size={18} />
          <span>{t('قائمة جديدة')}</span>
        </button>
      </div>

      {/* Playlists Grid */}
      {playlists.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-20 px-4 animate-fadeIn">
          <div className="w-20 h-20 rounded-2xl bg-surface-raised border border-accent/25 flex items-center justify-center mb-5">
            <ListMusic size={34} className="text-accent" />
          </div>
          <h3 className="text-xl font-bold mb-2 text-content">{t('لا توجد قوائم تشغيل')}</h3>
          <p className="text-content-secondary mb-6 max-w-sm">{t('أنشئ قائمة تشغيل جديدة للبدء')}</p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-accent hover:bg-accent-hover rounded-full text-on-accent font-semibold transition-colors flex items-center gap-2"
          >
            <Plus size={18} />
            <span>{t('إنشاء قائمة تشغيل')}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {playlists.map((playlist) => (
            <div
              key={playlist.id}
              onClick={() => setSelectedPlaylistId(playlist.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedPlaylistId(playlist.id);
                }
              }}
              className="group bg-surface-raised border border-gray-800 hover:border-accent/45 hover:bg-surface-overlay/60 rounded-2xl p-4 transition-all duration-200 cursor-pointer flex flex-col"
            >
              {/* Playlist Cover — هوية مصحف ومسك */}
              <div className="relative mb-4">
                <div className="aspect-[4/3] sm:aspect-square bg-gradient-to-br from-accent/20 via-surface-overlay to-surface border border-accent/25 rounded-xl flex items-center justify-center overflow-hidden relative">
                  <BrandLogo
                    size={120}
                    className="pointer-events-none select-none absolute -bottom-6 -left-6 opacity-10"
                  />
                  <BookOpen size={42} className="text-accent relative z-10" />
                </div>

                {/* Play Button */}
                {playlist.surahs.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playPlaylist(playlist.id);
                    }}
                    aria-label={`${t('تشغيل الكل')} - ${playlist.name}`}
                    className="absolute bottom-3 left-3 w-11 h-11 bg-accent hover:bg-accent-hover text-on-accent rounded-full flex items-center justify-center shadow-lg transition-all sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Play size={18} fill="currentColor" className="ms-0.5" />
                  </button>
                )}
              </div>

              {/* Playlist Info */}
              <h3 className="text-lg font-bold text-content group-hover:text-accent transition-colors mb-1 truncate">
                {playlist.name}
              </h3>
              {playlist.description && (
                <p className="text-sm text-content-secondary mb-3 line-clamp-2">{playlist.description}</p>
              )}

              <div className="flex items-center gap-2 text-xs text-content-secondary mt-auto pt-2 mb-3">
                <ListMusic size={14} className="text-accent" />
                <span>{playlist.surahs.length} {t('سورة')}</span>
              </div>

              {/* Actions */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeletePlaylist(playlist.id);
                }}
                className="w-full px-3 py-2 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 rounded-xl text-red-400 text-sm font-medium transition-colors flex items-center justify-center gap-1.5"
              >
                <Trash2 size={14} />
                <span>{t('حذف')}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Playlist Modal — Portal فوق كل الطبقات بما فيها PlayerBar */}
      {showCreateModal && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-fadeIn"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-playlist-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-surface-raised border border-gray-700/70 rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl animate-slideUp"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 id="create-playlist-title" className="text-2xl font-bold text-content">
                {t('قائمة تشغيل جديدة')}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label={t('إغلاق')}
                className="p-1.5 rounded-lg text-content-secondary hover:text-content hover:bg-surface-overlay transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-content mb-2">{t('اسم القائمة')}</label>
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreatePlaylist()}
                  placeholder={t('مثال: سور الصباح')}
                  className="w-full px-4 py-3 bg-surface-overlay border border-gray-700/60 rounded-xl text-content placeholder-content-muted focus:outline-none focus:border-accent"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-content mb-2">{t('الوصف (اختياري)')}</label>
                <textarea
                  value={newPlaylistDesc}
                  onChange={(e) => setNewPlaylistDesc(e.target.value)}
                  placeholder={t('أضف وصفاً للقائمة...')}
                  rows={3}
                  className="w-full px-4 py-3 bg-surface-overlay border border-gray-700/60 rounded-xl text-content placeholder-content-muted focus:outline-none focus:border-accent resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleCreatePlaylist}
                  disabled={!newPlaylistName.trim()}
                  className="flex-1 px-6 py-3 bg-accent hover:bg-accent-hover disabled:bg-surface-overlay disabled:text-content-muted disabled:cursor-not-allowed rounded-full text-on-accent font-semibold transition-colors"
                >
                  {t('إنشاء')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-6 py-3 bg-surface-overlay hover:bg-gray-700/70 rounded-full text-content font-semibold transition-colors"
                >
                  {t('إلغاء')}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
