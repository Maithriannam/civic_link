import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  Briefcase,
  Eye,
  EyeOff,
  Flag,
  HandHeart,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserCheck,
  Users,
  UserX,
  Wrench,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
  const { t, formatNumber, formatDateLocal } = useLanguage();
  const [tab, setTab] = useState('overview');
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [moderation, setModeration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, usersRes, reportsRes, modRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users?limit=50'),
        api.get('/admin/reports?limit=50'),
        api.get('/admin/moderation'),
      ]);
      setDashboard(dashRes.data?.data);
      setUsers(usersRes.data?.data?.users || []);
      setReports(reportsRes.data?.data?.reports || []);
      setModeration(modRes.data?.data || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleUser = async (userId) => {
    setError('');
    setSuccess('');
    try {
      const res = await api.patch(`/admin/users/${userId}/toggle-status`);
      const updated = res.data?.data?.user;
      setUsers((prev) => prev.map((u) => (u._id === userId ? updated : u)));
      setSuccess(res.data?.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleReviewReport = async (reportId, status, hideTarget = false) => {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/admin/reports/${reportId}`, {
        status,
        hideTarget,
        adminNotes: hideTarget ? 'Hidden after moderation review' : 'Reviewed by admin',
      });
      setSuccess(`Report marked as ${status}.`);
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleModerate = async (targetType, targetId, action) => {
    if (action === 'delete' && !window.confirm(`Permanently delete this ${targetType}?`)) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.patch(`/admin/moderation/${targetType}/${targetId}`, { action });
      setSuccess(res.data?.message || 'Moderation action applied.');
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleArchiveExpired = async () => {
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/jobs/archive-expired', {});
      setSuccess(res.data?.message || 'Archive check complete.');
      loadAll();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;

  const stats = dashboard?.stats || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-[10px] bg-[#007BFF] text-white">
            <ShieldCheck className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">{t('admin.title')}</h1>
            <p className="text-sm text-slate-600">{t('admin.subtitle')}</p>
          </div>
        </div>

        <button onClick={handleArchiveExpired} className="btn-secondary text-xs">
          <Archive className="w-4 h-4 text-[#007BFF]" strokeWidth={1.5} />
          <span>{t('admin.archiveExpired')}</span>
        </button>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total users', value: stats.totalUsers ?? 0, icon: Users },
          { label: 'Total jobs', value: stats.totalJobs ?? 0, icon: Briefcase },
          { label: 'Active jobs', value: stats.activeJobs ?? 0, icon: Briefcase },
          { label: 'Total services', value: stats.totalServices ?? 0, icon: Wrench },
          { label: 'Total products', value: stats.totalProducts ?? 0, icon: ShoppingBag },
          { label: 'Forum posts', value: stats.totalForumPosts ?? 0, icon: MessageSquare },
          { label: 'Help requests', value: stats.totalHelpRequests ?? 0, icon: HandHeart },
          { label: 'Pending reports', value: stats.pendingReports ?? 0, icon: Flag },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card-surface p-5">
              <div className="flex items-center justify-between mb-2">
                <Icon className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                <span className="text-2xl font-semibold text-[#1E293B] tabular-nums">
                  {formatNumber(card.value)}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: t('admin.overview') },
          { id: 'users', label: `${t('admin.users')} (${formatNumber(users.length)})` },
          { id: 'reports', label: `${t('admin.reports')} (${formatNumber(reports.length)})` },
          { id: 'moderation', label: t('admin.moderation') },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-[10px] text-sm font-medium tabular-nums transition-colors ${
              tab === item.id
                ? 'bg-[#007BFF] text-white'
                : 'bg-white border border-slate-900/10 text-slate-600 hover:border-[#007BFF]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-surface p-6">
            <h2 className="text-lg font-semibold text-[#1E293B] mb-4">{t('admin.users')}</h2>
            <div className="space-y-3">
              {dashboard?.recentUsers?.map((u) => (
                <div key={u._id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2">
                  <div>
                    <p className="font-semibold text-[#1E293B]"><bdi>{u.name}</bdi></p>
                    <p className="text-xs text-slate-500"><bdi dir="ltr">{u.email}</bdi> · {u.role}</p>
                  </div>
                  <StatusBadge status={u.isActive ? 'Open' : 'Rejected'} />
                </div>
              ))}
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="text-lg font-semibold text-[#1E293B] mb-4">{t('admin.reports')}</h2>
            {dashboard?.recentReports?.length ? (
              <div className="space-y-3">
                {dashboard.recentReports.map((r) => (
                  <div key={r._id} className="flex items-center justify-between text-sm border-b border-slate-100 pb-2">
                    <div>
                      <p className="font-semibold text-[#1E293B]">{r.targetType}: {r.reason}</p>
                      <p className="text-xs text-slate-500"><bdi>{r.reporter?.name}</bdi></p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">—</p>
            )}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-[#F5F9FF] text-xs text-slate-500">
              <tr>
                <th className="px-5 py-3 text-start">{t('admin.users')}</th>
                <th className="px-5 py-3 text-start">{t('auth.joiningAs')}</th>
                <th className="px-5 py-3 text-start">{t('auth.location')}</th>
                <th className="px-5 py-3 text-start">Status</th>
                <th className="px-5 py-3 text-end">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#1E293B]"><bdi>{u.name}</bdi></p>
                    <p className="text-xs text-slate-500"><bdi dir="ltr">{u.email}</bdi></p>
                  </td>
                  <td className="px-5 py-3.5">{u.role}</td>
                  <td className="px-5 py-3.5 text-slate-500"><bdi>{u.location || '—'}</bdi></td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-[6px] text-xs font-medium ${
                        u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-end">
                    {u.role !== 'admin' && (
                      <button
                        onClick={() => handleToggleUser(u._id)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        {u.isActive ? (
                          <>
                            <UserX className="w-3.5 h-3.5 text-red-600" strokeWidth={1.5} />
                            <span>Disable</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.5} />
                            <span>Reactivate</span>
                          </>
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="card-surface p-8 text-center text-sm text-slate-500">—</div>
          ) : (
            reports.map((rep) => (
              <div key={rep._id} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#007BFF]">{rep.targetType}</span>
                    <StatusBadge status={rep.status} />
                    <span className="text-xs text-slate-400 tabular-nums">{formatDateLocal(rep.createdAt)}</span>
                  </div>
                  <p className="font-semibold text-[#1E293B]">{rep.reason}</p>
                  <p className="text-xs text-slate-600"><bdi>{rep.targetPreview}</bdi></p>
                  {rep.details && <p className="text-xs text-slate-500"><bdi>{rep.details}</bdi></p>}
                </div>

                {rep.status === 'Pending' && (
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <button
                      onClick={() => handleReviewReport(rep._id, 'ActionTaken', true)}
                      className="btn-danger text-xs px-3 py-1.5"
                    >
                      Hide content
                    </button>
                    <button
                      onClick={() => handleReviewReport(rep._id, 'Reviewed', false)}
                      className="btn-primary text-xs px-3 py-1.5"
                    >
                      Mark reviewed
                    </button>
                    <button
                      onClick={() => handleReviewReport(rep._id, 'Dismissed', false)}
                      className="btn-secondary text-xs px-3 py-1.5"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'moderation' && moderation && (
        <div className="space-y-6">
          {[
            { title: t('nav.jobs'), type: 'Job', items: moderation.jobs, labelKey: 'title' },
            { title: t('nav.services'), type: 'Service', items: moderation.services, labelKey: 'title' },
            { title: t('nav.products'), type: 'Product', items: moderation.products, labelKey: 'name' },
            { title: t('nav.community'), type: 'ForumPost', items: moderation.posts, labelKey: 'title' },
            { title: t('nav.help'), type: 'HelpRequest', items: moderation.helpRequests, labelKey: 'title' },
          ].map((group) => (
            <div key={group.type} className="card-surface p-6 space-y-3">
              <h3 className="text-base font-semibold text-[#1E293B] tabular-nums">
                {group.title} ({formatNumber(group.items?.length || 0)})
              </h3>
              <div className="divide-y divide-slate-100">
                {group.items?.map((item) => (
                  <div key={item._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#1E293B]">
                        <bdi>{item[group.labelKey]}</bdi>
                        {item.isModeratedHidden && (
                          <span className="ms-2 text-[11px] px-2 py-0.5 rounded-[6px] bg-red-50 text-red-700">
                            Hidden
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.category} · <bdi>{item.location || '—'}</bdi>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          handleModerate(
                            group.type,
                            item._id,
                            item.isModeratedHidden ? 'unhide' : 'hide'
                          )
                        }
                        className="btn-secondary text-xs px-3 py-1.5"
                      >
                        {item.isModeratedHidden ? (
                          <>
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Unhide</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Hide</span>
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleModerate(group.type, item._id, 'delete')}
                        className="btn-danger text-xs px-3 py-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{t('common.delete')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
