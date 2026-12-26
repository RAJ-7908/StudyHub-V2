import { AnimatePresence, motion } from 'framer-motion';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { useStudyHub } from '../lib/context';
import { cn } from '../lib/utils';

export function Toasts() {
  const { toasts, dismissToast } = useStudyHub();

  return (
    <div
      className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:bottom-6 sm:right-6"
      aria-live="polite"
      aria-atomic="false"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = toast.tone === 'success' ? CircleCheck : toast.tone === 'warn' ? CircleAlert : Info;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="pointer-events-auto flex items-start gap-2.5 rounded-2xl border border-line bg-surface px-3.5 py-3 shadow-[0_20px_50px_-20px_rgba(2,6,23,0.55)]"
            >
              <Icon
                size={17}
                className={cn(
                  'mt-0.5 shrink-0',
                  toast.tone === 'success'
                    ? 'text-emerald-500'
                    : toast.tone === 'warn'
                      ? 'text-amber-500'
                      : 'text-accent-2',
                )}
              />
              <p className="min-w-0 flex-1 text-[12.5px] font-medium leading-relaxed text-ink">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="icon-btn -mr-1.5 -mt-1 h-7 w-7 shrink-0"
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
