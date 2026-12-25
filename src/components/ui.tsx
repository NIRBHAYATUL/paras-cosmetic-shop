import type { ButtonHTMLAttributes, ReactNode } from "react";

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "quiet";

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  full?: boolean;
  size?: "md" | "lg";
}

const VARIANTS: Record<BtnVariant, string> = {
  primary:
    "text-white bg-[linear-gradient(180deg,#b7164b_0%,#8e0f3a_100%)] shadow-[0_1px_2px_rgba(125,13,51,0.18)] active:bg-[linear-gradient(180deg,#a51245_0%,#7d0d33_100%)] hover:bg-[linear-gradient(180deg,#a51245_0%,#7d0d33_100%)]",
  secondary: "bg-surface text-ink border border-line hover:border-ink/20",
  ghost: "bg-transparent text-berry",
  danger: "bg-danger text-white",
  quiet: "bg-surface-2 text-ink border border-transparent hover:border-line",
};

export function Btn({
  variant = "primary",
  full = false,
  size = "md",
  className = "",
  children,
  ...rest
}: BtnProps) {
  const sizing =
    size === "lg" ? "min-h-[52px] px-6 text-[15px] rounded-[14px]" : "min-h-[48px] px-5 text-[14.5px] rounded-[12px]";
  return (
    <button
      type="button"
      className={`tap inline-flex items-center justify-center gap-2 font-bold tracking-[-0.01em] ${sizing} ${
        full ? "w-full" : ""
      } ${VARIANTS[variant]} disabled:opacity-40 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className = "",
  flat = false,
}: {
  children: ReactNode;
  className?: string;
  flat?: boolean;
}) {
  return <div className={`${flat ? "card-flat" : "card"} ${className}`}>{children}</div>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-1">
      <h2 className="text-[16px] font-bold text-ink tracking-[-0.01em]">{children}</h2>
      {right ? <div className="text-[12.5px] font-semibold text-ink-2 num">{right}</div> : null}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="block text-[12px] font-semibold text-ink-2 mb-1.5 pl-0.5">{label}</span>
      {children}
      {hint ? <span className="block text-[11px] text-ink-2 mt-1 pl-0.5">{hint}</span> : null}
    </label>
  );
}

export const inputClass =
  "w-full min-h-[48px] px-3.5 rounded-[12px] bg-surface border border-line text-[15px] font-medium text-ink placeholder:text-ink-2/60 focus:outline-none focus:border-berry focus:ring-2 focus:ring-berry/12 num";

export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max,
  compact = false,
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  step?: number;
  min?: number;
  max?: number;
  compact?: boolean;
  label?: string;
}) {
  const round = (n: number) => Math.round(n * 100) / 100;
  const dec = () => onChange(Math.max(min, round(value - step)));
  const inc = () =>
    onChange(max === undefined ? round(value + step) : Math.min(max, round(value + step)));
  const size = compact ? "min-h-[38px] min-w-[38px]" : "min-h-[44px] min-w-[44px]";
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-surface-2 border border-line p-1">
      <button
        type="button"
        aria-label={label ? `${label} -` : "minus"}
        onClick={dec}
        className={`tap ${size} rounded-full bg-surface text-ink flex items-center justify-center text-[17px] leading-none`}
      >
        −
      </button>
      <span
        className={`min-w-[32px] text-center font-bold text-ink num ${compact ? "text-[14px]" : "text-[15px]"}`}
      >
        {value}
      </span>
      <button
        type="button"
        aria-label={label ? `${label} +` : "plus"}
        onClick={inc}
        className={`tap ${size} rounded-full bg-berry text-white flex items-center justify-center text-[17px] leading-none`}
      >
        +
      </button>
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end">
      <button
        type="button"
        aria-label="close"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40 anim-fade"
      />
      <div className="relative bg-surface rounded-t-[20px] max-h-[90vh] flex flex-col anim-sheet shadow-[0_-16px_44px_rgba(26,21,24,0.18)]">
        <div className="px-5 pt-3.5 pb-3 border-b border-line">
          <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[18px] font-bold text-ink tracking-[-0.02em]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="close"
              className="tap min-h-[36px] min-w-[36px] rounded-full bg-surface-2 text-ink-2 flex items-center justify-center text-[19px] leading-none"
            >
              ×
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="px-5 py-4 border-t border-line bg-surface pb-safe">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

export function EmptyState({
  mark,
  title,
  body,
  action,
}: {
  mark?: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <Card className="px-5 py-6 text-center anim-rise">
      {mark ? (
        <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-berry-soft text-berry flex items-center justify-center">
          {mark}
        </div>
      ) : null}
      <h3 className="text-[15.5px] font-bold text-ink tracking-[-0.01em]">{title}</h3>
      <p className="text-[13px] font-medium text-ink-2 mt-1 leading-relaxed max-w-[290px] mx-auto">
        {body}
      </p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </Card>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[60] w-[calc(100%-32px)] max-w-[420px] anim-rise">
      <div className="bg-ink/92 text-white rounded-[10px] px-3.5 py-2.5 text-[13px] font-semibold shadow-[0_10px_24px_rgba(27,18,20,0.22)] text-center backdrop-blur">
        {message}
      </div>
    </div>
  );
}

export function Chip({
  active,
  children,
  onClick,
}: {
  active?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tap min-h-[38px] px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 border ${
        active ? "bg-ink text-white border-ink" : "bg-surface text-ink-2 border-line"
      }`}
    >
      {children}
    </button>
  );
}
