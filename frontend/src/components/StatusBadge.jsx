import { useLanguage } from '../context/LanguageContext';

const STATUS_STYLES = {
  Open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'In Progress': 'bg-blue-50 text-[#007BFF] border-blue-200',
  Completed: 'bg-slate-100 text-slate-700 border-slate-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Reviewed: 'bg-blue-50 text-[#007BFF] border-blue-200',
  ActionTaken: 'bg-slate-100 text-slate-700 border-slate-200',
  Dismissed: 'bg-slate-100 text-slate-600 border-slate-200',
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Unavailable: 'bg-slate-100 text-slate-600 border-slate-200',
  Free: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Paid: 'bg-blue-50 text-[#007BFF] border-blue-200',
};

export default function StatusBadge({ status, className = '' }) {
  const { tStatus } = useLanguage();
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-medium border ${style} ${className}`}
    >
      {tStatus(status)}
    </span>
  );
}
