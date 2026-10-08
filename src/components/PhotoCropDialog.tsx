import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { ZoomIn, ZoomOut, Move, Check } from 'lucide-react';

const FRAME = 260; // on-screen crop circle size (px)
const OUT = 512;   // saved image size (px)

interface Props {
  file: File | null;
  onCancel: () => void;
  onSave: (file: File, preview: string) => void;
}

/** Drag + zoom a photo inside a circular frame; saves an undistorted square crop. */
export function PhotoCropDialog({ file, onCancel, onSave }: Props) {
  const [src, setSrc] = useState<string | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ id: number; sx: number; sy: number; ox: number; oy: number } | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!file) { setSrc(null); setImg(null); return; }
    const u = URL.createObjectURL(file);
    setSrc(u); setZoom(1); setPos({ x: 0, y: 0 });
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = u;
    return () => URL.revokeObjectURL(u);
  }, [file]);

  // base scale: image covers the frame (aspect ratio preserved)
  const base = img ? Math.max(FRAME / img.naturalWidth, FRAME / img.naturalHeight) : 1;
  const scale = base * zoom;
  const w = img ? img.naturalWidth * scale : 0;
  const h = img ? img.naturalHeight * scale : 0;

  const clamp = (p: { x: number; y: number }, ww = w, hh = h) => ({
    x: Math.min((ww - FRAME) / 2, Math.max(-(ww - FRAME) / 2, p.x)),
    y: Math.min((hh - FRAME) / 2, Math.max(-(hh - FRAME) / 2, p.y)),
  });

  const setZoomSafe = (z: number) => {
    const nz = Math.min(4, Math.max(1, z));
    setZoom(nz);
    if (img) setPos((p) => clamp(p, img.naturalWidth * base * nz, img.naturalHeight * base * nz));
  };

  const draw = (canvas: HTMLCanvasElement, size: number) => {
    if (!img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = size; canvas.height = size;
    // source rect in natural pixels corresponding to the frame
    const sw = FRAME / scale;
    const sx = img.naturalWidth / 2 - (FRAME / 2 + pos.x) / scale;
    const sy = img.naturalHeight / 2 - (FRAME / 2 + pos.y) / scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, sx, sy, sw, sw, 0, 0, size, size);
  };

  useEffect(() => { if (previewRef.current) draw(previewRef.current, 96); });

  const save = () => {
    if (!img) return;
    const c = document.createElement('canvas');
    draw(c, OUT);
    c.toBlob((b) => {
      if (!b) return;
      const f = new File([b], 'photo.jpg', { type: 'image/jpeg' });
      onSave(f, URL.createObjectURL(f));
    }, 'image/jpeg', 0.92);
  };

  return (
    <Dialog open={!!file} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Adjust Profile Photo</DialogTitle>
          <DialogDescription className="flex items-center gap-1.5"><Move className="h-3.5 w-3.5" /> Drag the photo to position it, and zoom to fit.</DialogDescription>
        </DialogHeader>

        <div
          className="relative mx-auto overflow-hidden rounded-xl bg-muted touch-none select-none cursor-grab active:cursor-grabbing"
          style={{ width: FRAME + 40, height: FRAME + 40 }}
          onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y }; }}
          onPointerMove={(e) => { const d = drag.current; if (!d || d.id !== e.pointerId) return; setPos(clamp({ x: d.ox + e.clientX - d.sx, y: d.oy + e.clientY - d.sy })); }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onWheel={(e) => setZoomSafe(zoom - e.deltaY * 0.002)}
        >
          {src && img && (
            <img src={src} alt="" draggable={false} className="absolute left-1/2 top-1/2 max-w-none pointer-events-none"
              style={{ width: w, height: h, transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))` }} />
          )}
          {/* circular crop frame with dimmed outside */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent"
            style={{ width: FRAME, height: FRAME, boxShadow: '0 0 0 9999px hsl(var(--background) / 0.65)' }} />
        </div>

        <div className="flex items-center gap-3">
          <Button type="button" size="icon" variant="outline" onClick={() => setZoomSafe(zoom - 0.2)} aria-label="Zoom out"><ZoomOut className="h-4 w-4" /></Button>
          <Slider value={[zoom]} min={1} max={4} step={0.01} onValueChange={([v]) => setZoomSafe(v)} className="flex-1" />
          <Button type="button" size="icon" variant="outline" onClick={() => setZoomSafe(zoom + 0.2)} aria-label="Zoom in"><ZoomIn className="h-4 w-4" /></Button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <canvas ref={previewRef} className="h-12 w-12 rounded-full border-2 border-accent/40" /> Live preview
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
            <Button type="button" onClick={save} disabled={!img} className="bg-gradient-gold text-secondary-foreground hover:opacity-90"><Check className="h-4 w-4 mr-1.5" /> Save Photo</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
