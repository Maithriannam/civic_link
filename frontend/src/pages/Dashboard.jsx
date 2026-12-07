import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  HandHeart,
  Inbox,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';

export default function Dashboard() {
  const { user, setUnreadNotifications } = useAuth();
  const { t, formatNumber } = useLanguage();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/users/dashboard')
      .then((res) => {
        const payload = res.data?.data;
        setData(payload);
        if (payload?.stats?.unreadNotificationsCount !== undefined) {
          setUnreadNotifications(payload.stats.unreadNotificationsCount);
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [setUnreadNotifications]);

  if (loading) return <LoadingState />;

  const stats = data?.stats || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-medium bg-blue-50 text-[#007BFF] mb-2">
            {user?.role === 'provider' ? t('auth.provider') : user?.role === 'admin' ? t('nav.admin') : t('auth.citizen')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">
            {t('dashboard.title')} — <bdi>{user?.name}</bdi>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            <bdi>{user?.location || '—'}</bdi>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/jobs/create" className="btn-primary">
            <PlusCircle className="w-4 h-4" strokeWidth={1.5} />
            <span>{t('dashboard.postJob')}</span>
          </Link>
          {(user?.role === 'provider' || user?.role === 'admin') && (
            <Link to="/services?create=true" className="btn-secondary">
              <Wrench className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
              <span>{t('dashboard.addService')}</span>
            </Link>
          )}
          <Link to="/products/add" className="btn-secondary">
            <ShoppingBag className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
            <span>{t('dashboard.sellProduct')}</span>
          </Link>
          <Link to="/help/create" className="btn-secondary">
            <HandHeart className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
            <span>{t('dashboard.requestHelp')}</span>
          </Link>
          {user?.role === 'admin' && (
            <Link to="/admin" className="btn-primary">
              <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
              <span>{t('dashboard.adminConsole')}</span>
            </Link>
          )}
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: t('dashboard.myJobs'), value: stats.myJobsCount ?? 0, icon: Briefcase, to: '/jobs?mine=true' },
          { label: t('dashboard.applications'), value: stats.myApplicationsCount ?? 0, icon: Inbox, to: '/applications' },
          { label: t('dashboard.myProducts'), value: stats.myProductsCount ?? 0, icon: ShoppingBag, to: '/products?mine=true' },
          { label: t('dashboard.forumPosts'), value: stats.myPostsCount ?? 0, icon: MessageSquare, to: '/forum?mine=true' },
          { label: t('dashboard.pendingIncoming'), value: stats.receivedPendingRequestsCount ?? 0, icon: HandHeart, to: '/requests' },
          { label: t('dashboard.unreadAlerts'), value: stats.unreadNotificationsCount ?? 0, icon: Bell, to: '/notifications' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} to={item.to} className="card-surface p-4 hover:border-[#007BFF] transition-colors">
              <div className="flex items-center justify-between mb-2">
                <Icon className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
                <span className="text-xl font-semibold text-[#1E293B] tabular-nums">
                  {formatNumber(item.value)}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#1E293B]">{t('dashboard.recentApplications')}</h2>
            <Link to="/applications" className="text-xs font-medium text-[#007BFF] hover:underline">
              {t('common.viewAll')}
            </Link>
          </div>
          {data?.recentApplications?.length ? (
            <div className="space-y-3">
              {data.recentApplications.map((app) => (
                <Link
                  key={app._id}
                  to={app.job ? `/jobs/${app.job._id}` : '/applications'}
                  className="flex items-center justify-between p-3.5 rounded-[12px] border border-slate-900/[0.06] hover:border-[#007BFF] transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-[#1E293B]">
                      <bdi>{app.job?.title || t('nav.jobs')}</bdi>
                    </p>
                    <p className="text-xs text-slate-500">
                      <bdi>{app.job?.location}</bdi> · <bdi>{app.job?.salary}</bdi>
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">—</p>
          )}
        </div>

        <div className="card-surface p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#1E293B]">{t('dashboard.recentActivity')}</h2>
            <Link to="/requests" className="text-xs font-medium text-[#007BFF] hover:underline">
              {t('dashboard.manageRequests')}
            </Link>
          </div>
          {data?.recentRequests?.length ? (
            <div className="space-y-3">
              {data.recentRequests.map((reqItem) => {
                const title =
                  reqItem.service?.title ||
                  reqItem.product?.name ||
                  reqItem.helpRequest?.title ||
                  t('nav.requests');
                return (
                  <Link
                    key={reqItem._id}
                    to="/requests"
                    className="flex items-center justify-between p-3.5 rounded-[12px] border border-slate-900/[0.06] hover:border-[#007BFF] transition-colors"
                  >
                    <div>
                      <span className="text-xs font-medium text-[#007BFF]">
                        {reqItem.requestType}
                      </span>
                      <p className="text-sm font-medium text-[#1E293B]"><bdi>{title}</bdi></p>
                      <p className="text-xs text-slate-500">
                        <bdi>{reqItem.fromUser?.name}</bdi> → <bdi>{reqItem.toUser?.name}</bdi>
                      </p>
                    </div>
                    <StatusBadge status={reqItem.status} />
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500">—</p>
          )}
        </div>
      </div>
    </div>
  );
}
