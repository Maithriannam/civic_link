import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Pagination({ meta, onPageChange }) {
  const { t, formatNumber } = useLanguage();
  if (!meta || meta.totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between pt-6">
      <p className="text-xs text-slate-500 tabular-nums">
        {formatNumber(meta.page)} / {formatNumber(meta.totalPages)} ({formatNumber(meta.total)})
      </p>
      <div className="flex items-center gap-2">
        <button
          disabled={!meta.hasPrevPage}
          onClick={() => onPageChange(meta.page - 1)}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          <ChevronLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
          <span>{t('common.previous')}</span>
        </button>
        <button
          disabled={!meta.hasNextPage}
          onClick={() => onPageChange(meta.page + 1)}
          className="btn-secondary px-3 py-1.5 text-xs"
        >
          <span>{t('common.next')}</span>
          <ChevronRight className="w-4 h-4 icon-directional" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
