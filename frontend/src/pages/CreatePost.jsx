import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Upload } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';
import { compressImageFile } from '../utils/imageHelper';

const FORUM_CATEGORIES = [
  'Community Update',
  'Local Event / Fest',
  'Problem Discussion',
  'Daily Help Callout',
  'Success Story',
  'General',
];

export default function CreatePost() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    content: '',
    category: FORUM_CATEGORIES[0],
    location: user?.location || '',
    image: '',
  });
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/forum/${id}`)
      .then((res) => {
        const p = res.data?.data?.post;
        if (p) {
          setForm({
            title: p.title,
            content: p.content,
            category: p.category,
            location: p.location || '',
            image: p.image || '',
          });
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await compressImageFile(file, 900, 0.78);
      setForm((f) => ({ ...f, image: dataUrl }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (isEdit) {
        await api.put(`/forum/${id}`, form);
        navigate(`/forum/${id}`);
      } else {
        const res = await api.post('/forum', form);
        navigate(`/forum/${res.data.data.post._id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading post..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/forum" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#007BFF] mb-4">
        <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} /> Back to community forum
      </Link>

      <div className="card-surface p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-[#F5F9FF] text-[#007BFF]">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">
              {isEdit ? 'Edit Community Post' : 'Create Community Post'}
            </h1>
            <p className="text-sm text-slate-500">
              Share local updates, promote events, or start a constructive discussion.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Post Title *</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Annual Harvest Fest This Sunday"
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
                {FORUM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Neighborhood / Ward</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Town Square, Ward 1"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Content *</label>
            <textarea
              rows={6}
              required
              minLength={10}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="Write your announcement, event details, or community question..."
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              Optional Image
            </label>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-blue-300 bg-[#F5F9FF] text-[#007BFF] text-sm font-medium cursor-pointer hover:bg-blue-100/60">
              <Upload className="w-4 h-4" />
              Attach Image
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            {form.image && (
              <div className="mt-3 relative inline-block">
                <img src={form.image} alt="Attachment" className="max-h-48 rounded-xl border border-slate-200" />
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, image: '' }))}
                  className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded bg-slate-900/70 text-white text-xs"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link to="/forum" className="btn-secondary">Cancel</Link>
            <button type="submit" disabled={submitting} className="btn-primary px-6">
              {submitting ? 'Publishing...' : isEdit ? 'Update Post' : 'Publish Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
