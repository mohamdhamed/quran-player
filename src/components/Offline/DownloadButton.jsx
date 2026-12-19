import { Download, CheckCircle2, X } from 'lucide-react';
import PropTypes from 'prop-types';
import { usePlayerStore } from '../../store/playerStore';
import { useOfflineStore } from '../../store/offlineStore';
import { makeOfflineKey } from '../../services/offlineStorage';
import { useTranslation } from '../../i18n';

/**
 * زرار تحميل سورة للاستماع بدون إنترنت (للقارئ المختار حالياً)
 * - غير محمّلة: أيقونة تحميل
 * - جاري التحميل: نسبة التقدم + ضغط للإلغاء
 * - محمّلة: علامة صح خضراء ثابتة + ضغط للحذف
 */
export default function DownloadButton({ surahNumber, reciterId: reciterOverride, alwaysVisible = false }) {
  const { t } = useTranslation();
  const currentReciter = usePlayerStore((state) => state.currentReciter);
  const reciterId = reciterOverride || currentReciter;
  const key = makeOfflineKey(reciterId, surahNumber);

  const isDownloaded = useOfflineStore((state) => Boolean(state.downloaded[key]));
  const progress = useOfflineStore((state) => state.activeDownloads[key]);
  const downloadSurah = useOfflineStore((state) => state.downloadSurah);
  const cancelDownload = useOfflineStore((state) => state.cancelDownload);
  const removeDownload = useOfflineStore((state) => state.removeDownload);

  const isDownloading = progress !== undefined;

  const handleClick = (e) => {
    e.stopPropagation();
    if (isDownloading) {
      cancelDownload(reciterId, surahNumber);
    } else if (isDownloaded) {
      removeDownload(reciterId, surahNumber);
    } else {
      downloadSurah(reciterId, surahNumber);
    }
  };

  if (isDownloading) {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="px-2.5 py-1.5 rounded-lg bg-spotify-green/20 border border-spotify-green/40 text-spotify-green text-xs font-bold flex items-center gap-1.5 hover:bg-red-500/20 hover:border-red-500/40 hover:text-red-400 transition-all"
        title={t('إلغاء التحميل')}
        aria-label={t('إلغاء التحميل')}
      >
        <span>{progress}%</span>
        <X size={14} />
      </button>
    );
  }

  if (isDownloaded) {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="p-2.5 rounded-lg bg-spotify-green/15 hover:bg-red-500/20 text-spotify-green hover:text-red-400 border border-spotify-green/30 hover:border-red-500/30 transition-all"
        title={t('محفوظة بدون نت - اضغط للحذف')}
        aria-label={t('محفوظة بدون نت - اضغط للحذف')}
      >
        <CheckCircle2 size={18} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`p-2.5 hover:bg-spotify-green/20 rounded-lg transition-all backdrop-blur-sm border border-transparent hover:border-spotify-green/30 ${
        alwaysVisible ? 'opacity-100' : 'opacity-100 md:opacity-0 md:group-hover:opacity-100'
      }`}
      title={t('تحميل للاستماع بدون نت')}
      aria-label={t('تحميل للاستماع بدون نت')}
    >
      <Download size={18} className="text-gray-400 hover:text-spotify-green transition-colors" />
    </button>
  );
}

DownloadButton.propTypes = {
  surahNumber: PropTypes.number.isRequired,
  reciterId: PropTypes.string,
  alwaysVisible: PropTypes.bool
};
