import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  ChevronDown,
  FileText,
  HandHeart,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const { user, unreadNotifications, logout } = useAuth();
  const { t, formatNumber } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    setUserMenuOpen(false);
    navigate('/login');
  };

  const navItems = [
    { to: '/jobs', label: t('nav.jobs'), icon: Briefcase },
    { to: '/services', label: t('nav.services'), icon: Wrench },
    { to: '/products', label: t('nav.products'), icon: ShoppingBag },
    { to: '/forum', label: t('nav.community'), icon: MessageSquare },
    { to: '/help', label: t('nav.help'), icon: HandHeart },
  ];

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[8px] text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'bg-[#F5F9FF] text-[#007BFF]'
        : 'text-slate-600 hover:text-[#1E293B] hover:bg-slate-50'
    }`;

  const menuItemClass =
    'flex items-center gap-2.5 w-full px-3.5 py-2 text-sm text-[#1E293B] hover:bg-[#F5F9FF] hover:text-[#007BFF] transition-colors text-start';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-900/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <img src="/logo.svg" alt="CivicLink" className="w-8 h-8 object-contain rounded-[8px]" />
            <div className="text-start">
              <span className="text-base font-semibold tracking-tight text-[#1E293B] block leading-tight whitespace-nowrap">
                {t('brand.name')}
              </span>
              <span className="hidden sm:block text-[11px] leading-tight text-slate-500 whitespace-nowrap">
                {t('brand.tagline')}
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} className={linkClass}>
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <LanguageSwitcher />

            {user ? (
              <>
                <Link
                  to="/notifications"
                  className="relative p-2 rounded-[8px] text-slate-600 hover:text-[#007BFF] hover:bg-[#F5F9FF] transition-colors shrink-0"
                  aria-label={t('nav.notifications')}
                >
                  <Bell className="w-4 h-4" strokeWidth={1.5} />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-0.5 -end-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#007BFF] text-white text-[10px] font-medium tabular-nums flex items-center justify-center">
                      {unreadNotifications > 99 ? '99+' : formatNumber(unreadNotifications)}
                    </span>
                  )}
                </Link>

                <div className="relative" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-expanded={userMenuOpen}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] control-pill text-sm font-medium hover:border-[#007BFF] transition-colors whitespace-nowrap"
                  >
                    <User className="w-4 h-4 text-[#007BFF] shrink-0" strokeWidth={1.5} />
                    <bdi className="max-w-[120px] truncate">{user.name}</bdi>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.5} />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute end-0 mt-2 w-56 card-surface py-1.5 z-50 shadow-lg">
                      <Link
                        to="/dashboard"
                        onClick={() => setUserMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <LayoutDashboard className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>{t('nav.dashboard')}</span>
                      </Link>
                      <Link
                        to="/requests"
                        onClick={() => setUserMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <Inbox className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>{t('nav.requests')}</span>
                      </Link>
                      <Link
                        to="/applications"
                        onClick={() => setUserMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <FileText className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>{t('nav.applications')}</span>
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        className={menuItemClass}
                      >
                        <User className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                        <span>{t('nav.profile')}</span>
                      </Link>
                      {user.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setUserMenuOpen(false)}
                          className={menuItemClass}
                        >
                          <ShieldCheck className="w-4 h-4 text-[#007BFF] shrink-0" strokeWidth={1.5} />
                          <span>{t('nav.admin')}</span>
                        </Link>
                      )}
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2.5 w-full px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors text-start"
                      >
                        <LogOut className="w-4 h-4 icon-directional shrink-0" strokeWidth={1.5} />
                        <span>{t('nav.logout')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-2 rounded-[8px] text-sm font-medium text-slate-600 hover:text-[#1E293B] transition-colors whitespace-nowrap"
                >
                  {t('nav.login')}
                </Link>
                <Link to="/signup" className="btn-primary py-2 whitespace-nowrap">
                  {t('nav.signup')}
                </Link>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher compact />
            {user && (
              <Link
                to="/notifications"
                className="relative p-2 rounded-[8px] text-slate-600 hover:bg-slate-100"
                aria-label={t('nav.notifications')}
              >
                <Bell className="w-4 h-4" strokeWidth={1.5} />
                {unreadNotifications > 0 && (
                  <span className="absolute top-0.5 end-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#007BFF] text-white text-[10px] font-medium tabular-nums flex items-center justify-center">
                    {formatNumber(unreadNotifications)}
                  </span>
                )}
              </Link>
            )}
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="p-2 rounded-[8px] border border-slate-900/10 text-[#1E293B] hover:bg-slate-50"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? (
                <X className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-900/[0.08] bg-white px-4 py-4 space-y-2">
          <div className="grid grid-cols-1 gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={linkClass}
                >
                  <Icon className="w-4 h-4" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
          <div className="pt-3 border-t border-slate-100 space-y-2">
            {user ? (
              <>
                <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={linkClass}>
                  <LayoutDashboard className="w-4 h-4" strokeWidth={1.5} />
                  <span>{t('nav.dashboard')}</span>
                </NavLink>
                <NavLink to="/applications" onClick={() => setMobileOpen(false)} className={linkClass}>
                  <FileText className="w-4 h-4" strokeWidth={1.5} />
                  <span>{t('nav.applications')}</span>
                </NavLink>
                <NavLink to="/requests" onClick={() => setMobileOpen(false)} className={linkClass}>
                  <Inbox className="w-4 h-4" strokeWidth={1.5} />
                  <span>{t('nav.requests')}</span>
                </NavLink>
                <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={linkClass}>
                  <User className="w-4 h-4" strokeWidth={1.5} />
                  <bdi>{user.name}</bdi>
                </NavLink>
                {user.role === 'admin' && (
                  <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={linkClass}>
                    <ShieldCheck className="w-4 h-4 text-[#007BFF]" strokeWidth={1.5} />
                    <span>{t('nav.admin')}</span>
                  </NavLink>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full btn-secondary text-red-600 border-red-200 hover:bg-red-50"
                >
                  <LogOut className="w-4 h-4 icon-directional" strokeWidth={1.5} />
                  <span>{t('nav.logout')}</span>
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary">
                  {t('nav.login')}
                </Link>
                <Link to="/signup" onClick={() => setMobileOpen(false)} className="btn-primary">
                  {t('nav.signup')}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
