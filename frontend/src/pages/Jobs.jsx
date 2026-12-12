import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Archive, Briefcase, Calendar, MapPin, PlusCircle, Search, User } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';

export default function Jobs() {
  const { user } = useAuth();
  const { t, tCategory, tStatus, formatDateLocal } = useLanguage();
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: 'All',
    location: '',
    status: 'All',
    includeArchived: false,
    mine: searchParams.get('mine') === 'true',
    page: 1,
  });

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.category !== 'All') params.set('category', filters.category);
      if (filters.location) params.set('location', filters.location);
      if (filters.status !== 'All') params.set('status', filters.status);
      if (filters.includeArchived) params.set('includeArchived', 'true');
      if (filters.mine) params.set('mine', 'true');
      params.set('page', String(filters.page));

      const res = await api.get(`/jobs?${params.toString()}`);
      setJobs(res.data?.data?.jobs || []);
      setCategories(res.data?.data?.categories || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">{t('jobs.title')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('jobs.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user && (
            <Link to="/applications" className="btn-secondary">
              {t('nav.applications')}
            </Link>
          )}
          <Link to="/jobs/create" className="btn-primary">
            <PlusCircle className="w-4 h-4" strokeWidth={1.5} />
            <span>{t('jobs.postJob')}</span>
          </Link>
        </div>
      </div>

      {/* Filters */}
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
              <option key={cat} value={cat}>
                {tCategory(cat)}
              </option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
            className="input-field"
          >
            <option value="All">{t('common.allStatuses')}</option>
            <option value="Open">{tStatus('Open')}</option>
            <option value="In Progress">{tStatus('In Progress')}</option>
            <option value="Completed">{tStatus('Completed')}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.includeArchived}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, includeArchived: e.target.checked, page: 1 }))
                }
                className="rounded border-slate-300 text-[#007BFF]"
              />
              <span>{t('jobs.includeArchived')}</span>
            </label>
            {user && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.mine}
                  onChange={(e) => setFilters((f) => ({ ...f, mine: e.target.checked, page: 1 }))}
                  className="rounded border-slate-300 text-[#007BFF]"
                />
                <span>{t('jobs.onlyMine')}</span>
              </label>
            )}
          </div>
          <button
            onClick={() =>
              setFilters({
                search: '',
                category: 'All',
                location: '',
                status: 'All',
                includeArchived: false,
                mine: false,
                page: 1,
              })
            }
            className="text-xs font-medium text-[#007BFF] hover:underline"
          >
            {t('common.resetFilters')}
          </button>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingState />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={t('jobs.emptyTitle')}
          description={t('jobs.emptyDesc')}
          action={
            <Link to="/jobs/create" className="btn-primary">
              {t('jobs.postJob')}
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {jobs.map((job) => (
              <Link
                key={job._id}
                to={`/jobs/${job._id}`}
                className="card-surface overflow-hidden hover:border-[#007BFF] transition-colors flex flex-col justify-between"
              >
                <div>
                  {job.image && (
                    <div className="h-44 bg-[#F5F9FF] overflow-hidden">
                      <img src={job.image} alt={job.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-5 pb-0">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-medium text-[#007BFF] bg-[#F5F9FF] px-2.5 py-1 rounded-[6px]">
                        {tCategory(job.category)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {job.isArchived && (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-[6px] bg-slate-100 text-slate-600">
                            <Archive className="w-3 h-3" strokeWidth={1.5} /> {tStatus('Archived')}
                          </span>
                        )}
                        <StatusBadge status={job.status} />
                      </div>
                    </div>
                    <h2 className="text-base font-semibold text-[#1E293B] mb-2">
                      <bdi>{job.title}</bdi>
                    </h2>
                    <p className="text-sm text-slate-600 line-clamp-3 mb-4">
                      <bdi>{job.description}</bdi>
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-4 mt-auto border-t border-slate-100 space-y-2 text-xs text-slate-500">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-[#1E293B] tabular-nums">
                      <bdi>{job.salary}</bdi>
                    </span>
                    <span className="px-2 py-0.5 rounded-[6px] bg-slate-100 text-slate-700 font-medium">
                      {job.jobType}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                      <bdi>{job.location}</bdi>
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                      {formatDateLocal(job.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-500">
                    <User className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                    <bdi>{job.creator?.name}</bdi>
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
