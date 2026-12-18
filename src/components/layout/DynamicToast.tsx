import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheck, Info, OctagonX, TriangleExclamationPoint } from 'lucide-react';
import { useStartup, type ToastTone } from '../../context/StartupContext';
import { SPRING } from '../ui/primitives';

const ICON: Record<ToastTone, { I: typeof Info; c: string }> = {
  success: { I: CircleCheck, c: '#30D158' },
  info: { I: Info, c: '#64D2FF' },
  warning: { I: TriangleExclamationPoint, c: '#FFD60A' },
  error: { I: OctagonX, c: '#FF453A' },
};

/** Thông báo dạng viên thuốc thả xuống giữa màn hình (phong cách Dynamic Island). */
export function DynamicToast() {
  const { toasts } = useStartup();
  const t = toasts[toasts.length - 1];
  return (
    <div className="no-print pointer-events-none fixed inset-x-0 top-[calc(8px+env(safe-area-inset-top))] z-[100] flex justify-center px-4" aria-live="polite" role="status">
      <AnimatePresence mode="popLayout">
        {t && (
          <motion.div
            key={t.id}
            initial={{ y: -28, scale: 0.6, opacity: 0, borderRadius: 999 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -20, scale: 0.7, opacity: 0 }}
            transition={SPRING}
            className="flex max-w-[min(560px,100%)] items-center gap-2.5 rounded-full bg-black py-2.5 pl-3.5 pr-5 text-[14px] font-medium text-white shadow-lift"
          >
            {(() => {
              const { I, c } = ICON[t.tone];
              return <I className="size-[18px] shrink-0" style={{ color: c }} />;
            })()}
            <span className="leading-snug">{t.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
