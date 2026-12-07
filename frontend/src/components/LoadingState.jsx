import { Loader2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LoadingState({ message }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <Loader2 className="w-7 h-7 text-[#007BFF] animate-spin mb-3" strokeWidth={1.5} />
      <p className="text-sm text-slate-500 font-medium">{message || t('common.loading')}</p>
    </div>
  );
}
