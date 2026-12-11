import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { initials, STATUS_LABEL, STATUS_STYLE } from "../lib/format";

const base = "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none";
const sizes = { md: "px-5 py-2.5 text-sm", lg: "px-6 py-3.5 text-base", sm: "px-3.5 py-2 text-sm" };
const variants = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  dark: "bg-night text-white hover:bg-night/85",
  ghost: "border border-line bg-card text-ink hover:border-brand hover:text-brand-deep",
  danger: "border border-danger-line bg-card text-danger-ink hover:bg-danger-bg",
};

export function Button({ variant = "primary", size = "md", loading, children, className = "", to, ref, ...rest }) {
  const cls = `${base} ${sizes[size]} ${variants[variant]} ${className}`;
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  return (
    <button ref={ref} className={cls} disabled={loading || rest.disabled} {...rest}>
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export const Spinner = ({ label = "Loading" }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-ink-mute" role="status">
    <Loader2 className="animate-spin" size={20} /> {label}
  </div>
);

export const ErrorNote = ({ children }) =>
  children ? <p role="alert" className="rounded-xl border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger-ink">{children}</p> : null;

export const Notice = ({ children }) =>
  children ? <p role="status" className="rounded-xl border border-brand/25 bg-mint px-4 py-3 text-sm text-brand-deep">{children}</p> : null;

export const Empty = ({ title, hint, action }) => (
  <div className="rounded-2xl border border-dashed border-line bg-card px-6 py-14 text-center">
    <p className="font-display text-lg font-semibold">{title}</p>
    {hint && <p className="mx-auto mt-1 max-w-sm text-sm text-ink-mute">{hint}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const StatusBadge = ({ status }) => (
  <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[status] || ""}`}>{STATUS_LABEL[status] || status}</span>
);

const TONES = ["bg-[#cfeee9] text-[#0a5f60]", "bg-[#dbe8fb] text-[#254a86]", "bg-[#fde3e6] text-[#9b2b3d]", "bg-[#fdebc8] text-[#8a5a0a]", "bg-[#e4defa] text-[#4b3a96]"];
export function Avatar({ doctor, size = 56, rounded = "rounded-2xl" }) {
  const tone = TONES[(doctor?.name?.length || 0) % TONES.length];
  const style = { width: size, height: size, fontSize: size * 0.36 };
  if (doctor?.photo) return <img src={doctor.photo} alt={doctor.name} style={style} className={`${rounded} shrink-0 object-cover`} />;
  return <div style={style} className={`${rounded} ${tone} flex shrink-0 items-center justify-center font-display font-bold`} aria-hidden="true">{initials(doctor?.name)}</div>;
}

export const Field = ({ label, hint, children }) => (
  <label className="block text-sm font-semibold text-ink">
    {label}
    <div className="mt-1.5 font-normal">{children}</div>
    {hint && <span className="mt-1 block text-xs font-normal text-ink-mute">{hint}</span>}
  </label>
);

export const inputCls = "w-full rounded-xl border border-line bg-card px-4 py-3 text-sm text-ink placeholder:text-ink-mute/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

export const PulseMark = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#0B2433" /><path d="M6 34h14l6-14 10 28 7-18 3 4h12" fill="none" stroke="#4FD1C5" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
