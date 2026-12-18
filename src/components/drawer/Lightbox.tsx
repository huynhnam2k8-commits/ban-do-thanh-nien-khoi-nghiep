import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

export function Lightbox({ images, index, onIndex, onClose, alt }: { images: string[]; index: number; onIndex: (i: number) => void; onClose: () => void; alt: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!['Escape', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.stopPropagation();
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onIndex((index - 1 + images.length) % images.length);
      if (e.key === 'ArrowRight') onIndex((index + 1) % images.length);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [index, images.length, onIndex, onClose]);

  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[95] grid place-items-center bg-black/90 p-4" role="dialog" aria-modal="true" aria-label="Xem ảnh" onClick={onClose}>
      <img src={images[index]} alt={`${alt}, ảnh ${index + 1}`} className="max-h-[86dvh] max-w-full rounded-[18px] object-contain" onClick={(e) => e.stopPropagation()} />
      <button type="button" aria-label="Đóng" onClick={onClose} className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
        <X className="size-5" />
      </button>
      {images.length > 1 && (
        <>
          <button type="button" aria-label="Ảnh trước" onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + images.length) % images.length); }} className="absolute left-4 grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
            <ChevronLeft className="size-6" />
          </button>
          <button type="button" aria-label="Ảnh sau" onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % images.length); }} className="absolute right-4 grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25">
            <ChevronRight className="size-6" />
          </button>
          <p className="tnum absolute bottom-6 text-[13px] text-white/80">{index + 1} / {images.length}</p>
        </>
      )}
    </motion.div>,
    document.body,
  );
}
