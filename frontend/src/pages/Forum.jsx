import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Flag, Heart, MapPin, MessageCircle, MessageSquare, PlusCircle, Search, User } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AlertBanner from '../components/AlertBanner';
import Pagination from '../components/Pagination';
import ReportModal from '../components/ReportModal';

export default function Forum() {
  const { user } = useAuth();
  const { t, tCategory, formatNumber, formatDateLocal } = useLanguage();
  const [searchParams] = useSearchParams();
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportTarget, setReportTarget] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    category: 'All',
    location: '',
    mine: searchParams.get('mine') === 'true',
    page: 1,
  });

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.category !== 'All') params.set('category', filters.category);
      if (filters.location) params.set('location', filters.location);
      if (filters.mine) params.set('mine', 'true');
      params.set('page', String(filters.page));

      const res = await api.get(`/forum?${params.toString()}`);
      setPosts(res.data?.data?.posts || []);
      setCategories(res.data?.data?.categories || []);
      setMeta(res.data?.meta || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleToggleLike = async (postId) => {
    if (!user) {
      setError('Log in to like community posts.');
      return;
    }
    try {
      const res = await api.post(`/forum/${postId}/like`);
      const { likesCount, isLikedByMe } = res.data.data;
      setPosts((prev) =>
        prev.map((p) => (p._id === postId ? { ...p, likesCount, isLikedByMe } : p))
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">{t('forum.title')}</h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t('forum.subtitle')}</p>
        </div>
        <Link to="/forum/create" className="btn-primary shrink-0">
          <PlusCircle className="w-4 h-4" strokeWidth={1.5} />
          <span>{t('forum.createPost')}</span>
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

        <div className="flex flex-wrap items-center justify-between text-xs text-slate-600">
          {user ? (
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.mine}
                onChange={(e) => setFilters((f) => ({ ...f, mine: e.target.checked, page: 1 }))}
              />
              <span>{t('forum.onlyMine')}</span>
            </label>
          ) : (
            <span />
          )}
          <button
            onClick={() =>
              setFilters({ search: '', category: 'All', location: '', mine: false, page: 1 })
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
      ) : posts.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title={t('forum.emptyTitle')}
          description={t('forum.emptyDesc')}
          action={<Link to="/forum/create" className="btn-primary">{t('forum.createPost')}</Link>}
        />
      ) : (
        <>
          <div className="space-y-4">
            {posts.map((post) => (
              <article key={post._id} className="card-surface p-6 hover:border-[#007BFF]/60 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-[#007BFF] bg-[#F5F9FF] px-2.5 py-1 rounded-[6px]">
                      {tCategory(post.category)}
                    </span>
                    {post.location && (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                        <bdi>{post.location}</bdi>
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">{formatDateLocal(post.createdAt)}</span>
                </div>

                <Link to={`/forum/${post._id}`} className="block group">
                  <h2 className="text-lg font-semibold text-[#1E293B] group-hover:text-[#007BFF] transition-colors mb-2">
                    <bdi>{post.title}</bdi>
                  </h2>
                  <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed mb-4">
                    <bdi>{post.content}</bdi>
                  </p>
                </Link>

                {post.image && (
                  <Link to={`/forum/${post._id}`} className="block mb-4">
                    <img
                      src={post.image}
                      alt={post.title}
                      className="max-h-64 rounded-[12px] object-cover border border-slate-100"
                    />
                  </Link>
                )}

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                    <User className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                    <bdi>{post.author?.name}</bdi>
                  </span>

                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => handleToggleLike(post._id)}
                      className={`inline-flex items-center gap-1.5 font-medium tabular-nums transition-colors ${
                        post.isLikedByMe ? 'text-red-500' : 'text-slate-600 hover:text-red-500'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${post.isLikedByMe ? 'fill-current' : ''}`} strokeWidth={1.5} />
                      <span>{formatNumber(post.likesCount ?? 0)}</span>
                    </button>

                    <Link
                      to={`/forum/${post._id}`}
                      className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#007BFF] font-medium tabular-nums"
                    >
                      <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                      <span>{formatNumber(post.commentsCount ?? 0)} {t('forum.comments')}</span>
                    </Link>

                    {user && String(post.author?._id) !== String(user._id) && (
                      <button
                        onClick={() => setReportTarget(post._id)}
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-red-600"
                      >
                        <Flag className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{t('common.report')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
          <Pagination
            meta={meta}
            onPageChange={(nextPage) => setFilters((f) => ({ ...f, page: nextPage }))}
          />
        </>
      )}

      <ReportModal
        isOpen={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="ForumPost"
        targetId={reportTarget}
        title={t('common.report')}
      />
    </div>
  );
}
