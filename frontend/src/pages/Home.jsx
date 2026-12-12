import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  HandHeart,
  Lock,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wrench,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import StatusBadge from '../components/StatusBadge';

export default function Home() {
  const { user } = useAuth();
  const { t, tCategory, formatNumber, formatCurrency, formatDateLocal } = useLanguage();
  const navigate = useNavigate();

  const [highlights, setHighlights] = useState(null);
  const [loadingHighlights, setLoadingHighlights] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  const categoryCards = [
    {
      title: t('nav.jobs'),
      description: t('home.cards.jobsDesc'),
      to: '/jobs',
      icon: Briefcase,
    },
    {
      title: t('nav.services'),
      description: t('home.cards.servicesDesc'),
      to: '/services',
      icon: Wrench,
    },
    {
      title: t('nav.products'),
      description: t('home.cards.productsDesc'),
      to: '/products',
      icon: ShoppingBag,
    },
    {
      title: t('nav.community'),
      description: t('home.cards.forumDesc'),
      to: '/forum',
      icon: MessageSquare,
    },
    {
      title: t('nav.help'),
      description: t('home.cards.helpDesc'),
      to: '/help',
      icon: HandHeart,
    },
  ];

  useEffect(() => {
    let active = true;
    api
      .get('/home/highlights')
      .then((res) => {
        if (active) setHighlights(res.data?.data || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingHighlights(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGlobalSearch = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const res = await api.get(`/home/search?q=${encodeURIComponent(q)}`);
      setSearchResults(res.data?.data || null);
    } catch {
      setSearchResults(null);
    } finally {
      setSearching(false);
    }
  };

  const totalSearchMatches = searchResults
    ? (searchResults.jobs?.length || 0) +
      (searchResults.services?.length || 0) +
      (searchResults.products?.length || 0) +
      (searchResults.posts?.length || 0) +
      (searchResults.helpRequests?.length || 0)
    : 0;

  return (
    <div className="min-h-screen app-shell">
      {/* Hero Section — Asymmetric split with live neighborhood preview */}
      <section className="bg-white border-b border-slate-900/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 text-start space-y-6">
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#1E293B] leading-[1.15]">
                {t('home.heroTitle')}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                {t('home.heroSubtitle')}
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleGlobalSearch}
                className="max-w-xl bg-[#F5F9FF] p-1.5 rounded-[12px] border border-slate-900/10 flex flex-col sm:flex-row gap-2"
              >
                <div className="flex items-center gap-2.5 flex-1 px-3 bg-white rounded-[8px] border border-slate-900/[0.06]">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.5} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('home.searchPlaceholder')}
                    className="w-full py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 focus:outline-none bg-transparent"
                  />
                </div>
                <button type="submit" disabled={searching} className="btn-primary px-5 shrink-0">
                  {searching ? t('common.loading') : t('common.search')}
                </button>
              </form>

              {/* One primary action + one secondary action */}
              <div className="flex flex-wrap items-center gap-3">
                {user ? (
                  <>
                    <Link to="/dashboard" className="btn-primary px-6 py-3">
                      <span>{t('home.goToDashboard')}</span>
                      <ArrowRight className="w-4 h-4 icon-directional" strokeWidth={1.5} />
                    </Link>
                    <Link to="/jobs" className="btn-secondary px-6 py-3">
                      {t('home.browseJobs')}
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/signup" className="btn-primary px-6 py-3">
                      <span>{t('home.createAccount')}</span>
                      <ArrowRight className="w-4 h-4 icon-directional" strokeWidth={1.5} />
                    </Link>
                    <Link to="/login" className="btn-secondary px-6 py-3">
                      {t('nav.login')}
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Live Neighborhood Activity Preview Card */}
            <div className="lg:col-span-5">
              <div className="card-surface p-6 bg-[#F5F9FF] space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900/[0.08] pb-3">
                  <span className="text-sm font-semibold text-[#1E293B]">
                    {t('home.previewTitle')}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <Lock className="w-3.5 h-3.5 text-[#007BFF]" strokeWidth={1.5} />
                    {t('home.previewPrivacyRule')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-[12px] p-4 border border-slate-900/[0.06]">
                    <p className="text-xs text-slate-500 mb-1">{t('home.statsJobs')}</p>
                    <p className="text-2xl font-semibold text-[#1E293B] tabular-nums">
                      {formatNumber(highlights?.stats?.activeJobsCount ?? 0)}
                    </p>
                  </div>
                  <div className="bg-white rounded-[12px] p-4 border border-slate-900/[0.06]">
                    <p className="text-xs text-slate-500 mb-1">{t('home.statsServices')}</p>
                    <p className="text-2xl font-semibold text-[#1E293B] tabular-nums">
                      {formatNumber(highlights?.stats?.servicesCount ?? 0)}
                    </p>
                  </div>
                  <div className="bg-white rounded-[12px] p-4 border border-slate-900/[0.06]">
                    <p className="text-xs text-slate-500 mb-1">{t('home.statsProducts')}</p>
                    <p className="text-2xl font-semibold text-[#1E293B] tabular-nums">
                      {formatNumber(highlights?.stats?.productsCount ?? 0)}
                    </p>
                  </div>
                  <div className="bg-white rounded-[12px] p-4 border border-slate-900/[0.06]">
                    <p className="text-xs text-slate-500 mb-1">{t('home.statsMembers')}</p>
                    <p className="text-2xl font-semibold text-[#007BFF] tabular-nums">
                      {formatNumber(highlights?.stats?.membersCount ?? 0)}
                    </p>
                  </div>
                </div>

                {highlights?.featuredJobs?.[0] && (
                  <Link
                    to={`/jobs/${highlights.featuredJobs[0]._id}`}
                    className="block bg-white rounded-[12px] p-4 border border-slate-900/[0.06] hover:border-[#007BFF] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-medium text-[#007BFF]">
                        {tCategory(highlights.featuredJobs[0].category)}
                      </span>
                      <StatusBadge status={highlights.featuredJobs[0].status} />
                    </div>
                    <p className="text-sm font-medium text-[#1E293B] truncate">
                      <bdi>{highlights.featuredJobs[0].title}</bdi>
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      <bdi>{highlights.featuredJobs[0].location}</bdi>
                    </p>
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Search Results Drawer */}
          {searchResults && (
            <div className="mt-8 text-start card-surface p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-[#1E293B] tabular-nums">
                  {t('common.search')}: <bdi>&ldquo;{searchQuery}&rdquo;</bdi> ({formatNumber(totalSearchMatches)})
                </h2>
                <button
                  onClick={() => {
                    setSearchResults(null);
                    setSearchQuery('');
                  }}
                  className="text-xs text-[#007BFF] hover:underline"
                >
                  {t('common.resetFilters')}
                </button>
              </div>
              {totalSearchMatches === 0 ? (
                <p className="text-sm text-slate-500">{t('jobs.emptyTitle')}</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                  {searchResults.jobs?.map((j) => (
                    <Link
                      key={`job-${j._id}`}
                      to={`/jobs/${j._id}`}
                      className="p-3 rounded-[10px] border border-slate-900/[0.08] hover:border-[#007BFF] hover:bg-[#F5F9FF] transition-colors"
                    >
                      <span className="text-xs font-medium text-[#007BFF]">{t('nav.jobs')}</span>
                      <p className="font-medium text-[#1E293B] truncate"><bdi>{j.title}</bdi></p>
                      <p className="text-xs text-slate-500"><bdi>{j.location}</bdi> · <bdi>{j.salary}</bdi></p>
                    </Link>
                  ))}
                  {searchResults.services?.map((s) => (
                    <Link
                      key={`svc-${s._id}`}
                      to={`/services/${s._id}`}
                      className="p-3 rounded-[10px] border border-slate-900/[0.08] hover:border-[#007BFF] hover:bg-[#F5F9FF] transition-colors"
                    >
                      <span className="text-xs font-medium text-[#007BFF]">{t('nav.services')}</span>
                      <p className="font-medium text-[#1E293B] truncate"><bdi>{s.title}</bdi></p>
                      <p className="text-xs text-slate-500">
                        {tCategory(s.category)} · {s.isFree ? t('common.free') : formatCurrency(s.price)}
                      </p>
                    </Link>
                  ))}
                  {searchResults.products?.map((p) => (
                    <Link
                      key={`prd-${p._id}`}
                      to={`/products/${p._id}`}
                      className="p-3 rounded-[10px] border border-slate-900/[0.08] hover:border-[#007BFF] hover:bg-[#F5F9FF] transition-colors"
                    >
                      <span className="text-xs font-medium text-[#007BFF]">{t('nav.products')}</span>
                      <p className="font-medium text-[#1E293B] truncate"><bdi>{p.name}</bdi></p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatCurrency(p.price)} · <bdi>{p.location}</bdi>
                      </p>
                    </Link>
                  ))}
                  {searchResults.posts?.map((post) => (
                    <Link
                      key={`post-${post._id}`}
                      to={`/forum/${post._id}`}
                      className="p-3 rounded-[10px] border border-slate-900/[0.08] hover:border-[#007BFF] hover:bg-[#F5F9FF] transition-colors"
                    >
                      <span className="text-xs font-medium text-[#007BFF]">{t('nav.community')}</span>
                      <p className="font-medium text-[#1E293B] truncate"><bdi>{post.title}</bdi></p>
                      <p className="text-xs text-slate-500">{tCategory(post.category)}</p>
                    </Link>
                  ))}
                  {searchResults.helpRequests?.map((h) => (
                    <Link
                      key={`help-${h._id}`}
                      to="/help"
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/help?search=${encodeURIComponent(h.title)}`);
                      }}
                      className="p-3 rounded-[10px] border border-slate-900/[0.08] hover:border-[#007BFF] hover:bg-[#F5F9FF] transition-colors"
                    >
                      <span className="text-xs font-medium text-[#007BFF]">{t('nav.help')}</span>
                      <p className="font-medium text-[#1E293B] truncate"><bdi>{h.title}</bdi></p>
                      <p className="text-xs text-slate-500">
                        {h.helpType === 'free' ? t('common.free') : t('common.paid')} · <bdi>{h.location}</bdi>
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Five Category Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-8 text-start">
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">
            {t('home.exploreTitle')}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5">
            {t('home.exploreSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {categoryCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="card-surface p-5 hover:border-[#007BFF] transition-colors group flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-[10px] bg-[#F5F9FF] text-[#007BFF] flex items-center justify-center mb-4 group-hover:bg-[#007BFF] group-hover:text-white transition-colors">
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-base font-semibold text-[#1E293B] mb-1.5 group-hover:text-[#007BFF] transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{card.description}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#007BFF]">
                  <span>{card.title}</span>
                  <ArrowRight className="w-4 h-4 icon-directional" strokeWidth={1.5} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1E293B]">
              {t('home.featuredJobs')}
            </h2>
            <p className="text-sm text-slate-500">{t('home.featuredJobsSub')}</p>
          </div>
          <Link
            to="/jobs"
            className="text-sm font-medium text-[#007BFF] hover:underline inline-flex items-center gap-1"
          >
            <span>{t('common.viewAll')}</span>
            <ArrowRight className="w-4 h-4 icon-directional" strokeWidth={1.5} />
          </Link>
        </div>

        {loadingHighlights ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card-surface p-6 h-40 bg-white/80" />
            ))}
          </div>
        ) : highlights?.featuredJobs?.length ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {highlights.featuredJobs.map((job) => (
              <Link
                key={job._id}
                to={`/jobs/${job._id}`}
                className="card-surface overflow-hidden hover:border-[#007BFF] transition-colors flex flex-col justify-between"
              >
                <div>
                  {job.image && (
                    <div className="h-40 bg-[#F5F9FF] overflow-hidden">
                      <img src={job.image} alt={job.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-5 pb-0">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-medium text-[#007BFF] bg-[#F5F9FF] px-2.5 py-1 rounded-[6px]">
                        {tCategory(job.category)}
                      </span>
                      <StatusBadge status={job.status} />
                    </div>
                    <h3 className="font-semibold text-[#1E293B] text-base mb-1.5 line-clamp-1">
                      <bdi>{job.title}</bdi>
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2 mb-3">
                      <bdi>{job.description}</bdi>
                    </p>
                  </div>
                </div>
                <div className="p-5 pt-3 mt-auto border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                    <bdi>{job.location}</bdi>
                  </span>
                  <span className="font-medium text-[#1E293B] tabular-nums">
                    <bdi>{job.salary}</bdi>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      {/* Featured Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1E293B]">
              {t('home.featuredServices')}
            </h2>
            <p className="text-sm text-slate-500">{t('home.featuredServicesSub')}</p>
          </div>
          <Link
            to="/services"
            className="text-sm font-medium text-[#007BFF] hover:underline inline-flex items-center gap-1"
          >
            <span>{t('common.viewAll')}</span>
            <ArrowRight className="w-4 h-4 icon-directional" strokeWidth={1.5} />
          </Link>
        </div>
        {highlights?.featuredServices?.length ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {highlights.featuredServices.map((service) => (
              <Link
                key={service._id}
                to={`/services/${service._id}`}
                className="card-surface overflow-hidden hover:border-[#007BFF] transition-colors flex flex-col justify-between"
              >
                <div>
                  {service.image && (
                    <div className="h-40 bg-[#F5F9FF] overflow-hidden">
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
                    <h3 className="font-semibold text-[#1E293B] text-base mb-1.5 line-clamp-1">
                      <bdi>{service.title}</bdi>
                    </h3>
                    <p className="text-sm text-slate-600 line-clamp-2 mb-3">
                      <bdi>{service.description}</bdi>
                    </p>
                  </div>
                </div>
                <div className="p-5 pt-3 mt-auto border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <bdi>{service.provider?.name}</bdi>
                  <span className="font-medium text-[#1E293B] tabular-nums">
                    {service.isFree ? t('common.free') : formatCurrency(service.price)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#1E293B]">
              {t('home.featuredProducts')}
            </h2>
            <p className="text-sm text-slate-500">{t('home.featuredProductsSub')}</p>
          </div>
          <Link
            to="/products"
            className="text-sm font-medium text-[#007BFF] hover:underline inline-flex items-center gap-1"
          >
            <span>{t('common.viewAll')}</span>
            <ArrowRight className="w-4 h-4 icon-directional" strokeWidth={1.5} />
          </Link>
        </div>
        {highlights?.featuredProducts?.length ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {highlights.featuredProducts.map((product) => (
              <Link
                key={product._id}
                to={`/products/${product._id}`}
                className="card-surface overflow-hidden hover:border-[#007BFF] transition-colors flex flex-col"
              >
                <div className="h-44 bg-[#F5F9FF] flex items-center justify-center overflow-hidden">
                  {product.image ? (
                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                  ) : (
                    <ShoppingBag className="w-8 h-8 text-blue-300" strokeWidth={1.5} />
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-medium text-[#007BFF]">
                      {tCategory(product.category)}
                    </span>
                    <h3 className="font-semibold text-[#1E293B] mt-1 mb-1.5 line-clamp-1">
                      <bdi>{product.name}</bdi>
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      <bdi>{product.description}</bdi>
                    </p>
                  </div>
                  <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-base font-semibold text-[#1E293B] tabular-nums">
                      {formatCurrency(product.price)}
                    </span>
                    <span className="text-xs text-slate-500"><bdi>{product.location}</bdi></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      {/* Community Highlights & Help Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-[10px] bg-[#F5F9FF] text-[#007BFF]">
                  <Users className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#1E293B]">
                    {t('home.communityHighlights')}
                  </h2>
                  <p className="text-xs text-slate-500">{t('home.communityHighlightsSub')}</p>
                </div>
              </div>
              <Link to="/forum" className="text-xs font-medium text-[#007BFF] hover:underline">
                {t('common.viewAll')}
              </Link>
            </div>
            <div className="space-y-3">
              {highlights?.communityHighlights?.map((post) => (
                <Link
                  key={post._id}
                  to={`/forum/${post._id}`}
                  className="block p-4 rounded-[12px] border border-slate-900/[0.06] hover:border-[#007BFF] hover:bg-[#F5F9FF]/50 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-medium text-[#007BFF]">{tCategory(post.category)}</span>
                    <span className="tabular-nums">{formatDateLocal(post.createdAt)}</span>
                  </div>
                  <h3 className="font-semibold text-[#1E293B] text-sm mb-1">
                    <bdi>{post.title}</bdi>
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    <bdi>{post.content}</bdi>
                  </p>
                </Link>
              ))}
            </div>
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-[10px] bg-[#F5F9FF] text-[#007BFF]">
                  <HandHeart className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-[#1E293B]">{t('home.helpNearby')}</h2>
                  <p className="text-xs text-slate-500">{t('home.helpNearbySub')}</p>
                </div>
              </div>
              <Link to="/help" className="text-xs font-medium text-[#007BFF] hover:underline">
                {t('common.viewAll')}
              </Link>
            </div>

            <div className="space-y-3 mb-4">
              {highlights?.helpHighlights?.map((help) => (
                <Link
                  key={help._id}
                  to="/help"
                  className="block p-4 rounded-[12px] bg-[#F5F9FF]/50 border border-slate-900/[0.06] hover:border-[#007BFF] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-medium text-[#007BFF]">
                      {tCategory(help.category)}
                    </span>
                    <StatusBadge status={help.helpType === 'free' ? 'Free' : 'Paid'} />
                  </div>
                  <h3 className="font-semibold text-[#1E293B] text-sm">
                    <bdi>{help.title}</bdi>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    <bdi>{help.location}</bdi> ·{' '}
                    <bdi>
                      {help.isAnonymous ? t('common.anonymousMember') : help.requester?.name}
                    </bdi>
                  </p>
                </Link>
              ))}
            </div>

            <div className="p-4 rounded-[12px] bg-[#F5F9FF] border border-slate-900/[0.06] flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#007BFF] shrink-0 mt-0.5" strokeWidth={1.5} />
              <div className="text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-[#1E293B] mb-0.5">{t('home.safetyNoteTitle')}</p>
                <p>{t('home.safetyNoteBody')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
