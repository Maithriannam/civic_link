import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  EyeOff,
  Flag,
  HandHeart,
  Lock,
  MapPin,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import ReportModal from '../components/ReportModal';

export default function HelpSupport() {
  const { user } = useAuth();
  const { t, tCategory, tStatus, formatCurrency, formatDateLocal } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [helpRequests, setHelpRequests] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: 'All',
    location: '',
    helpType: 'All',
    status: 'All',
    mine: false,
    page: 1,
  });

  const [offerModal, setOfferModal] = useState(null);
  const [offerMessage, setOfferMessage] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [reportTarget, setReportTarget] = useState(null);

  const fetchHelp = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.category !== 'All') params.set('category', filters.category);
      if (filters.location) params.set('location', filters.location);
      if (filters.helpType !== 'All') params.set('helpType', filters.helpType);
      if (filters.status !== 'All') params.set('status', filters.status);
      if (filters.mine) params.set('mine', 'true');
      params.set('page', String(filters.page));

      const res = await api.get(`/help?${params.toString()}`);
      setHelpRequests(res.data?.data?.helpRequests || []);
      setCategories(res.data?.data?.categories || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchHelp();
  }, [fetchHelp]);

  const handleOfferSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingOffer(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post(`/help/${offerModal._id}/offer`, { message: offerMessage });
      setSuccess(res.data?.message || 'Offer sent.');
      setOfferModal(null);
      setOfferMessage('');
      fetchHelp();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this help request?')) return;
    try {
      await api.delete(`/help/${id}`);
      setSuccess('Help request deleted.');
      fetchHelp();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">{t('help.title')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('help.subtitle')}</p>
        </div>
        <Link to="/help/create" className="btn-primary shrink-0">
          <PlusCircle className="w-4 h-4" strokeWidth={1.5} />
          <span>{t('help.requestHelp')}</span>
        </Link>
      </div>

      <div className="card-surface p-5 bg-white grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[#007BFF] shrink-0 mt-0.5" strokeWidth={1.5} />
          <div className="text-xs sm:text-sm text-slate-600">
            <p className="font-semibold text-[#1E293B] mb-0.5">{t('help.privacyTitle')}</p>
            <p>{t('help.privacyBody')}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" strokeWidth={1.5} />
          <div className="text-xs sm:text-sm text-slate-600">
            <p className="font-semibold text-[#1E293B] mb-0.5">{t('help.safetyTitle')}</p>
            <p>{t('help.safetyBody')}</p>
          </div>
        </div>
      </div>

      <div className="card-surface p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-3" strokeWidth={1.5} />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              placeholder={t('common.searchPlaceholder')}
              className="input-field ps-9"
            />
          </div>
          <input
            type="text"
            value={filters.location}
            onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value, page: 1 }))}
            placeholder={t('common.filterLocation')}
            className="input-field"
          />
          <select
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="All">{t('common.allCategories')}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{tCategory(cat)}</option>
            ))}
          </select>
          <select
            value={filters.helpType}
            onChange={(e) => setFilters((f) => ({ ...f, helpType: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="All">{t('help.freeAndPaid')}</option>
            <option value="free">{t('help.freeHelp')}</option>
            <option value="paid">{t('help.paidHelp')}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-4">
            <select
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
              className="rounded-[8px] border border-slate-900/10 px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="All">{t('common.allStatuses')}</option>
              <option value="Pending">{tStatus('Pending')}</option>
              <option value="Accepted">{tStatus('Accepted')}</option>
              <option value="Completed">{tStatus('Completed')}</option>
            </select>
            {user && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.mine}
                  onChange={(e) => setFilters((f) => ({ ...f, mine: e.target.checked, page: 1 }))}
                />
                <span>{t('help.onlyMine')}</span>
              </label>
            )}
          </div>
          <button
            onClick={() =>
              setFilters({
                search: '',
                category: 'All',
                location: '',
                helpType: 'All',
                status: 'All',
                mine: false,
                page: 1,
              })
            }
            className="font-medium text-[#007BFF] hover:underline"
          >
            {t('common.resetFilters')}
          </button>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? (
        <LoadingState />
      ) : helpRequests.length === 0 ? (
        <EmptyState
          icon={HandHeart}
          title={t('help.title')}
          description={t('help.subtitle')}
          action={<Link to="/help/create" className="btn-primary">{t('help.requestHelp')}</Link>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {helpRequests.map((item) => {
              const isOwner = user && item.requester?._id && String(item.requester._id) === String(user._id);
              const isOpen = item.status === 'Pending';

              return (
                <div key={item._id} className="card-surface overflow-hidden flex flex-col justify-between">
                  <div>
                    {item.image && (
                      <div className="h-44 bg-[#F5F9FF] overflow-hidden">
                        <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-6 pb-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-[#007BFF] bg-[#F5F9FF] px-2.5 py-1 rounded-[6px]">
                            {tCategory(item.category)}
                          </span>
                          <StatusBadge status={item.helpType === 'free' ? 'Free' : 'Paid'} />
                          {item.urgency === 'Urgent' && (
                            <span className="text-xs font-medium px-2 py-0.5 rounded-[6px] bg-red-50 text-red-700 border border-red-200">
                              Urgent
                            </span>
                          )}
                        </div>
                        <StatusBadge status={item.status} />
                      </div>

                      <h2 className="text-base font-semibold text-[#1E293B] mb-2">
                        <bdi>{item.title}</bdi>
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed mb-3">
                        <bdi>{item.description}</bdi>
                      </p>

                      {item.helpType === 'paid' && item.budget > 0 && (
                        <p className="text-sm font-semibold text-[#007BFF] tabular-nums">
                          {formatCurrency(item.budget)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                        <bdi>{item.location}</bdi>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {item.isAnonymous ? (
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                        ) : (
                          <User className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                        )}
                        <bdi>{item.isAnonymous ? t('common.anonymousMember') : item.requester?.name}</bdi>
                      </span>
                      <span className="tabular-nums">{formatDateLocal(item.createdAt)}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {!isOwner && isOpen && (
                        <button
                          onClick={() => {
                            if (!user) return navigate('/login');
                            setOfferModal(item);
                            setOfferMessage('');
                          }}
                          className="btn-primary text-xs px-4 py-2"
                        >
                          <HandHeart className="w-4 h-4" strokeWidth={1.5} />
                          <span>{item.helpType === 'free' ? t('help.volunteerBtn') : t('help.offerBtn')}</span>
                        </button>
                      )}

                      {isOwner && (
                        <div className="flex items-center gap-2">
                          <Link to="/requests" className="btn-secondary text-xs px-3 py-1.5">
                            {t('dashboard.manageRequests')}
                          </Link>
                          <Link to={`/help/${item._id}/edit`} className="btn-secondary text-xs px-3 py-1.5">
                            {t('common.edit')}
                          </Link>
                          <button
                            onClick={() => handleDelete(item._id)}
                            className="btn-danger text-xs px-3 py-1.5"
                          >
                            {t('common.delete')}
                          </button>
                        </div>
                      )}

                      {user && !isOwner && (
                        <button
                          onClick={() => setReportTarget(item._id)}
                          className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-600"
                        >
                          <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{t('common.report')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination
            meta={meta}
            onPageChange={(nextPage) => setFilters((f) => ({ ...f, page: nextPage }))}
          />
        </>
      )}

      {offerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-surface w-full max-w-md p-6 relative">
            <button
              onClick={() => setOfferModal(null)}
              className="absolute top-4 end-4 text-slate-400 hover:text-slate-600"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <h3 className="text-lg font-semibold text-[#1E293B] mb-1">
              {offerModal.helpType === 'free' ? t('help.volunteerBtn') : t('help.offerBtn')}
            </h3>
            <p className="text-xs text-slate-500 mb-4"><bdi>{offerModal.title}</bdi></p>

            <form onSubmit={handleOfferSubmit} className="space-y-4">
              <div className="p-3 rounded-[10px] bg-[#F5F9FF] text-xs text-slate-600 flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#007BFF] shrink-0" strokeWidth={1.5} />
                <span>{t('common.privacyShort')}</span>
              </div>
              <textarea
                rows={3}
                required
                value={offerMessage}
                onChange={(e) => setOfferMessage(e.target.value)}
                placeholder="How you can assist"
                className="input-field"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOfferModal(null)} className="btn-secondary">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={submittingOffer} className="btn-primary">
                  {submittingOffer ? t('common.loading') : t('common.submit')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ReportModal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="HelpRequest"
        targetId={reportTarget}
        title={t('common.report')}
      />
    </div>
  );
}
