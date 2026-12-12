import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  Calendar,
  Check,
  Edit,
  Flag,
  MapPin,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import AlertBanner from '../components/AlertBanner';
import StatusBadge from '../components/StatusBadge';
import ReportModal from '../components/ReportModal';

export default function JobDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { t, tCategory, tStatus, formatNumber, formatDateLocal } = useLanguage();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [hasApplied, setHasApplied] = useState(false);
  const [myApplication, setMyApplication] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const loadJob = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/jobs/${id}`);
      const payload = res.data?.data;
      setJob(payload.job);
      setHasApplied(payload.hasApplied);
      setMyApplication(payload.myApplication);

      if (
        user &&
        (String(payload.job.creator?._id) === String(user._id) || user.role === 'admin')
      ) {
        const appRes = await api.get(`/jobs/${id}/applications`);
        setApplications(appRes.data?.data?.applications || []);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setApplying(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post(`/jobs/${id}/apply`, { coverNote });
      setHasApplied(true);
      setMyApplication(res.data?.data?.application);
      setSuccess('Application submitted.');
      setCoverNote('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setApplying(false);
    }
  };

  const handleJobStatusChange = async (nextStatus) => {
    setError('');
    setSuccess('');
    try {
      const res = await api.put(`/jobs/${id}`, { status: nextStatus });
      setJob(res.data?.data?.job);
      setSuccess(`Job status updated to ${nextStatus}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleArchiveToggle = async () => {
    setError('');
    try {
      const res = await api.put(`/jobs/${id}`, { isArchived: !job.isArchived });
      setJob(res.data?.data?.job);
      setSuccess(res.data?.data?.job.isArchived ? 'Job archived.' : 'Job restored from archive.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this job listing?')) return;
    try {
      await api.delete(`/jobs/${id}`);
      navigate('/jobs');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleApplicationDecision = async (applicationId, status) => {
    setError('');
    setSuccess('');
    try {
      await api.patch(`/jobs/applications/${applicationId}/status`, { status });
      setSuccess(`Applicant marked as ${status}.`);
      loadJob();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;
  if (!job) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <AlertBanner type="error" message={error || 'Job not found.'} />
        <Link to="/jobs" className="btn-secondary mt-4">
          <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
          <span>{t('jobs.backToJobs')}</span>
        </Link>
      </div>
    );
  }

  const isCreatorOrAdmin =
    user && (String(job.creator?._id) === String(user._id) || user.role === 'admin');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#007BFF]"
      >
        <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} />
        <span>{t('jobs.backToJobs')}</span>
      </Link>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="card-surface overflow-hidden">
        {job.image && (
          <div className="h-56 sm:h-72 bg-[#F5F9FF] overflow-hidden">
            <img src={job.image} alt={job.title} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-xs font-medium text-[#007BFF] bg-[#F5F9FF] px-3 py-1 rounded-[6px]">
                {tCategory(job.category)}
              </span>
              <span className="text-xs font-medium px-2.5 py-1 rounded-[6px] bg-slate-100 text-slate-700">
                {job.jobType}
              </span>
              <StatusBadge status={job.status} />
              {job.isArchived && <StatusBadge status="Archived" />}
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">
              <bdi>{job.title}</bdi>
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 mt-3">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                <bdi>{job.location}</bdi>
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                {formatDateLocal(job.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <User className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
                <bdi>{job.creator?.name}</bdi>
              </span>
            </div>
          </div>

          <div className="sm:text-end shrink-0">
            <p className="text-2xl font-semibold text-[#007BFF] tabular-nums">
              <bdi>{job.salary}</bdi>
            </p>
            {user && !isCreatorOrAdmin && (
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

        <div className="pt-4 border-t border-slate-100">
          <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
            <bdi>{job.description}</bdi>
          </p>
        </div>

        {isCreatorOrAdmin && (
          <div className="pt-5 border-t border-slate-100 bg-[#F5F9FF] -mx-6 sm:-mx-8 -mb-6 sm:-mb-8 px-6 sm:px-8 py-5 rounded-b-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {['Open', 'In Progress', 'Completed'].map((st) => (
                <button
                  key={st}
                  disabled={job.status === st}
                  onClick={() => handleJobStatusChange(st)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-medium transition-colors ${
                    job.status === st
                      ? 'bg-[#007BFF] text-white'
                      : 'bg-white border border-slate-900/10 text-slate-700 hover:border-[#007BFF]'
                  }`}
                >
                  {tStatus(st)}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={handleArchiveToggle} className="btn-secondary px-3 py-1.5 text-xs">
                <Archive className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{job.isArchived ? 'Unarchive' : 'Archive'}</span>
              </button>
              <Link to={`/jobs/${job._id}/edit`} className="btn-secondary px-3 py-1.5 text-xs">
                <Edit className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t('common.edit')}</span>
              </Link>
              <button onClick={handleDelete} className="btn-danger px-3 py-1.5 text-xs">
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{t('common.delete')}</span>
              </button>
            </div>
          </div>
        )}
        </div>
      </div>

      {!isCreatorOrAdmin && (
        <div className="card-surface p-6 sm:p-8">
          <h2 className="text-lg font-semibold text-[#1E293B] mb-3">{t('jobs.applyTitle')}</h2>
          {hasApplied ? (
            <div className="p-4 rounded-[12px] bg-[#F5F9FF] border border-slate-900/[0.06] flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <StatusBadge status={myApplication?.status} />
              </div>
              <Link to="/applications" className="btn-secondary text-xs">
                {t('nav.applications')}
              </Link>
            </div>
          ) : job.status === 'Completed' || job.isArchived ? (
            <p className="text-sm text-slate-500">{tStatus(job.status)}</p>
          ) : !user ? (
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <p className="text-sm text-slate-600">{t('auth.loginSub')}</p>
              <Link to="/login" className="btn-primary">{t('nav.login')}</Link>
            </div>
          ) : (
            <form onSubmit={handleApply} className="space-y-4">
              <textarea
                rows={3}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Note or relevant experience"
                className="input-field"
              />
              <button type="submit" disabled={applying} className="btn-primary">
                {applying ? t('common.loading') : t('jobs.submitApplication')}
              </button>
            </form>
          )}
        </div>
      )}

      {isCreatorOrAdmin && (
        <div className="card-surface p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-500" strokeWidth={1.5} />
            <h2 className="text-lg font-semibold text-[#1E293B] tabular-nums">
              {t('jobs.applicants')} ({formatNumber(applications.length)})
            </h2>
          </div>

          {applications.length === 0 ? (
            <p className="text-sm text-slate-500">—</p>
          ) : (
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app._id}
                  className="p-4 rounded-[12px] border border-slate-900/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <p className="font-semibold text-[#1E293B]">
                        <bdi>{app.applicant?.name}</bdi>
                      </p>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="text-xs text-slate-500">
                      <bdi>{app.applicant?.location || '—'}</bdi> ·{' '}
                      <bdi dir="ltr">{app.applicant?.email}</bdi>
                      {app.applicant?.phone && (
                        <>
                          {' '}· <bdi dir="ltr">{app.applicant.phone}</bdi>
                        </>
                      )}
                    </p>
                    {app.coverNote && (
                      <p className="text-sm text-slate-700 bg-slate-50 p-2.5 rounded-[8px] mt-2">
                        <bdi>&ldquo;{app.coverNote}&rdquo;</bdi>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    {app.status === 'Pending' && (
                      <>
                        <button
                          onClick={() => handleApplicationDecision(app._id, 'Accepted')}
                          className="btn-primary px-3 py-1.5 text-xs"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{t('common.accept')}</span>
                        </button>
                        <button
                          onClick={() => handleApplicationDecision(app._id, 'Rejected')}
                          className="btn-danger px-3 py-1.5 text-xs"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>{t('common.reject')}</span>
                        </button>
                      </>
                    )}
                    {app.status === 'Accepted' && (
                      <button
                        onClick={() => handleApplicationDecision(app._id, 'Completed')}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        {t('common.markCompleted')}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ReportModal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="Job"
        targetId={job._id}
        title={t('common.report')}
      />
    </div>
  );
}
