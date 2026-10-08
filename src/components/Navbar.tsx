import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { LanguageSelector } from './LanguageSelector';
import { Scale, LogOut, Menu, X, User, MessageSquare, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useMessageNotifications } from '@/hooks/useMessageNotifications';
import { getPhotoUrl, hasClientAvatar, clientAvatarPath } from '@/lib/lawyerPhoto';

export function Navbar() {
  const { user, signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userRole, setUserRole] = useState<string>('user');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const unreadChats = useMessageNotifications(user?.id, navigate);

  useEffect(() => {
    if (!user) return;
    supabase.from('user_roles').select('role').eq('user_id', user.id).then(({ data }) => {
      if (data?.length) {
        if (data.some(r => r.role === 'admin')) setUserRole('admin');
        else if (data.some(r => r.role === 'lawyer')) setUserRole('lawyer');
        else setUserRole('user');
      }
    });
  }, [user]);

  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!user) { setPhotoUrl(null); return; }
    let alive = true;
    const load = async () => {
      const { data } = await supabase.from('lawyers').select('profile_image').eq('user_id', user.id).maybeSingle();
      let path: string | null = (data as any)?.profile_image || null;
      if (!path && (await hasClientAvatar(user.id))) path = clientAvatarPath(user.id);
      const url = path ? await getPhotoUrl(path) : null;
      if (alive) setPhotoUrl(url ? `${url}${url.includes('?') ? '&' : '?'}v=${Date.now()}` : null);
    };
    load();
    window.addEventListener('profile-photo-changed', load);
    return () => { alive = false; window.removeEventListener('profile-photo-changed', load); };
  }, [user]);

  const avatarInner = photoUrl
    ? <img src={photoUrl} alt="Profile" className="w-full h-full rounded-full object-cover" onError={() => setPhotoUrl(null)} />
    : <User className="h-4 w-4" />;

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close mobile menu on route change
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  const primaryLinks = [
    { to: '/', label: t('nav.home'), show: true },
    { to: '/analyzer', label: t('nav.analyzer'), show: !!user },
    { to: '/lawyers', label: t('nav.marketplace'), show: !!user },
  ];

  const moreLinks = [
    { to: '/dashboard', label: t('nav.dashboard'), show: !!user },
    { to: '/lawyer-dashboard', label: t('nav.lawyer_dash'), show: !!user && userRole === 'lawyer' },
    { to: '/admin', label: t('nav.admin'), show: !!user && userRole === 'admin' },
  ].filter(l => l.show);

  const allLinks = [...primaryLinks.filter(l => l.show), ...moreLinks];

  return (
    <nav className="sticky top-0 z-50 bg-background/90 backdrop-blur-xl border-b border-accent/20 shadow-sm">
      <div className="container mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
        {/* Logo — visible on every screen */}
        <Link to="/" className="flex items-center gap-2 shrink-0 group">
          <div className="h-9 w-9 rounded-xl bg-gradient-gold flex items-center justify-center shadow-gold ring-1 ring-accent/30 group-hover:scale-105 transition-transform">
            <Scale className="h-5 w-5 text-secondary-foreground" />
          </div>
          <span className="font-display text-base sm:text-lg font-bold text-gradient-gold whitespace-nowrap">
            {t('app.title')}
          </span>
        </Link>

        {/* Desktop Nav (lg+) */}
        <div className="hidden lg:flex items-center gap-1 ml-auto mr-3">
          {primaryLinks.filter(l => l.show).map(l => (
            <Link
              key={l.to}
              to={l.to}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                isActive(l.to)
                  ? 'bg-accent/15 text-accent shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              }`}
            >
              {l.label}
            </Link>
          ))}

          {moreLinks.length > 0 && (
            <div ref={dropdownRef} className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-label="More"
                className={`flex items-center justify-center h-9 w-9 rounded-lg transition-all ${
                  dropdownOpen
                    ? 'bg-accent/15 text-accent'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                <MoreHorizontal className="h-5 w-5" />
              </button>
              {dropdownOpen && (
                <div className="absolute top-full right-0 mt-2 w-52 rounded-xl border border-accent/20 bg-popover shadow-xl py-1.5 animate-fade-in z-50">
                  {moreLinks.map(l => (
                    <Link
                      key={l.to}
                      to={l.to}
                      onClick={() => setDropdownOpen(false)}
                      className={`block px-4 py-2 text-sm transition-colors ${
                        isActive(l.to)
                          ? 'bg-accent/10 text-accent'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                      }`}
                    >
                      {l.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Actions — desktop (lg+) */}
        <div className="hidden lg:flex items-center gap-1.5">
          <LanguageSelector />
          {user ? (
            <>
              <Link to="/messages" aria-label="Messages">
                <Button variant="ghost" size="icon" className="relative h-9 w-9 text-muted-foreground hover:text-accent hover:bg-accent/10 rounded-lg">
                  <MessageSquare className="h-4 w-4" />
                  {unreadChats > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center ring-2 ring-background animate-scale-in">
                      {unreadChats > 99 ? '99+' : unreadChats}
                    </span>
                  )}
                </Button>
              </Link>
              <div ref={profileRef} className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  aria-label="Profile menu"
                  className={`h-9 w-9 inline-flex items-center justify-center rounded-full ring-1 transition-all ${
                    profileOpen
                      ? 'bg-accent text-accent-foreground ring-accent shadow-md'
                      : 'bg-muted/60 text-muted-foreground ring-border hover:bg-accent/10 hover:text-accent hover:ring-accent/40'
                  }`}
                >
                  {avatarInner}
                </button>
                {profileOpen && (
                  <div className="absolute top-full right-0 mt-2 w-48 rounded-xl border border-accent/20 bg-popover shadow-xl py-1.5 animate-fade-in z-50">
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    >
                      <User className="h-4 w-4" /> {t('nav.profile')}
                    </Link>
                    <div className="my-1 h-px bg-border" />
                    <button
                      onClick={() => { setProfileOpen(false); handleSignOut(); }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" /> {t('nav.logout')}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex gap-1.5">
              <Link to="/login"><Button variant="ghost" size="sm" className="text-xs rounded-lg">{t('nav.login')}</Button></Link>
              <Link to="/register"><Button size="sm" className="bg-gradient-gold text-secondary-foreground hover:opacity-90 text-xs rounded-lg shadow-gold">{t('nav.register')}</Button></Link>
            </div>
          )}
        </div>

        {/* Tablet + Mobile compact actions (visible < lg) */}
        <div className="flex lg:hidden items-center gap-1 ml-auto">
          <LanguageSelector />
          {user && (
            <>
              <Link to="/messages" aria-label="Messages">
                <Button variant="ghost" size="icon" className="relative h-9 w-9 text-muted-foreground hover:text-accent hover:bg-accent/10 rounded-lg">
                  <MessageSquare className="h-4 w-4" />
                  {unreadChats > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center ring-2 ring-background animate-scale-in">
                      {unreadChats > 99 ? '99+' : unreadChats}
                    </span>
                  )}
                </Button>
              </Link>
              <Link to="/profile" aria-label="Profile" className="h-9 w-9 inline-flex items-center justify-center rounded-full ring-1 ring-border bg-muted/60 text-muted-foreground hover:bg-accent/10 hover:text-accent hover:ring-accent/40 transition-all overflow-hidden">
                {avatarInner}
              </Link>
            </>
          )}
          {!user && (
            <Link to="/login" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm" className="text-xs rounded-lg">{t('nav.login')}</Button>
            </Link>
          )}
          <button
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-foreground hover:bg-muted/60 transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-accent/20 bg-background/98 backdrop-blur-xl p-4 space-y-1 animate-fade-in shadow-lg">
          {allLinks.map(l => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setMobileOpen(false)}
              className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive(l.to) ? 'bg-accent/15 text-accent' : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
              }`}
            >
              {l.label}
            </Link>
          ))}
          {user && (
            <Link to="/messages" onClick={() => setMobileOpen(false)} className="block px-4 py-2.5 rounded-lg text-sm text-muted-foreground hover:bg-muted/60 hover:text-foreground">
              {t('nav.messages') || 'Messages'}
            </Link>
          )}
          <div className="pt-3 border-t border-border mt-2">
            {user ? (
              <div className="flex gap-2">
                <Link to="/profile" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full rounded-lg">
                    <User className="h-4 w-4 mr-2" /> {t('nav.profile')}
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleSignOut} className="flex-1 text-destructive hover:bg-destructive/10 rounded-lg">
                  <LogOut className="h-4 w-4 mr-2" /> {t('nav.logout')}
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="ghost" size="sm" className="w-full rounded-lg">{t('nav.login')}</Button>
                </Link>
                <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button size="sm" className="w-full bg-gradient-gold text-secondary-foreground rounded-lg shadow-gold">{t('nav.register')}</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
