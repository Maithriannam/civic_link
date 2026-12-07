import { useState } from 'react';
import { Flag, X } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useLanguage } from '../context/LanguageContext';
import AlertBanner from './AlertBanner';

const REASONS = [
  'Spam',
  'Harassment',
  'Misleading / Scam',
  'Inappropriate Content',
  'Safety Concern',
  'Other',
];

export default function ReportModal({ isOpen, onClose, targetType, targetId, title = 'Report' }) {
  const { t } = useLanguage();
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/forum/report', { targetType, targetId, reason, details });
      setSuccess('Thank you. Your report has been sent to administrators for review.');
      setDetails('');
      setTimeout(() => {
        setSuccess('');
        onClose();
      }, 1400);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card-surface w-full max-w-md p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 end-4 text-slate-400 hover:text-slate-600"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
        <div className="flex items-center gap-2.5 mb-4">
          <div className="p-2 rounded-xl bg-red-50 text-red-600">
            <Flag className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#1E293B]">{title}</h3>
            <p className="text-xs text-slate-500">Help keep CivicLink safe and respectful.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />
          <AlertBanner type="success" message={success} />

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1.5">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="input-field"
            >
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
              Additional details (optional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Explain why this content violates community guidelines..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-danger">
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
