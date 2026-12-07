import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, EyeOff, HandHeart } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';

const HELP_CATEGORIES = [
  'Carrying Groceries',
  'Fetching Gas',
  'Elderly Assistance',
  'Living Alone Support',
  'Event Organization',
  'Household Assistance',
  'Medical / Errands',
  'Other',
];

export default function CreateHelpRequest() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: HELP_CATEGORIES[0],
    location: user?.location || '',
    helpType: 'free',
    budget: 0,
    urgency: 'Normal',
    isAnonymous: false,
  });
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/help/${id}`)
      .then((res) => {
        const h = res.data?.data?.helpRequest;
        if (h) {
          setForm({
            title: h.title,
            description: h.description,
            category: h.category,
            location: h.location,
            helpType: h.helpType,
            budget: h.budget || 0,
            urgency: h.urgency || 'Normal',
            isAnonymous: Boolean(h.isAnonymous),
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
      const payload = {
        ...form,
        budget: form.helpType === 'paid' ? Number(form.budget) || 0 : 0,
      };
      if (isEdit) {
        await api.put(`/help/${id}`, payload);
      } else {
        await api.post('/help', payload);
      }
      navigate('/help');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading help request..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/help" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#007BFF] mb-4">
        <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} /> Back to help &amp; support
      </Link>

      <div className="card-surface p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-[#F5F9FF] text-[#007BFF]">
            <HandHeart className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">
              {isEdit ? 'Edit Help Request' : 'Request Help from Neighbors'}
            </h1>
            <p className="text-sm text-slate-500">
              Ask for free volunteer help or paid assistance for daily errands and tasks.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">What do you need help with? *</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Need Help Carrying Monthly Rice Bag & Groceries"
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
                {HELP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Location / Ward *</label>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Green Valley, Ward 3"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Support Type</label>
              <select
                value={form.helpType}
                onChange={(e) => setForm({ ...form, helpType: e.target.value })}
                className="input-field"
              >
                <option value="free">Free Volunteer Help</option>
                <option value="paid">Paid Assistance</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Budget (₹)</label>
              <input
                type="number"
                min={0}
                disabled={form.helpType === 'free'}
                value={form.helpType === 'free' ? 0 : form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Urgency</label>
              <select
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                className="input-field"
              >
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Details *</label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Explain what needs to be done, preferred time, and any accessibility notes..."
              className="input-field"
            />
          </div>

          <div className="p-4 rounded-xl bg-[#F5F9FF] border border-blue-100">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isAnonymous}
                onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                className="mt-1"
              />
              <div>
                <p className="text-sm font-semibold text-[#1E293B] flex items-center gap-1.5">
                  <EyeOff className="w-4 h-4 text-[#007BFF]" />
                  Hide my name publicly (Post Anonymously)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your identity and contact details remain hidden until you personally accept a volunteer or helper.
                </p>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link to="/help" className="btn-secondary">Cancel</Link>
            <button type="submit" disabled={submitting} className="btn-primary px-6">
              {submitting ? 'Submitting...' : isEdit ? 'Update Request' : 'Post Help Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
