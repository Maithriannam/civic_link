import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AlertBanner from '../components/AlertBanner';

export default function Signup() {
  const { saveSession } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'citizen',
    phone: '',
    location: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/auth/signup', {
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        phone: form.phone,
        location: form.location,
      });
      const { token, user } = res.data.data;
      saveSession(token, user);
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 py-12">
      <div className="card-surface w-full max-w-lg p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-[10px] bg-[#F5F9FF] text-[#007BFF]">
            <UserPlus className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[#1E293B]">{t('auth.signupTitle')}</h1>
            <p className="text-sm text-slate-500">{t('auth.signupSub')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1.5">
              {t('auth.joiningAs')}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'citizen', label: t('auth.citizen'), desc: t('auth.citizenDesc') },
                { value: 'provider', label: t('auth.provider'), desc: t('auth.providerDesc') },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, role: opt.value }))}
                  className={`p-3 rounded-[10px] border text-start transition-colors ${
                    form.role === opt.value
                      ? 'border-[#007BFF] bg-[#F5F9FF] ring-2 ring-[#007BFF]/20'
                      : 'border-slate-900/10 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#1E293B]">{opt.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">
                {t('auth.fullName')} *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">
                {t('auth.phone')}
              </label>
              <input
                type="tel"
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field text-start"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              {t('auth.email')} *
            </label>
            <input
              type="email"
              dir="ltr"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field text-start"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              {t('auth.location')}
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">
                {t('auth.password')} *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1">
                {t('auth.confirmPassword')} *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="w-full btn-primary py-3">
            {submitting ? t('common.loading') : t('home.createAccount')}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          {t('auth.haveAccount')}{' '}
          <Link to="/login" className="text-[#007BFF] font-medium hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </div>
  );
}
