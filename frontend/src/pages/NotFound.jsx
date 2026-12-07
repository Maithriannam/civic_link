import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function NotFound() {
  const { t, formatNumber } = useLanguage();

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 py-16">
      <div className="card-surface max-w-md w-full p-10 text-center">
        <p className="text-5xl font-semibold text-[#007BFF] tabular-nums mb-3">
          {formatNumber(404)}
        </p>
        <h1 className="text-2xl font-semibold text-[#1E293B] mb-2">Page not found</h1>
        <p className="text-sm text-slate-500 mb-6">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link to="/" className="btn-primary">
          <Home className="w-4 h-4" strokeWidth={1.5} />
          <span>{t('common.back')}</span>
        </Link>
      </div>
    </div>
  );
}
