import { AnimatePresence, motion } from 'framer-motion';
import {
  Binary,
  Boxes,
  BrainCircuit,
  CircleCheck,
  CircuitBoard,
  Clock3,
  Cpu,
  Database,
  Globe,
  Layers,
  Network,
  Sigma,
  Spline,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import type { FileKind, FileStatus, Subject } from '../types';
import { KIND_META, avatarColor, clamp, cn, initials } from '../lib/utils';

const SUBJECT_ICONS: Record<string, LucideIcon> = {
  Binary,
  Sigma,
  Cpu,
  BrainCircuit,
  Database,
  Network,
  Globe,
  Boxes,
  Spline,
  CircuitBoard,
  Layers,
};

const SUBJECT_GLYPH_SIZES = {
  sm: { box: 'h-7 w-7 rounded-lg', icon: 14 },
  md: { box: 'h-10 w-10 rounded-xl', icon: 19 },
  lg: { box: 'h-12 w-12 rounded-2xl', icon: 23 },
};

export function SubjectGlyph({
  subject,
  size = 'md',
  className,
}: {
  subject: Subject;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const Icon = SUBJECT_ICONS[subject.icon] ?? Layers;
  const dims = SUBJECT_GLYPH_SIZES[size];
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center', dims.box, className)}
      style={{
        backgroundColor: `${subject.color}1f`,
        color: subject.color,
        boxShadow: `inset 0 0 0 1px ${subject.color}33`,
      }}
    >
      <Icon size={dims.icon} strokeWidth={2.1} />
    </span>
  );
}

export function KindGlyph({ kind, size = 'md' }: { kind: FileKind; size?: 'sm' | 'md' }) {
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  const dims = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center', dims)}
      style={{
        backgroundColor: `${meta.color}1c`,
        color: meta.color,
        boxShadow: `inset 0 0 0 1px ${meta.color}2e`,
      }}
    >
      <Icon size={size === 'sm' ? 15 : 19} strokeWidth={2.1} />
    </span>
  );
}

const AVATAR_SIZES = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-[11px]',
  lg: 'h-9 w-9 text-[11.5px]',
};

export function Avatar({
  name,
  size = 'md',
  color,
  className,
}: {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  color?: string;
  className?: string;
}) {
  const bg = color ?? avatarColor(name);
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-wide text-white',
        AVATAR_SIZES[size],
        className,
      )}
      style={{ backgroundImage: `linear-gradient(135deg, ${bg}, ${bg}c4)` }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={index} className="font-semibold text-ink">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

export function ProgressBar({
  value,
  color,
  className,
}: {
  value: number;
  color?: string;
  className?: string;
}) {
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-surface-3', className)}>
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{
          width: `${clamp(value, 0, 100)}%`,
          backgroundImage: color
            ? `linear-gradient(90deg, ${color}, ${color}aa)`
            : 'linear-gradient(90deg, #6366f1, #38bdf8)',
        }}
      />
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        'focus-ring relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200',
        checked ? 'bg-[linear-gradient(135deg,#6366f1,#38bdf8)]' : 'bg-surface-3',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all duration-200',
          checked ? 'left-[18px]' : 'left-0.5',
        )}
      />
    </button>
  );
}

export function StatusBadge({ status }: { status: FileStatus }) {
  if (status === 'published') {
    return (
      <span className="chip bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
        <CircleCheck size={11} /> Published
      </span>
    );
  }
  return (
    <span className="chip bg-amber-500/12 text-amber-600 dark:text-amber-400">
      <Clock3 size={11} /> Pending review
    </span>
  );
}

export function FilterChip({
  active,
  onClick,
  label,
  icon: Icon,
  tint,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: LucideIcon;
  tint?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition',
        active
          ? 'border-accent/50 bg-accent/12 text-accent'
          : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink',
      )}
    >
      {Icon && <Icon size={13} style={tint ? { color: tint } : undefined} />}
      {label}
    </button>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line-strong bg-surface/60 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/10 text-accent">
        <Icon size={22} />
      </span>
      <h3 className="mt-4 text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  children,
  className,
  zClass = 'z-[60]',
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  zClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className={cn('fixed inset-0 flex items-end justify-center sm:items-center sm:p-6', zClass)}>
          <motion.div
            className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={cn('relative z-10 w-full', className)}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
