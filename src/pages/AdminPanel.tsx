import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Users, Briefcase, BookOpen, Check, X, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminPanel() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [users, setUsers] = useState<any[]>([]);
  const [lawyers, setLawyers] = useState<any[]>([]);
  const [ipcSections, setIpcSections] = useState<any[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!user) return;
    // Check admin role
    supabase.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle()
      .then(({ data }) => {
        setIsAdmin(!!data);
        if (data) loadAll();
        else setLoading(false);
      });
  }, [user]);

  const loadAll = async () => {
    const [profilesRes, lawyersRes, ipcRes, casesRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('lawyers').select('id, user_id, bar_registration, state, city, experience_years, practice_areas, courts, important_cases, law_firm, bio, profile_image, rating, is_approved, created_at, updated_at').order('created_at', { ascending: false }),
      supabase.from('ipc_sections').select('*').order('section_number'),
      supabase.from('cases').select('*').order('created_at', { ascending: false }).limit(50),
    ]);
    
    // Enrich lawyers with profile names
    const lawyerData = lawyersRes.data || [];
    if (lawyerData.length > 0) {
      const userIds = lawyerData.map((l: any) => l.user_id);
      const { data: lProfiles } = await supabase.from('profiles').select('user_id, full_name, username').in('user_id', userIds);
      const profileMap = new Map((lProfiles || []).map((p: any) => [p.user_id, p]));
      setLawyers(lawyerData.map((l: any) => ({ ...l, profiles: profileMap.get(l.user_id) || null })));
    } else {
      setLawyers([]);
    }
    
    setUsers(profilesRes.data || []);
    setIpcSections(ipcRes.data || []);
    setCases(casesRes.data || []);
    setLoading(false);
  };

  const approveLawyer = async (id: string, approved: boolean) => {
    const { error } = await supabase.from('lawyers').update({ is_approved: approved } as any).eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success(approved ? 'Lawyer approved!' : 'Lawyer disapproved');
      setLawyers(lawyers.map(l => l.id === id ? { ...l, is_approved: approved } : l));
    }
  };

  const deleteLawyer = async (id: string) => {
    const { error } = await supabase.from('lawyers').delete().eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success(t('toast.lawyer_removed'));
      setLawyers(lawyers.filter(l => l.id !== id));
    }
  };

  if (loading) return <div className="text-center py-20 text-muted-foreground">Loading...</div>;

  if (!isAdmin) return (
    <div className="container mx-auto px-4 py-20 text-center">
      <Shield className="h-12 w-12 text-destructive mx-auto mb-4" />
      <h1 className="font-display text-2xl font-bold text-foreground">Access Denied</h1>
      <p className="text-muted-foreground mt-2">You need admin privileges to access this page.</p>
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center gap-3 mb-8 animate-fade-in">
        <Shield className="h-8 w-8 text-accent" />
        <h1 className="font-display text-3xl font-bold text-foreground">{t('admin.title')}</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { icon: Users, label: 'Users', val: users.length },
          { icon: Briefcase, label: 'Lawyers', val: lawyers.length },
          { icon: BookOpen, label: 'IPC Sections', val: ipcSections.length },
          { icon: Shield, label: 'Cases', val: cases.length },
        ].map((s, i) => (
          <div key={i} className="glass-card rounded-xl p-4 text-center animate-fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
            <s.icon className="h-6 w-6 text-accent mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">{s.val}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="lawyers" className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <TabsList className="bg-muted border border-border">
          <TabsTrigger value="lawyers">Lawyers</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="ipc">IPC Database</TabsTrigger>
          <TabsTrigger value="cases">Cases</TabsTrigger>
        </TabsList>

        <TabsContent value="lawyers" className="mt-4">
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-muted-foreground font-medium">Name</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Bar Reg.</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Location</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Status</th>
                    <th className="text-right p-3 text-muted-foreground font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {lawyers.map(l => (
                    <tr key={l.id} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="p-3 text-foreground">{(l.profiles as any)?.full_name || 'N/A'}</td>
                      <td className="p-3 text-muted-foreground">{l.bar_registration}</td>
                      <td className="p-3 text-muted-foreground">{l.city}, {l.state}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs ${l.is_approved ? 'bg-accent/10 text-accent' : 'bg-destructive/10 text-destructive'}`}>
                          {l.is_approved ? 'Approved' : 'Pending'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex gap-1 justify-end">
                          {!l.is_approved && (
                            <Button size="sm" variant="ghost" onClick={() => approveLawyer(l.id, true)} className="text-accent hover:text-accent">
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          {l.is_approved && (
                            <Button size="sm" variant="ghost" onClick={() => approveLawyer(l.id, false)} className="text-muted-foreground">
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => deleteLawyer(l.id)} className="text-destructive hover:text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="users" className="mt-4">
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-muted-foreground font-medium">Name</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Username</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Role</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="p-3 text-foreground">{u.full_name || 'N/A'}</td>
                      <td className="p-3 text-muted-foreground">{u.username}</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent text-xs">{u.role}</span></td>
                      <td className="p-3 text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="ipc" className="mt-4">
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-muted-foreground font-medium">Section</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Title</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Punishment</th>
                  </tr>
                </thead>
                <tbody>
                  {ipcSections.map(s => (
                    <tr key={s.id} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="p-3 text-accent font-medium">{s.section_number}</td>
                      <td className="p-3 text-foreground">{s.title}</td>
                      <td className="p-3 text-muted-foreground text-xs">{s.punishment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="cases" className="mt-4">
          <div className="glass-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-3 text-muted-foreground font-medium">Title</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Status</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Language</th>
                    <th className="text-left p-3 text-muted-foreground font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {cases.map(c => (
                    <tr key={c.id} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="p-3 text-foreground truncate max-w-[200px]">{c.title}</td>
                      <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent text-xs">{c.status}</span></td>
                      <td className="p-3 text-muted-foreground">{c.language}</td>
                      <td className="p-3 text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
