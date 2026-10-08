import { useRef, useState } from 'react';
import { PhotoCropDialog } from './PhotoCropDialog';
import { Button } from '@/components/ui/button';
import { Camera, Loader2, Trash2, X } from 'lucide-react';
import { LawyerAvatar } from './LawyerAvatar';
import { validatePhoto } from '@/lib/lawyerPhoto';
import { toast } from 'sonner';

interface Props {
  name: string;
  currentPath?: string | null;
  previewUrl: string | null;
  onSelect: (file: File | null, preview: string | null) => void;
  onRemove?: () => void;
  busy?: boolean;
}

export function LawyerPhotoPicker({ name, currentPath, previewUrl, onSelect, onRemove, busy }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<File | null>(null);

  const handle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const err = await validatePhoto(f);
    if (err) { toast.error(err); return; }
    setPending(f);
  };

  return (
    <div className="flex items-center gap-4">
      <PhotoCropDialog file={pending} onCancel={() => setPending(null)} onSave={(f, p) => { setPending(null); onSelect(f, p); }} />
      <LawyerAvatar path={currentPath} src={previewUrl} name={name} className="w-20 h-20 text-2xl" />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => ref.current?.click()} className="border-accent/40 text-accent hover:bg-accent/10">
            {busy ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Camera className="h-3.5 w-3.5 mr-1.5" />}
            {previewUrl || currentPath ? 'Change Photo' : 'Choose Photo'}
          </Button>
          {previewUrl && (
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => onSelect(null, null)} className="text-muted-foreground">
              <X className="h-3.5 w-3.5 mr-1.5" /> Cancel
            </Button>
          )}
          {!previewUrl && currentPath && onRemove && (
            <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onRemove} className="text-destructive">
              <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">Supported formats: JPG, PNG, WEBP · Max 2 MB</p>
      </div>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handle} />
    </div>
  );
}
