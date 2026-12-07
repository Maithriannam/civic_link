import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Circle } from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AlertBanner from '../components/AlertBanner';

export default function Notifications() {
  const { setUnreadNotifications } = useAuth();
  const { t, formatDateLocal } = useLanguage();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications?limit=40');
      setNotifications(res.data?.data?.notifications || []);
      setUnreadNotifications(res.data?.data?.unreadCount || 0);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [setUnreadNotifications]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id) => {
    try {
      const res = await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadNotifications(res.data?.data?.unreadCount ?? 0);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState />;

  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1E293B]">
            {t('notifications.title')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t('notifications.subtitle')}</p>
        </div>
        {hasUnread && (
          <button onClick={handleMarkAllRead} className="btn-secondary text-xs">
            <CheckCheck className="w-4 h-4 text-[#007BFF]" strokeWidth={1.5} />
            <span>{t('notifications.markAllRead')}</span>
          </button>
        )}
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={t('notifications.emptyTitle')}
          description={t('notifications.emptyDesc')}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                !n.isRead ? 'border-blue-200 bg-[#F5F9FF]/70' : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {!n.isRead && <Circle className="w-2.5 h-2.5 fill-[#007BFF] text-[#007BFF]" />}
                  <h2 className="text-sm font-semibold text-[#1E293B]"><bdi>{n.title}</bdi></h2>
                </div>
                <p className="text-sm text-slate-600"><bdi>{n.message}</bdi></p>
                <p className="text-xs text-slate-400 tabular-nums">{formatDateLocal(n.createdAt)}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.link && (
                  <Link
                    to={n.link}
                    onClick={() => !n.isRead && handleMarkRead(n._id)}
                    className="btn-secondary text-xs px-3 py-1.5"
                  >
                    {t('common.viewAll')}
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    onClick={() => handleMarkRead(n._id)}
                    className="text-xs font-medium text-[#007BFF] hover:underline px-2"
                  >
                    {t('notifications.markRead')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
