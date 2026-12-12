import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Edit,
  Flag,
  Lock,
  Mail,
  MapPin,
  Phone,
  Trash2,
  Unlock,
  User,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import ReportModal from '../components/ReportModal';

const SERVICE_CATEGORIES = [
  'Electrician',
  'Plumber',
  'Tutor',
  'Tailor',
  'Carpenter',
  'Cleaning',
  'Repair',
  'Home assistance',
  'Other services',
];

export default function ServiceDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, tCategory, formatCurrency } = useLanguage();
  const navigate = useNavigate();

  const [service, setService] = useState(null);
  const [existingRequest, setExistingRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [message, setMessage] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [reportOpen, setReportOpen] = useState(false);

  const loadService = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/services/${id}`);
      const svc = res.data?.data?.service;
      setService(svc);
      setExistingRequest(res.data?.data?.existingRequest || null);
      if (svc) {
        setEditForm({
          title: svc.title,
          description: svc.description,
          category: svc.category,
          price: svc.price,
          isFree: svc.isFree,
          priceUnit: svc.priceUnit,
          location: svc.location,
          availability: svc.availability,
        });
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadService();
  }, [loadService]);

  const handleRequestService = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post(`/services/${id}/request`, { message, preferredDate });
      setExistingRequest(res.data?.data?.request);
      setSuccess(res.data?.message || 'Service request sent.');
      setMessage('');
      setPreferredDate('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.put(`/services/${id}`, editForm);
      setEditing(false);
      setSuccess('Service updated.');
      loadService();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this service listing?')) return;
    try {
      await api.delete(`/services/${id}`);
      navigate('/services');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;
  if (!service) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <AlertBanner type="error" message={error || 'Service not found.'} />
        <Link to="/services" className="btn-secondary mt-4">
          <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
          <span>{t('common.back')}</span>
        </Link>
      </div>
    );
  }

  const isOwnerOrAdmin =
    user && (String(service.provider?._id) === String(user._id) || user.role === 'admin');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/services" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#007BFF]">
        <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
        <span>{t('nav.services')}</span>
      </Link>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="card-surface overflow-hidden">
        {service.image && (
          <div className="h-56 sm:h-72 bg-[#F5F9FF] overflow-hidden">
            <img src={service.image} alt={service.title} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-medium text-[#007BFF] bg-[#F5F9FF] px-3 py-1 rounded-[6px]">
                {tCategory(service.category)}
              </span>
              <StatusBadge status={service.isFree ? 'Free' : 'Paid'} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">
              <bdi>{service.title}</bdi>
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-3">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                <bdi>{service.location}</bdi>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                <bdi>{service.availability}</bdi>
              </span>
            </div>
          </div>

          <div className="sm:text-end shrink-0">
            <p className="text-2xl font-semibold text-[#007BFF] tabular-nums">
              {service.isFree ? t('common.free') : formatCurrency(service.price)}
            </p>
            {!service.isFree && <p className="text-xs text-slate-500"><bdi>{service.priceUnit}</bdi></p>}
            {user && !isOwnerOrAdmin && (
              <button
                onClick={() => setReportOpen(true)}
                className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
              >
                <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t('common.report')}</span>
              </button>
            )}
          </div>
        </div>

        <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed border-t border-slate-100 pt-4">
          <bdi>{service.description}</bdi>
        </p>

        <div className="p-4 rounded-[12px] bg-[#F5F9FF] border border-slate-900/[0.06] space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1E293B]">
              <User className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
              <bdi>{service.provider?.name}</bdi>
            </div>
            {service.contactUnlocked ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-[6px]">
                <Unlock className="w-3.5 h-3.5" strokeWidth={1.5} /> {t('common.contactUnlocked')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 bg-white px-2.5 py-1 rounded-[6px] border border-slate-900/10">
                <Lock className="w-3.5 h-3.5" strokeWidth={1.5} /> {t('common.contactProtected')}
              </span>
            )}
          </div>
          {service.provider?.bio && <p className="text-xs text-slate-600"><bdi>{service.provider.bio}</bdi></p>}
          {service.contactUnlocked ? (
            <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-[#1E293B]">
              {service.provider?.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#007BFF]" strokeWidth={1.5} />
                  <bdi dir="ltr">{service.provider.phone}</bdi>
                </span>
              )}
              {service.provider?.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#007BFF]" strokeWidth={1.5} />
                  <bdi dir="ltr">{service.provider.email}</bdi>
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500">{t('services.privacyBanner')}</p>
          )}
        </div>

        {isOwnerOrAdmin && (
          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
            <button onClick={() => setEditing((v) => !v)} className="btn-secondary text-xs">
              <Edit className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{editing ? t('common.cancel') : t('common.edit')}</span>
            </button>
            <button onClick={handleDelete} className="btn-danger text-xs">
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>{t('common.delete')}</span>
            </button>
          </div>
        )}
        </div>
      </div>

      {isOwnerOrAdmin && editing && (
        <form onSubmit={handleSaveEdit} className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#1E293B]">{t('common.edit')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={editForm.title}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              className="input-field"
            />
            <select
              value={editForm.category}
              onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
              className="input-field"
            >
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{tCategory(c)}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={editForm.location}
              onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
              className="input-field"
            />
            <input
              type="text"
              required
              value={editForm.availability}
              onChange={(e) => setEditForm({ ...editForm, availability: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              min={0}
              disabled={editForm.isFree}
              value={editForm.isFree ? 0 : editForm.price}
              onChange={(e) => setEditForm({ ...editForm, price: Number(e.target.value) })}
              className="input-field"
            />
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={editForm.isFree}
                onChange={(e) => setEditForm({ ...editForm, isFree: e.target.checked })}
              />
              <span>{t('common.free')}</span>
            </label>
          </div>
          <textarea
            rows={3}
            required
            value={editForm.description}
            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            className="input-field"
          />
          <button type="submit" className="btn-primary">{t('common.save')}</button>
        </form>
      )}

      {!isOwnerOrAdmin && (
        <div className="card-surface p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-[#1E293B] mb-3">{t('services.requestService')}</h2>
          {existingRequest && ['Pending', 'Accepted'].includes(existingRequest.status) ? (
            <div className="p-4 rounded-[12px] bg-[#F5F9FF] border border-slate-900/[0.06] flex items-center justify-between gap-4 flex-wrap">
              <StatusBadge status={existingRequest.status} />
              <Link to="/requests" className="btn-secondary text-xs">{t('nav.requests')}</Link>
            </div>
          ) : !user ? (
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <p className="text-sm text-slate-600">{t('auth.loginSub')}</p>
              <Link to="/login" className="btn-primary">{t('nav.login')}</Link>
            </div>
          ) : (
            <form onSubmit={handleRequestService} className="space-y-4">
              <input
                type="text"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                placeholder="Preferred date and time"
                className="input-field"
              />
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe what you need"
                className="input-field"
              />
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? t('common.loading') : t('services.sendRequest')}
              </button>
            </form>
          )}
        </div>
      )}

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="Service"
        targetId={service._id}
        title={t('common.report')}
      />
    </div>
  );
}
