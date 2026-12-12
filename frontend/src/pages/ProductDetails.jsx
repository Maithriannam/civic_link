import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  Flag,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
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

export default function ProductDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, tCategory, tStatus, formatCurrency } = useLanguage();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [existingRequest, setExistingRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [message, setMessage] = useState('');
  const [offeredAmount, setOfferedAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/products/${id}`);
      const prd = res.data?.data?.product;
      setProduct(prd);
      setExistingRequest(res.data?.data?.existingRequest || null);
      if (prd) setOfferedAmount(String(prd.price));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleContactSeller = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post(`/products/${id}/contact`, { message, offeredAmount });
      setExistingRequest(res.data?.data?.request);
      setSuccess(res.data?.message || 'Inquiry sent.');
      setMessage('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAvailability = async () => {
    try {
      const res = await api.put(`/products/${id}`, { isAvailable: !product.isAvailable });
      setProduct(res.data?.data?.product);
      setSuccess('Availability updated.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      navigate('/products');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;
  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <AlertBanner type="error" message={error || 'Product not found.'} />
        <Link to="/products" className="btn-secondary mt-4">
          <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
          <span>{t('common.back')}</span>
        </Link>
      </div>
    );
  }

  const isOwnerOrAdmin =
    user && (String(product.seller?._id) === String(user._id) || user.role === 'admin');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#007BFF]">
        <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
        <span>{t('nav.products')}</span>
      </Link>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="card-surface overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <div className="bg-[#F5F9FF] flex items-center justify-center min-h-[280px] overflow-hidden">
          {product.image ? (
            <img src={product.image} alt={product.name} className="w-full h-full min-h-[280px] max-h-[420px] object-cover" />
          ) : (
            <ShoppingBag className="w-12 h-12 text-blue-300" strokeWidth={1.5} />
          )}
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#007BFF] bg-[#F5F9FF] px-3 py-1 rounded-[6px]">
                {tCategory(product.category)}
              </span>
              <StatusBadge status={product.isAvailable ? 'Available' : 'Unavailable'} />
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">
              <bdi>{product.name}</bdi>
            </h1>
            <p className="text-2xl font-semibold text-[#007BFF] tabular-nums">
              {formatCurrency(product.price)}
            </p>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
              <bdi>{product.description}</bdi>
            </p>

            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
              <bdi>{product.location}</bdi>
            </div>

            <div className="p-4 rounded-[12px] bg-[#F5F9FF] border border-slate-900/[0.06] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#1E293B] inline-flex items-center gap-1.5">
                  <User className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
                  <bdi>{product.seller?.name}</bdi>
                </span>
                {product.contactUnlocked ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-[6px]">
                    <Unlock className="w-3 h-3" strokeWidth={1.5} /> {t('common.contactUnlocked')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 bg-white px-2 py-0.5 rounded-[6px] border border-slate-900/10">
                    <Lock className="w-3 h-3" strokeWidth={1.5} /> {t('common.contactProtected')}
                  </span>
                )}
              </div>
              {product.contactUnlocked ? (
                <div className="flex flex-wrap gap-3 text-xs font-medium text-[#1E293B]">
                  {product.seller?.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#007BFF]" strokeWidth={1.5} />
                      <bdi dir="ltr">{product.seller.phone}</bdi>
                    </span>
                  )}
                  {product.seller?.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-[#007BFF]" strokeWidth={1.5} />
                      <bdi dir="ltr">{product.seller.email}</bdi>
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500">{t('common.privacyShort')}</p>
              )}
            </div>
          </div>

          {isOwnerOrAdmin ? (
            <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
              <button onClick={handleToggleAvailability} className="btn-secondary text-xs">
                {product.isAvailable ? 'Mark unavailable' : 'Mark available'}
              </button>
              <Link to={`/products/${product._id}/edit`} className="btn-secondary text-xs">
                <Edit className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t('common.edit')}</span>
              </Link>
              <button onClick={handleDelete} className="btn-danger text-xs">
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t('common.delete')}</span>
              </button>
            </div>
          ) : (
            user && (
              <button
                onClick={() => setReportOpen(true)}
                className="self-start inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
              >
                <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t('common.report')}</span>
              </button>
            )
          )}
        </div>
      </div>

      {!isOwnerOrAdmin && (
        <div className="card-surface p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-[#1E293B] mb-3">{t('products.contactSeller')}</h2>
          {existingRequest && ['Pending', 'Accepted'].includes(existingRequest.status) ? (
            <div className="p-4 rounded-[12px] bg-[#F5F9FF] border border-slate-900/[0.06] flex items-center justify-between flex-wrap gap-3">
              <StatusBadge status={existingRequest.status} />
              <Link to="/requests" className="btn-secondary text-xs">{t('nav.requests')}</Link>
            </div>
          ) : !product.isAvailable ? (
            <p className="text-sm text-slate-500">{tStatus('Unavailable')}</p>
          ) : !user ? (
            <div className="flex items-center justify-between flex-wrap gap-3">
              <p className="text-sm text-slate-600">{t('auth.loginSub')}</p>
              <Link to="/login" className="btn-primary">{t('nav.login')}</Link>
            </div>
          ) : (
            <form onSubmit={handleContactSeller} className="space-y-4">
              <input
                type="number"
                min={0}
                value={offeredAmount}
                onChange={(e) => setOfferedAmount(e.target.value)}
                className="input-field max-w-xs tabular-nums"
              />
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Message to seller"
                className="input-field"
              />
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? t('common.loading') : t('products.sendInquiry')}
              </button>
            </form>
          )}
        </div>
      )}

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="Product"
        targetId={product._id}
        title={t('common.report')}
      />
    </div>
  );
}
