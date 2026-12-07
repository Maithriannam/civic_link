import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Clock, MapPin } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';

export default function Applications() {
  const { t, tStatus, formatDateLocal } = useLanguage();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/jobs/applications/my')
      .then((res) => setApplications(res.data?.data?.applications || []))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">{t('nav.applications')}</h1>
          <p className="text-sm text-slate-600 mt-1">{t('jobs.subtitle')}</p>
        </div>
        <Link to="/jobs" className="btn-primary">{t('home.browseJobs')}</Link>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={t('nav.applications')}
          description={t('jobs.emptyDesc')}
          action={<Link to="/jobs" className="btn-primary">{t('home.browseJobs')}</Link>}
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app._id} className="card-surface p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                      to={app.job ? `/jobs/${app.job._id}` : '/jobs'}
                      className="text-base font-semibold text-[#1E293B] hover:text-[#007BFF]"
                    >
                      <bdi>{app.job?.title || t('nav.jobs')}</bdi>
                    </Link>
                    <StatusBadge status={app.status} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                    {app.job?.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                        <bdi>{app.job.location}</bdi>
                      </span>
                    )}
                    {app.job?.salary && (
                      <span className="font-medium text-[#1E293B] tabular-nums">
                        <bdi>{app.job.salary}</bdi>
                      </span>
                    )}
                    <span className="tabular-nums">{formatDateLocal(app.createdAt)}</span>
                  </div>
                </div>
                {app.job && (
                  <Link to={`/jobs/${app.job._id}`} className="btn-secondary text-xs shrink-0">
                    {t('common.viewAll')}
                  </Link>
                )}
              </div>

              {app.coverNote && (
                <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-[10px]">
                  <bdi>&ldquo;{app.coverNote}&rdquo;</bdi>
                </p>
              )}

              {app.statusHistory?.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap gap-2 items-center">
                    <Clock className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.5} />
                    {app.statusHistory.map((hist, idx) => (
                      <span
                        key={idx}
                        className="text-xs px-2.5 py-1 rounded-[6px] bg-[#F5F9FF] border border-slate-900/[0.06] text-slate-700 tabular-nums"
                      >
                        <strong>{tStatus(hist.status)}</strong> · {formatDateLocal(hist.changedAt)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
