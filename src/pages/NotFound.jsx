import { useNavigate } from 'react-router-dom';
import { Home, BookOpen } from 'lucide-react';
import BrandLogo from '../components/UI/BrandLogo';
import { useTranslation } from '../i18n';

export default function NotFound() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center flex flex-col items-center">
      <div className="w-20 h-20 rounded-2xl bg-accent/15 border border-accent/30 flex items-center justify-center mb-6">
        <BrandLogo size={46} />
      </div>

      <p className="text-sm font-semibold text-accent tracking-wider mb-2" dir="ltr">
        404
      </p>
      <h1 className="text-2xl sm:text-3xl font-bold text-content mb-3">
        {t('الصفحة غير موجودة')}
      </h1>
      <p className="text-sm sm:text-base text-content-secondary leading-relaxed mb-8">
        {t('الرابط الذي فتحته غير متاح أو ربما تم نقله. يمكنك العودة للرئيسية أو تصفح مكتبة السور.')}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="bg-accent text-on-accent hover:bg-accent-hover font-semibold px-6 py-3 min-h-[44px] rounded-full flex items-center gap-2 transition-colors"
        >
          <Home size={18} aria-hidden="true" />
          <span>{t('العودة للرئيسية')}</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/library')}
          className="bg-surface-raised border border-gray-700 hover:border-accent/45 text-content font-medium px-6 py-3 min-h-[44px] rounded-full flex items-center gap-2 transition-colors"
        >
          <BookOpen size={18} aria-hidden="true" />
          <span>{t('تصفح المكتبة')}</span>
        </button>
      </div>
    </div>
  );
}
