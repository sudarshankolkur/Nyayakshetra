import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  User, Save, Briefcase, MapPin, Phone, Building, Award, Sun, Moon, LogOut,
  Trash2, KeyRound, Shield, Pencil, X, Mail, BadgeCheck, Star, Camera, Loader2, Settings, Bell, Scale, Landmark, FileText,
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { LawyerAvatar } from '@/components/LawyerAvatar';
import { PhotoCropDialog } from '@/components/PhotoCropDialog';
import { uploadLawyerPhoto, removeLawyerPhoto, hasClientAvatar, uploadClientAvatar, removeClientAvatar, clientAvatarPath, validatePhoto } from '@/lib/lawyerPhoto';
import PageBackdrop from '@/components/PageBackdrop';
import { getNotifPref, setNotifPref } from '@/hooks/useMessageNotifications';
import { Switch } from '@/components/ui/switch';
import { PasswordInput, PasswordRequirements, passwordError, friendlyAuthError } from '@/components/PasswordInput';

const PRACTICE_AREAS = ['Criminal', 'Civil', 'Corporate', 'Family', 'Cyber', 'Constitutional', 'Tax', 'Labour', 'Property', 'Consumer'];
const COURTS = ['Supreme Court', 'High Court', 'District Court', 'Sessions Court'];

const Field = ({ icon: Icon, label, children }: { icon?: any; label: string; children: React.ReactNode }) => (
  <div className="rounded-xl border border-border/60 bg-background/40 p-4 transition-all hover:border-accent/40 hover:shadow-md">
    <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground flex items-center gap-1.5">
      {Icon && <Icon className="h-3.5 w-3.5 text-accent" />} {label}
    </p>
    <div className="mt-1.5 text-sm text-foreground">{children}</div>
  </div>
);

export default function Profile() {
  const { user, signOut } = useAuth();
  const { t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [profileDraft, setProfileDraft] = useState<any>(null);
  const [lawyerProfile, setLawyerProfile] = useState<any>(null);
  const [lawyerDraft, setLawyerDraft] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('user');
  const [loading, setLoading] = useState(true);
  const [pendingCrop, setPendingCrop] = useState<File | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [clientHasPhoto, setClientHasPhoto] = useState(false);
  const [photoVer, setPhotoVer] = useState(0);
  const [saving, setSaving] = useState(false);
  const [notifOn, setNotifOn] = useState(getNotifPref());

  // Edit modes
  const [editingBasic, setEditingBasic] = useState(false);
  const [editingLawyer, setEditingLawyer] = useState(false);

  // Change password state
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Delete account state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => { if (user) hasClientAvatar(user.id).then(setClientHasPhoto); }, [user]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', user.id),
      supabase.from('lawyers').select('id, user_id, bar_registration, state, city, experience_years, practice_areas, courts, important_cases, law_firm, bio, profile_image, rating, is_approved, created_at, updated_at').eq('user_id', user.id).maybeSingle(),
    ]).then(async ([{ data: profileData }, { data: roleData }, { data: lawyerData }]) => {
      setProfile(profileData);
      setProfileDraft(profileData);
      if (roleData?.some((r: any) => r.role === 'lawyer')) setUserRole('lawyer');
      else if (roleData?.some((r: any) => r.role === 'admin')) setUserRole('admin');
      let lawyerRecord: any = lawyerData;
      if (lawyerRecord?.id) {
        // Mobile number is not part of the public lawyer listing — fetched separately
        const { data: mobile } = await (supabase as any).rpc('get_lawyer_mobile', { _lawyer_id: lawyerRecord.id });
        lawyerRecord = { ...lawyerRecord, mobile: mobile ?? null };
      }
      setLawyerProfile(lawyerRecord);
      setLawyerDraft(lawyerRecord);
      setLoading(false);
    });
  }, [user]);

  const toggleArrayItem = (arr: string[], item: string) =>
    arr.includes(item) ? arr.filter(a => a !== item) : [...arr, item];

  const handleSaveBasic = async () => {
    if (!profileDraft) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      full_name: profileDraft.full_name,
      username: profileDraft.username,
      preferred_language: profileDraft.preferred_language,
    }).eq('user_id', user!.id);
    if (error) toast.error(error.message);
    else {
      toast.success(t('profile.saved'));
      setProfile(profileDraft);
      setEditingBasic(false);
    }
    setSaving(false);
  };

  const handleSaveLawyer = async () => {
    if (!lawyerDraft) return;
    setSaving(true);
    const { error } = await supabase.from('lawyers').update({
      bio: lawyerDraft.bio,
      law_firm: lawyerDraft.law_firm,
      mobile: lawyerDraft.mobile,
      city: lawyerDraft.city,
      state: lawyerDraft.state,
      important_cases: lawyerDraft.important_cases,
      practice_areas: lawyerDraft.practice_areas,
      courts: lawyerDraft.courts,
      experience_years: lawyerDraft.experience_years,
    } as any).eq('id', lawyerDraft.id);
    if (error) toast.error(error.message);
    else {
      toast.success(t('profile.saved_professional'));
      setLawyerProfile(lawyerDraft);
      setEditingLawyer(false);
    }
    setSaving(false);
  };

  const notifyPhoto = () => window.dispatchEvent(new Event('profile-photo-changed'));

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const err = await validatePhoto(f);
    if (err) { toast.error(err); return; }
    setPendingCrop(f);
  };

  const savePhoto = async (file: File) => {
    if (!user) return;
    setPhotoBusy(true);
    try {
      if (userRole === 'lawyer' && lawyerProfile) {
        const path = await uploadLawyerPhoto(user.id, file);
        const { error } = await supabase.from('lawyers').update({ profile_image: path } as any).eq('id', lawyerProfile.id);
        if (error) { await removeLawyerPhoto(path); throw new Error('Could not save your photo. Please try again.'); }
        await removeLawyerPhoto(lawyerProfile.profile_image);
        setLawyerProfile({ ...lawyerProfile, profile_image: path });
        setLawyerDraft((d: any) => ({ ...d, profile_image: path }));
      } else {
        await uploadClientAvatar(user.id, file);
        setClientHasPhoto(true);
      }
      setPhotoVer(v => v + 1);
      notifyPhoto();
      toast.success('Profile photo uploaded successfully.');
    } catch (e: any) {
      toast.error(e.message || 'Profile photo upload failed. Please try again.');
    } finally { setPhotoBusy(false); }
  };

  const removePhoto = async () => {
    if (!user) return;
    setPhotoBusy(true);
    if (userRole === 'lawyer' && lawyerProfile) {
      const { error } = await supabase.from('lawyers').update({ profile_image: null } as any).eq('id', lawyerProfile.id);
      if (error) { toast.error('Could not remove your photo. Please try again.'); setPhotoBusy(false); return; }
      await removeLawyerPhoto(lawyerProfile.profile_image);
      setLawyerProfile({ ...lawyerProfile, profile_image: null });
      setLawyerDraft((d: any) => ({ ...d, profile_image: null }));
    } else {
      await removeClientAvatar(user.id);
      setClientHasPhoto(false);
    }
    setPhotoVer(v => v + 1);
    notifyPhoto();
    toast.success('Profile photo removed.');
    setPhotoBusy(false);
  };

  const myPhotoPath = userRole === 'lawyer'
    ? lawyerProfile?.profile_image || null
    : (clientHasPhoto && user ? clientAvatarPath(user.id) : null);

  const handleLogout = async () => {
    await signOut();
    navigate('/');
    toast.success(t('profile.logged_out'));
  };

  const handleChangePassword = async () => {
    const pErr = passwordError(newPassword);
    if (pErr) { toast.error(pErr); return; }
    if (newPassword !== confirmPassword) { toast.error(t('profile.password_mismatch')); return; }
    setChangingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) toast.error(friendlyAuthError(error, 'Could not change your password. Please try again.'));
    else {
      toast.success(t('profile.password_changed'));
      setNewPassword(''); setConfirmPassword(''); setShowChangePassword(false);
    }
    setChangingPassword(false);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') { toast.error(t('profile.type_delete')); return; }
    setDeletingAccount(true);
    const { data, error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    if (error || (data as any)?.error) {
      toast.error((data as any)?.error || 'Could not delete the account. Please try again.');
      setDeletingAccount(false);
      return;
    }
    await signOut();
    navigate('/');
    toast.success(t('profile.account_deleted'));
    setDeletingAccount(false);
  };

  if (loading) return <div className="text-center py-20 text-muted-foreground">Loading...</div>;

  const displayName = profile?.full_name || profile?.username || user?.email?.split('@')[0] || 'User';
  const initial = displayName.charAt(0).toUpperCase();
  const memberSince = profile?.created_at ? new Date(profile.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : '';

  const editing = editingBasic || editingLawyer;
  const startEdit = () => {
    setProfileDraft(profile); setEditingBasic(true);
    if (userRole === 'lawyer' && lawyerProfile) { setLawyerDraft(lawyerProfile); setEditingLawyer(true); }
    setTimeout(() => document.getElementById('profile-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };
  const cancelEdit = () => { setProfileDraft(profile); setLawyerDraft(lawyerProfile); setEditingBasic(false); setEditingLawyer(false); };
  const saveAll = async () => {
    if (editingBasic) await handleSaveBasic();
    if (editingLawyer) await handleSaveLawyer();
  };

  const empty = <span className="text-muted-foreground italic">Not set</span>;

  return (
    <PageBackdrop>
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <PhotoCropDialog file={pendingCrop} onCancel={() => setPendingCrop(null)} onSave={(f) => { setPendingCrop(null); savePhoto(f); }} />
      <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pickPhoto} />

      {/* Header */}
      <div className="relative overflow-hidden glass-card rounded-3xl mb-6 animate-fade-in border-accent/25 shadow-card">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-gold" />
        <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-accent/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-primary/15 blur-3xl pointer-events-none" />

        <div className="absolute right-4 top-4 z-10">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="border-accent/40 text-accent hover:bg-accent/10 bg-background/60 backdrop-blur group">
                <Settings className="h-4 w-4 mr-2 transition-transform duration-500 group-hover:rotate-90" /> Settings
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 animate-scale-in">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Account settings</DropdownMenuLabel>
              <DropdownMenuItem onClick={startEdit}><Pencil className="h-4 w-4 mr-2 text-accent" /> Edit Profile</DropdownMenuItem>
              <DropdownMenuItem onClick={() => photoInputRef.current?.click()}><Camera className="h-4 w-4 mr-2 text-accent" /> Change Photo</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowChangePassword(true)}><KeyRound className="h-4 w-4 mr-2 text-accent" /> {t('profile.change_password')}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? <Sun className="h-4 w-4 mr-2 text-accent" /> : <Moon className="h-4 w-4 mr-2 text-accent" />}
                {theme === 'dark' ? t('profile.light_mode') : t('profile.dark_mode')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={(e) => { e.preventDefault(); const v = !notifOn; setNotifOn(v); setNotifPref(v); toast.success(v ? 'Notifications turned on' : 'Notifications turned off'); }}>
                <Bell className="h-4 w-4 mr-2 text-accent" /> Notifications
                <Switch checked={notifOn} className="ml-auto pointer-events-none scale-75" />
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}><LogOut className="h-4 w-4 mr-2" /> {t('profile.logout')}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowDeleteConfirm(true)} className="text-destructive focus:text-destructive">
                <Trash2 className="h-4 w-4 mr-2" /> {t('profile.delete_account')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="relative flex flex-col md:flex-row items-center md:items-center gap-6 md:gap-8 p-6 sm:p-8 pt-16 md:pt-8">
          <div className="flex flex-col items-center gap-2 shrink-0">
            <div className="relative group">
              <div className="absolute -inset-1.5 rounded-full bg-gradient-gold opacity-70 blur-md group-hover:opacity-100 transition-opacity" />
              {myPhotoPath ? (
                <LawyerAvatar key={photoVer} path={myPhotoPath} name={displayName} className="relative w-36 h-36 sm:w-40 sm:h-40 text-5xl ring-4 ring-background border-0 shadow-xl" />
              ) : (
                <button type="button" onClick={() => photoInputRef.current?.click()} aria-label="Add profile photo"
                  className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-gradient-gold flex items-center justify-center text-secondary-foreground text-6xl font-display font-bold ring-4 ring-background shadow-xl">
                  {initial}
                </button>
              )}
              <button type="button" disabled={photoBusy} onClick={() => photoInputRef.current?.click()} aria-label="Change photo"
                className="absolute bottom-2 right-2 h-10 w-10 rounded-full bg-accent text-accent-foreground flex items-center justify-center shadow-md ring-2 ring-background hover:scale-110 transition-transform">
                {photoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              </button>
            </div>
            {myPhotoPath && (
              <button type="button" disabled={photoBusy} onClick={removePhoto} className="text-[11px] text-muted-foreground hover:text-destructive inline-flex items-center gap-1">
                <Trash2 className="h-3 w-3" /> Remove photo
              </button>
            )}
          </div>

          <div className="flex-1 min-w-0 text-center md:text-left">
            <p className="text-[10px] uppercase tracking-[0.3em] text-accent">{userRole === 'lawyer' ? 'Advocate Profile' : 'My Profile'}</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground mt-1 truncate">{displayName}</h1>
            <p className="text-sm text-muted-foreground mt-2 flex items-center justify-center md:justify-start gap-2">
              <Mail className="h-4 w-4 text-accent" /> {user?.email}
            </p>
            {userRole === 'lawyer' && lawyerProfile && (lawyerProfile.city || lawyerProfile.state) && (
              <p className="text-sm text-muted-foreground mt-1 flex items-center justify-center md:justify-start gap-2">
                <MapPin className="h-4 w-4 text-accent" /> {[lawyerProfile.city, lawyerProfile.state].filter(Boolean).join(', ')}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mt-4">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-accent/15 text-accent text-xs font-semibold capitalize">
                <BadgeCheck className="h-3.5 w-3.5" /> {userRole}
              </span>
              {memberSince && <span className="px-3 py-1 rounded-full bg-muted text-xs text-muted-foreground">Member since {memberSince}</span>}
              {userRole === 'lawyer' && lawyerProfile && (
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${lawyerProfile.is_approved ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-600'}`}>
                  {lawyerProfile.is_approved ? t('profile.approved') : t('profile.pending')}
                </span>
              )}
            </div>

            {userRole === 'lawyer' && lawyerProfile && (
              <div className="grid grid-cols-3 gap-3 mt-5 max-w-md mx-auto md:mx-0">
                {[
                  { l: 'Experience', v: `${lawyerProfile.experience_years || 0} yrs` },
                  { l: 'Rating', v: Number(lawyerProfile.rating || 0).toFixed(1) },
                  { l: 'Areas', v: (lawyerProfile.practice_areas || []).length },
                ].map((s, i) => (
                  <div key={s.l} className="rounded-xl border border-accent/20 bg-background/50 p-3 text-center animate-fade-in hover:-translate-y-0.5 transition-transform" style={{ animationDelay: `${0.1 + i * 0.05}s`, animationFillMode: 'both' }}>
                    <p className="font-display text-lg font-bold text-foreground">{s.v}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.l}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Edit bar */}
      {editing && (
        <div className="sticky top-16 z-20 mb-6 glass-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-accent/40 animate-scale-in">
          <p className="text-sm text-foreground flex items-center gap-2"><Pencil className="h-4 w-4 text-accent" /> You are editing your profile</p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={cancelEdit}><X className="h-4 w-4 mr-1" /> {t('profile.cancel')}</Button>
            <Button size="sm" onClick={saveAll} disabled={saving} className="bg-gradient-gold text-secondary-foreground hover:opacity-90">
              <Save className="h-4 w-4 mr-1" /> {saving ? t('profile.saving') : t('profile.save')}
            </Button>
          </div>
        </div>
      )}

      <div id="profile-details" className="scroll-mt-24 space-y-6">
        {/* Basic info */}
        <section className="glass-card rounded-2xl p-6 animate-fade-in" style={{ animationDelay: '0.1s', animationFillMode: 'both' }}>
          <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
            <User className="h-5 w-5 text-accent" /> {t('profile.basic_info')}
            <span className="flex-1 h-px bg-gradient-to-r from-accent/40 to-transparent ml-2" />
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field icon={User} label={t('auth.fullname')}>
              {editingBasic ? <Input value={profileDraft?.full_name || ''} onChange={e => setProfileDraft({ ...profileDraft, full_name: e.target.value })} className="bg-muted border-border text-sm h-9" /> : (profile?.full_name || empty)}
            </Field>
            <Field icon={BadgeCheck} label={t('auth.username')}>
              {editingBasic ? <Input value={profileDraft?.username || ''} onChange={e => setProfileDraft({ ...profileDraft, username: e.target.value })} className="bg-muted border-border text-sm h-9" /> : profile?.username}
            </Field>
            <Field icon={Mail} label={t('auth.email')}><span className="break-all">{user?.email}</span></Field>
          </div>
        </section>

        {/* Professional */}
        {userRole === 'lawyer' && lawyerProfile && (
          <section className="glass-card rounded-2xl p-6 animate-fade-in" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
            <h2 className="font-display text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
              <Briefcase className="h-5 w-5 text-accent" /> {t('profile.professional')}
              <span className="flex-1 h-px bg-gradient-to-r from-accent/40 to-transparent ml-2" />
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Field icon={Phone} label={t('auth.mobile')}>
                {editingLawyer ? <Input value={lawyerDraft.mobile || ''} onChange={e => setLawyerDraft({ ...lawyerDraft, mobile: e.target.value })} className="bg-muted border-border text-sm h-9" /> : (lawyerProfile.mobile || empty)}
              </Field>
              <Field icon={Building} label={t('auth.law_firm')}>
                {editingLawyer ? <Input value={lawyerDraft.law_firm || ''} onChange={e => setLawyerDraft({ ...lawyerDraft, law_firm: e.target.value })} className="bg-muted border-border text-sm h-9" /> : (lawyerProfile.law_firm || empty)}
              </Field>
              <Field icon={MapPin} label={t('auth.city')}>
                {editingLawyer ? <Input value={lawyerDraft.city || ''} onChange={e => setLawyerDraft({ ...lawyerDraft, city: e.target.value })} className="bg-muted border-border text-sm h-9" /> : (lawyerProfile.city || empty)}
              </Field>
              <Field icon={Briefcase} label={t('auth.experience')}>
                {editingLawyer ? <Input type="number" value={lawyerDraft.experience_years || 0} onChange={e => setLawyerDraft({ ...lawyerDraft, experience_years: parseInt(e.target.value) || 0 })} className="bg-muted border-border text-sm h-9" /> : `${lawyerProfile.experience_years || 0} years`}
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <Field icon={Scale} label={t('auth.practice_areas')}>
                <div className="flex flex-wrap gap-2 mt-1">
                  {(editingLawyer ? PRACTICE_AREAS : (lawyerProfile.practice_areas || [])).map((area: string) => {
                    const active = (lawyerDraft?.practice_areas || []).includes(area);
                    return editingLawyer ? (
                      <button key={area} type="button" onClick={() => setLawyerDraft({ ...lawyerDraft, practice_areas: toggleArrayItem(lawyerDraft.practice_areas || [], area) })}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${active ? 'bg-accent text-accent-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent/50'}`}>{area}</button>
                    ) : <span key={area} className="px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium">{area}</span>;
                  })}
                  {!editingLawyer && (lawyerProfile.practice_areas || []).length === 0 && empty}
                </div>
              </Field>
              <Field icon={Landmark} label={t('auth.courts')}>
                <div className="flex flex-wrap gap-2 mt-1">
                  {(editingLawyer ? COURTS : (lawyerProfile.courts || [])).map((court: string) => {
                    const active = (lawyerDraft?.courts || []).includes(court);
                    return editingLawyer ? (
                      <button key={court} type="button" onClick={() => setLawyerDraft({ ...lawyerDraft, courts: toggleArrayItem(lawyerDraft.courts || [], court) })}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all border ${active ? 'bg-accent text-accent-foreground border-accent' : 'border-border text-muted-foreground hover:border-accent/50'}`}>{court}</button>
                    ) : <span key={court} className="px-3 py-1 rounded-full bg-muted text-foreground text-xs font-medium">{court}</span>;
                  })}
                  {!editingLawyer && (lawyerProfile.courts || []).length === 0 && empty}
                </div>
              </Field>
              <Field icon={FileText} label={t('auth.bio')}>
                {editingLawyer ? <Textarea value={lawyerDraft.bio || ''} onChange={e => setLawyerDraft({ ...lawyerDraft, bio: e.target.value })} rows={3} className="bg-muted border-border resize-none text-sm" /> : <p className="whitespace-pre-wrap">{lawyerProfile.bio || empty}</p>}
              </Field>
              <Field icon={Award} label={t('auth.important_cases')}>
                {editingLawyer ? <Textarea value={lawyerDraft.important_cases || ''} onChange={e => setLawyerDraft({ ...lawyerDraft, important_cases: e.target.value })} rows={3} className="bg-muted border-border resize-none text-sm" /> : <p className="whitespace-pre-wrap">{lawyerProfile.important_cases || empty}</p>}
              </Field>
            </div>
            <div className="mt-4">
              <Field icon={Shield} label={t('auth.bar_registration')}><span className="font-mono">{lawyerProfile.bar_registration}</span></Field>
            </div>
          </section>
        )}
      </div>

      {/* Change password dialog */}
      <Dialog open={showChangePassword} onOpenChange={(o) => { setShowChangePassword(o); if (!o) { setNewPassword(''); setConfirmPassword(''); } }}>
        <DialogContent className="max-w-md border-accent/30">
          <DialogHeader><DialogTitle className="font-display flex items-center gap-2"><KeyRound className="h-5 w-5 text-accent" /> {t('profile.change_password')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground">{t('profile.new_password')}</Label>
              <PasswordInput value={newPassword} onChange={e => setNewPassword(e.target.value)} className="mt-1 bg-muted border-border text-sm" placeholder={t('profile.new_password_placeholder')} />
              <PasswordRequirements value={newPassword} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">{t('profile.confirm_password')}</Label>
              <PasswordInput value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="mt-1 bg-muted border-border text-sm" placeholder={t('profile.confirm_password_placeholder')} />
            </div>
            <Button onClick={handleChangePassword} disabled={changingPassword} className="w-full bg-gradient-gold text-secondary-foreground hover:opacity-90">
              {changingPassword ? t('profile.saving') : t('profile.update_password')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete account dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={(o) => { setShowDeleteConfirm(o); if (!o) setDeleteConfirmText(''); }}>
        <DialogContent className="max-w-md border-destructive/40">
          <DialogHeader><DialogTitle className="font-display flex items-center gap-2 text-destructive"><Trash2 className="h-5 w-5" /> {t('profile.delete_account')}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-destructive">{t('profile.delete_warning')}</p>
            <div>
              <Label className="text-xs text-destructive">{t('profile.type_delete_confirm')}</Label>
              <Input value={deleteConfirmText} onChange={e => setDeleteConfirmText(e.target.value)} className="mt-1 border-destructive/30 text-sm" placeholder="DELETE" />
            </div>
            <Button onClick={handleDeleteAccount} disabled={deletingAccount || deleteConfirmText !== 'DELETE'} className="w-full bg-destructive text-destructive-foreground hover:opacity-90">
              {deletingAccount ? t('profile.deleting') : t('profile.confirm_delete')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </PageBackdrop>
  );
}
