import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, MapPin, PlusCircle, Search, Shield, User, Wrench, X } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';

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

export default function Services() {
  const { user } = useAuth();
  const { t, tCategory, formatCurrency } = useLanguage();
  const [searchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    location: '',
    isFree: false,
    mine: false,
    page: 1,
  });

  const [showAddForm, setShowAddForm] = useState(searchParams.get('create') === 'true');
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: SERVICE_CATEGORIES[0],
    price: 200,
    isFree: false,
    priceUnit: 'per visit',
    location: user?.location || '',
    availability: 'Mon–Sat, 9:00 AM – 6:00 PM',
  });
  const [submitting, setSubmitting] = useState(false);

  const canCreateService = user && (user.role === 'provider' || user.role === 'admin');

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.category !== 'All') params.set('category', filters.category);
      if (filters.location) params.set('location', filters.location);
      if (filters.isFree) params.set('isFree', 'true');
      if (filters.mine) params.set('mine', 'true');
      params.set('page', String(filters.page));

      const res = await api.get(`/services?${params.toString()}`);
      setServices(res.data?.data?.services || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const handleCreateService = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await api.post('/services', form);
      setSuccess('Service listing created.');
      setShowAddForm(false);
      setForm({
        title: '',
        description: '',
        category: SERVICE_CATEGORIES[0],
        price: 200,
        isFree: false,
        priceUnit: 'per visit',
        location: user?.location || '',
        availability: 'Mon–Sat, 9:00 AM – 6:00 PM',
      });
      fetchServices();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">{t('services.title')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('services.subtitle')}</p>
        </div>
        {canCreateService && (
          <button onClick={() => setShowAddForm((prev) => !prev)} className="btn-primary">
            {showAddForm ? (
              <X className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <PlusCircle className="w-4 h-4" strokeWidth={1.5} />
            )}
            <span>{showAddForm ? t('services.closeForm') : t('services.addService')}</span>
          </button>
        )}
      </div>

      <div className="p-4 rounded-[12px] bg-white border border-slate-900/[0.08] flex items-center gap-3 text-xs sm:text-sm text-slate-600">
        <Shield className="w-4 h-4 text-[#007BFF] shrink-0" strokeWidth={1.5} />
        <span>{t('services.privacyBanner')}</span>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {canCreateService && showAddForm && (
        <form onSubmit={handleCreateService} className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#1E293B]">{t('services.addService')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Title"
              className="input-field"
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{tCategory(c)}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder={t('auth.location')}
              className="input-field"
            />
            <input
              type="text"
              required
              value={form.availability}
              onChange={(e) => setForm({ ...form, availability: e.target.value })}
              placeholder="Availability"
              className="input-field"
            />
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                disabled={form.isFree}
                value={form.isFree ? 0 : form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                className="input-field"
              />
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 shrink-0 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFree}
                  onChange={(e) => setForm({ ...form, isFree: e.target.checked })}
                />
                <span>{t('common.free')}</span>
              </label>
            </div>
          </div>
          <textarea
            rows={3}
            required
            minLength={10}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Description"
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddForm(false)} className="btn-secondary">
              {t('common.cancel')}
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? t('common.loading') : t('common.submit')}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="card-surface p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{tCategory(c)}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.isFree}
                onChange={(e) => setFilters((f) => ({ ...f, isFree: e.target.checked, page: 1 }))}
              />
              <span>{t('services.freeOnly')}</span>
            </label>
            {canCreateService && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.mine}
                  onChange={(e) => setFilters((f) => ({ ...f, mine: e.target.checked, page: 1 }))}
                />
                <span>{t('services.onlyMine')}</span>
              </label>
            )}
          </div>
          <button
            onClick={() =>
              setFilters({
                search: '',
                category: 'All',
                location: '',
                isFree: false,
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

      {loading ? (
        <LoadingState />
      ) : services.length === 0 ? (
        <EmptyState icon={Wrench} title={t('services.emptyTitle')} description={t('services.emptyDesc')} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {services.map((service) => (
              <Link
                key={service._id}
                to={`/services/${service._id}`}
                className="card-surface overflow-hidden hover:border-[#007BFF] transition-colors flex flex-col justify-between"
              >
                <div>
                  {service.image && (
                    <div className="h-44 bg-[#F5F9FF] overflow-hidden">
                      <img src={service.image} alt={service.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-5 pb-0">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-medium text-[#007BFF] bg-[#F5F9FF] px-2.5 py-1 rounded-[6px]">
                        {tCategory(service.category)}
                      </span>
                      <StatusBadge status={service.isFree ? 'Free' : 'Paid'} />
                    </div>
                    <h2 className="text-base font-semibold text-[#1E293B] mb-2">
                      <bdi>{service.title}</bdi>
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                      <bdi>{service.description}</bdi>
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-4 mt-auto border-t border-slate-100 space-y-2 text-xs text-slate-500">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#1E293B] tabular-nums">
                      {service.isFree ? t('common.free') : formatCurrency(service.price)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                      <bdi>{service.provider?.name}</bdi>
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                      <bdi>{service.location}</bdi>
                    </span>
                    <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                      <Clock className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                      <bdi>{service.availability}</bdi>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <Pagination
            meta={meta}
            onPageChange={(nextPage) => setFilters((f) => ({ ...f, page: nextPage }))}
          />
        </>
      )}
    </div>
  );
}
