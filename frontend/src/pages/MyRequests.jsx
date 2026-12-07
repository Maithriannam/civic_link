import { useCallback, useEffect, useState } from 'react';
import { Check, Clock, Inbox, Lock, Mail, Phone, Unlock, X } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';

export default function MyRequests() {
  const { t, tStatus, formatNumber, formatCurrency, formatDateLocal } = useLanguage();
  const [tab, setTab] = useState('received');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sent, setSent] = useState([]);
  const [received, setReceived] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const res = await api.get(`/requests?${params.toString()}`);
      setSent(res.data?.data?.sent || []);
      setReceived(res.data?.data?.received || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleStatusChange = async (requestId, status) => {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/requests/${requestId}/status`, { status });
      setSuccess(`Request marked as ${status}.`);
      fetchRequests();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const activeList = tab === 'received' ? received : sent;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">{t('requests.title')}</h1>
        <p className="text-sm text-slate-600 mt-1">{t('requests.subtitle')}</p>
      </div>

      <div className="card-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('received')}
            className={`px-4 py-2 rounded-[10px] text-sm font-medium tabular-nums transition-colors ${
              tab === 'received'
                ? 'bg-[#007BFF] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t('requests.received')} ({formatNumber(received.length)})
          </button>
          <button
            onClick={() => setTab('sent')}
            className={`px-4 py-2 rounded-[10px] text-sm font-medium tabular-nums transition-colors ${
              tab === 'sent'
                ? 'bg-[#007BFF] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t('requests.createdByMe')} ({formatNumber(sent.length)})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input-field w-auto py-2"
          >
            <option value="all">{t('requests.allTypes')}</option>
            <option value="service">{t('nav.services')}</option>
            <option value="product">{t('nav.products')}</option>
            <option value="help">{t('nav.help')}</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-auto py-2"
          >
            <option value="all">{t('common.allStatuses')}</option>
            <option value="Pending">{tStatus('Pending')}</option>
            <option value="Accepted">{tStatus('Accepted')}</option>
            <option value="Rejected">{tStatus('Rejected')}</option>
            <option value="Completed">{tStatus('Completed')}</option>
          </select>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? (
        <LoadingState />
      ) : activeList.length === 0 ? (
        <EmptyState icon={Inbox} title={t('requests.title')} description={t('requests.subtitle')} />
      ) : (
        <div className="space-y-4">
          {activeList.map((reqItem) => {
            const targetTitle =
              reqItem.service?.title ||
              reqItem.product?.name ||
              reqItem.helpRequest?.title ||
              t('nav.requests');
            const counterpart = tab === 'received' ? reqItem.fromUser : reqItem.toUser;

            return (
              <div key={reqItem._id} className="card-surface p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="text-xs font-medium px-2.5 py-0.5 rounded-[6px] bg-[#F5F9FF] text-[#007BFF]">
                        {reqItem.requestType}
                      </span>
                      <StatusBadge status={reqItem.status} />
                      {reqItem.contactUnlocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-[6px]">
                          <Unlock className="w-3 h-3" strokeWidth={1.5} /> {t('common.contactUnlocked')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-[6px]">
                          <Lock className="w-3 h-3" strokeWidth={1.5} /> {t('common.contactProtected')}
                        </span>
                      )}
                    </div>
                    <h2 className="text-base font-semibold text-[#1E293B]">
                      <bdi>{targetTitle}</bdi>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-semibold text-[#1E293B]"><bdi>{counterpart?.name}</bdi></span>
                      {counterpart?.location ? <> · <bdi>{counterpart.location}</bdi></> : null} ·{' '}
                      <span className="tabular-nums">{formatDateLocal(reqItem.createdAt)}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    {tab === 'received' && reqItem.status === 'Pending' && (
                      <>
                        <button
                          onClick={() => handleStatusChange(reqItem._id, 'Accepted')}
                          className="btn-primary px-3.5 py-1.5 text-xs"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{t('common.accept')}</span>
                        </button>
                        <button
                          onClick={() => handleStatusChange(reqItem._id, 'Rejected')}
                          className="btn-danger px-3.5 py-1.5 text-xs"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{t('common.reject')}</span>
                        </button>
                      </>
                    )}

                    {reqItem.status === 'Accepted' &&
                      (tab === 'received' || reqItem.requestType === 'help') && (
                        <button
                          onClick={() => handleStatusChange(reqItem._id, 'Completed')}
                          className="btn-secondary px-3.5 py-1.5 text-xs"
                        >
                          {t('common.markCompleted')}
                        </button>
                      )}
                  </div>
                </div>

                <div className="p-3.5 rounded-[10px] bg-slate-50 text-sm text-slate-700">
                  <bdi>&ldquo;{reqItem.message}&rdquo;</bdi>
                  {reqItem.preferredDate && (
                    <p className="text-xs text-slate-500 mt-1"><bdi>{reqItem.preferredDate}</bdi></p>
                  )}
                  {reqItem.offeredAmount !== null && reqItem.offeredAmount !== undefined && (
                    <p className="text-xs text-[#007BFF] font-medium mt-1 tabular-nums">
                      {formatCurrency(reqItem.offeredAmount)}
                    </p>
                  )}
                </div>

                {reqItem.contactUnlocked && counterpart && (
                  <div className="p-3.5 rounded-[10px] bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center gap-4 text-xs font-medium text-emerald-900">
                    <span className="font-semibold">{t('requests.unlockedDetails')}:</span>
                    {counterpart.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <bdi dir="ltr">{counterpart.phone}</bdi>
                      </span>
                    )}
                    {counterpart.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <bdi dir="ltr">{counterpart.email}</bdi>
                      </span>
                    )}
                  </div>
                )}

                {reqItem.statusHistory?.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {reqItem.statusHistory.map((h, i) => (
                        <span key={i} className="text-[11px] px-2.5 py-1 rounded-[6px] bg-[#F5F9FF] text-slate-700 tabular-nums">
                          <strong>{tStatus(h.status)}</strong> · {formatDateLocal(h.changedAt)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
