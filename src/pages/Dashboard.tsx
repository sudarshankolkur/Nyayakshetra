import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { FileText, Plus, Calendar, Globe, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Tables } from '@/integrations/supabase/types';
import PageBackdrop from '@/components/PageBackdrop';

export default function Dashboard() {
  const [cases, setCases] = useState<Tables<'cases'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const { user } = useAuth();
  const { t } = useLanguage();

  useEffect(() => {
    if (!user) return;
    supabase
      .from('cases')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setCases(data || []);
        setLoading(false);
      });
  }, [user]);

  const handleDelete = async (caseId: string) => {
    setDeleting(caseId);
    const { error } = await supabase.from('cases').delete().eq('id', caseId);
    if (error) {
      toast.error(t('dashboard.delete_error'));
    } else {
      setCases(prev => prev.filter(c => c.id !== caseId));
      toast.success(t('dashboard.deleted'));
    }
    setDeleting(null);
  };

  const handleDeleteAll = async () => {
    if (!user) return;
    const { error } = await supabase.from('cases').delete().eq('user_id', user.id);
    if (error) {
      toast.error(t('dashboard.delete_error'));
    } else {
      setCases([]);
      toast.success(t('dashboard.all_deleted'));
    }
  };

  const langLabel: Record<string, string> = { en: 'English', kn: 'ಕನ್ನಡ', hi: 'हिन्दी' };

  return (
    <PageBackdrop>
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8 animate-fade-in">
        <h1 className="font-display text-3xl font-bold text-foreground">{t('dashboard.title')}</h1>
        <div className="flex gap-2">
          {cases.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleDeleteAll}
              className="text-destructive border-destructive/30 hover:bg-destructive/10 text-xs">
              <Trash2 className="h-3.5 w-3.5 mr-1" /> {t('dashboard.clear_all')}
            </Button>
          )}
          <Link to="/analyzer">
            <Button className="bg-gradient-gold text-secondary-foreground hover:opacity-90">
              <Plus className="h-4 w-4 mr-2" /> {t('nav.analyzer')}
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-muted-foreground">Loading...</div>
      ) : cases.length === 0 ? (
        <div className="text-center py-20 glass-card rounded-2xl animate-fade-in">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">{t('dashboard.empty')}</p>
          <Link to="/analyzer">
            <Button className="mt-4 bg-gradient-gold text-secondary-foreground">{t('hero.cta')}</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {cases.map((c, i) => (
            <div key={c.id} className="glass-card rounded-xl p-5 shadow-card animate-fade-in hover:border-accent/30 transition-colors"
              style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-semibold text-foreground truncate">{c.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{c.original_text.slice(0, 150)}...</p>
                </div>
                <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                  <span className={`text-xs px-2 py-1 rounded-full ${c.status === 'completed' ? 'bg-accent/20 text-accent' : 'bg-muted text-muted-foreground'}`}>
                    {c.status}
                  </span>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(c.id)} disabled={deleting === c.id}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(c.created_at).toLocaleDateString()}</span>
                <span className="flex items-center gap-1"><Globe className="h-3 w-3" />{langLabel[c.language] || c.language}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
    </PageBackdrop>
  );
}
