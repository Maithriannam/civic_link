import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AlertBanner from '../components/AlertBanner';

export default function Login() {
  const { saveSession } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const redirectTo = location.state?.from || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user } = res.data.data;
      saveSession(token, user);
      if (user.role === 'admin' && redirectTo === '/dashboard') {
        navigate('/admin');
      } else {
        navigate(redirectTo);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center px-4 py-12">
      <div className="card-surface w-full max-w-md p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-[10px] bg-[#F5F9FF] text-[#007BFF]">
            <LogIn className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[#1E293B]">{t('auth.loginTitle')}</h1>
            <p className="text-sm text-slate-500">{t('auth.loginSub')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AlertBanner type="error" message={error} onClose={() => setError('')} />

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              {t('auth.email')}
            </label>
            <input
              type="email"
              dir="ltr"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="input-field text-start"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">
              {t('auth.password')}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>

          <button type="submit" disabled={submitting} className="w-full btn-primary py-3">
            {submitting ? t('common.loading') : t('nav.login')}
          </button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          {t('auth.noAccount')}{' '}
          <Link to="/signup" className="text-[#007BFF] font-medium hover:underline">
            {t('nav.signup')}
          </Link>
        </p>
      </div>
    </div>
  );
}
