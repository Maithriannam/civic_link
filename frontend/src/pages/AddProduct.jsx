import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, Upload } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import AlertBanner from '../components/AlertBanner';
import LoadingState from '../components/LoadingState';
import { compressImageFile } from '../utils/imageHelper';

const PRODUCT_CATEGORIES = [
  'Fresh Produce',
  'Handmade & Crafts',
  'Electronics',
  'Furniture',
  'Clothing',
  'Books & Study',
  'Tools & Equipment',
  'Household',
  'Other',
];

export default function AddProduct() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    category: PRODUCT_CATEGORIES[0],
    location: user?.location || '',
    image: '',
    isAvailable: true,
  });
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/products/${id}`)
      .then((res) => {
        const p = res.data?.data?.product;
        if (p) {
          setForm({
            name: p.name,
            description: p.description,
            price: String(p.price),
            category: p.category,
            location: p.location,
            image: p.image || '',
            isAvailable: p.isAvailable,
          });
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleFileChange = async (e) => {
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
      const payload = { ...form, price: Number(form.price) };
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        navigate(`/products/${id}`);
      } else {
        const res = await api.post('/products', payload);
        navigate(`/products/${res.data.data.product._id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Loading product..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#007BFF] mb-4">
        <ArrowLeft className="w-4 h-4 icon-directional" strokeWidth={1.5} /> Back to products
      </Link>

      <div className="card-surface p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-xl bg-[#F5F9FF] text-[#007BFF]">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1E293B]">
              {isEdit ? 'Edit Product' : 'List a Product for Sale'}
            </h1>
            <p className="text-sm text-slate-500">
              Sell local produce, handmade items, or pre-owned goods safely.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Product Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Fresh Organic Vegetable Basket"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Price (₹) *</label>
              <input
                type="number"
                required
                min={0}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="e.g. 250"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">Location *</label>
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

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              Product Image (Upload file or paste https:// URL)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-blue-300 bg-[#F5F9FF] text-[#007BFF] text-sm font-medium cursor-pointer hover:bg-blue-100/60">
                <Upload className="w-4 h-4" />
                Upload Photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                value={form.image.startsWith('data:') ? '' : form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="Or paste image URL (https://...)"
                className="input-field"
              />
            </div>
            {form.image && (
              <div className="mt-3 relative w-40 h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                <img src={form.image} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, image: '' }))}
                  className="absolute top-1 right-1 px-2 py-0.5 rounded bg-slate-900/70 text-white text-[10px]"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Description *</label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe quality, quantity, pickup details..."
              className="input-field"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
            />
            Item is currently available for buyers
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <Link to="/products" className="btn-secondary">Cancel</Link>
            <button type="submit" disabled={submitting} className="btn-primary px-6">
              {submitting ? 'Saving...' : isEdit ? 'Update Product' : 'List Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
