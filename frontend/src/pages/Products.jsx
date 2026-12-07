import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, PlusCircle, Search, ShoppingBag, User } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';

export default function Products() {
  const { user } = useAuth();
  const { t, tCategory, formatCurrency } = useLanguage();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    location: '',
    availableOnly: true,
    mine: searchParams.get('mine') === 'true',
    page: 1,
  });

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.category !== 'All') params.set('category', filters.category);
      if (filters.location) params.set('location', filters.location);
      if (filters.availableOnly) params.set('availableOnly', 'true');
      if (filters.mine) params.set('mine', 'true');
      params.set('page', String(filters.page));

      const res = await api.get(`/products?${params.toString()}`);
      setProducts(res.data?.data?.products || []);
      setCategories(res.data?.data?.categories || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">{t('products.title')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('products.subtitle')}</p>
        </div>
        <Link to="/products/add" className="btn-primary">
          <PlusCircle className="w-4 h-4" strokeWidth={1.5} />
          <span>{t('products.addProduct')}</span>
        </Link>
      </div>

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
            {categories.map((cat) => (
              <option key={cat} value={cat}>{tCategory(cat)}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.availableOnly}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, availableOnly: e.target.checked, page: 1 }))
                }
              />
              <span>{t('products.availableOnly')}</span>
            </label>
            {user && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.mine}
                  onChange={(e) => setFilters((f) => ({ ...f, mine: e.target.checked, page: 1 }))}
                />
                <span>{t('products.onlyMine')}</span>
              </label>
            )}
          </div>
          <button
            onClick={() =>
              setFilters({
                search: '',
                category: 'All',
                location: '',
                availableOnly: true,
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

      {loading ? (
        <LoadingState />
      ) : products.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={t('products.emptyTitle')}
          description={t('products.emptyDesc')}
          action={<Link to="/products/add" className="btn-primary">{t('products.addProduct')}</Link>}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((product) => (
              <Link
                key={product._id}
                to={`/products/${product._id}`}
                className="card-surface overflow-hidden hover:border-[#007BFF] transition-colors flex flex-col"
              >
                <div className="h-48 bg-[#F5F9FF] flex items-center justify-center overflow-hidden">
                  {product.image ? (
                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                  ) : (
                    <ShoppingBag className="w-10 h-10 text-blue-300" strokeWidth={1.5} />
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-medium text-[#007BFF]">{tCategory(product.category)}</span>
                      <StatusBadge status={product.isAvailable ? 'Available' : 'Unavailable'} />
                    </div>
                    <h2 className="text-base font-semibold text-[#1E293B] mb-1.5">
                      <bdi>{product.name}</bdi>
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-2 mb-4">
                      <bdi>{product.description}</bdi>
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-semibold text-[#1E293B] tabular-nums">
                        {formatCurrency(product.price)}
                      </span>
                      <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                        <bdi>{product.seller?.name}</bdi>
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                      <bdi>{product.location}</bdi>
                    </p>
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
