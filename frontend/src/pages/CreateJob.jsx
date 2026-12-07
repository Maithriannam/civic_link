import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';

const CATEGORIES = [
  'Agriculture & Farming',
  'Construction & Labor',
  'Domestic & Care',
  'Delivery & Driving',
  'Retail & Shop',
  'Teaching & Tutoring',
  'Skilled Trade',
  'Office & Admin',
  'Events & Hospitality',
  'Other',
];

const JOB_TYPES = ['Daily Wage', 'Hourly', 'Part-Time', 'Full-Time', 'Contract'];

export default function CreateJob() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: CATEGORIES[0],
    location: user?.location || '',
    salary: '',
    jobType: 'Full-Time',
    expiryDays: 30,
  });
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/jobs/${id}`)
      .then((res) => {
        const j = res.data?.data?.job;
        if (j) {
          setForm({
            title: j.title,
            description: j.description,
            category: j.category,
            location: j.location,
            salary: j.salary,
            jobType: j.jobType,
            expiryDays: 30,
          });
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (isEdit) {
        await api.put(`/jobs/${id}`, form);
        navigate(`/jobs/${id}`);
      } else {
        const res = await api.post('/jobs', form);
        navigate(`/jobs/${res.data.data.job._id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading job details..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#007BFF] mb-4">
        <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} /> Back to jobs
      </Link>

      <div className="card-surface p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-[#F5F9FF] text-[#007BFF]">
            <Briefcase className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">
              {isEdit ? 'Edit Job Listing' : 'Post a Local Job'}
            </h1>
            <p className="text-sm text-slate-500">
              Connect with trustworthy workers and helpers in your area.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Job Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Part-Time Grocery Delivery Helper"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Work Type *</label>
              <select
                value={form.jobType}
                onChange={(e) => setForm({ ...form, jobType: e.target.value })}
                className="input-field"
              >
                {JOB_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Location / Ward *</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Market Road, Ward 5"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Salary / Pay *</label>
              <input
                type="text"
                required
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                placeholder="e.g. ₹600 / day or ₹12,000 / month"
                className="input-field"
              />
            </div>
          </div>

          {!isEdit && (
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">
                Auto-Archive After (days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={form.expiryDays}
                onChange={(e) => setForm({ ...form, expiryDays: e.target.value })}
                className="input-field max-w-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Description *</label>
            <textarea
              rows={5}
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the responsibilities, hours, and requirements clearly..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link to="/jobs" className="btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={submitting} className="btn-primary px-6">
              {submitting ? 'Saving...' : isEdit ? 'Update Job' : 'Publish Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
