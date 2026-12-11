import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, Navigate } from "react-router-dom";
import { LogOut, Menu, Moon, Sun, UserRound, X } from "lucide-react";
import { useTheme } from "../lib/theme";
import { useConfig } from "../lib/config";
import { useAuth } from "../context/Auth";
import { Button, PulseMark, Spinner } from "./ui";

const linkCls = ({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? "bg-mint text-brand-deep" : "text-ink-soft hover:text-ink"}`;

function ThemeToggle({ className = "" }) {
  const { dark, toggle } = useTheme();
  return (
    <button onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"} className={`rounded-xl border border-line bg-card p-2.5 text-ink-soft transition-colors hover:border-brand hover:text-brand-deep ${className}`}>
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" onClick={close}>
          <PulseMark />
          <span className="font-display text-xl font-extrabold tracking-tight">Med<span className="text-brand">Pulse</span></span>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          <NavLink to="/doctors" className={linkCls}>Find doctors</NavLink>
          {user && <NavLink to="/appointments" className={linkCls}>My appointments</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin" className={linkCls}>Admin</NavLink>}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          {user ? (
            <>
              <Link to="/profile" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-mint">
                <UserRound size={16} /> {user.firstName}
              </Link>
              <Button variant="ghost" size="sm" className="whitespace-nowrap" onClick={async () => { await logout(); nav("/"); }}><LogOut size={15} /> Sign out</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" to="/login">Sign in</Button>
              <Button size="sm" to="/register">Create account</Button>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button className="rounded-lg p-2" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-paper px-4 pb-4 pt-2 lg:hidden">
          <div className="flex flex-col gap-1" onClick={close}>
            <NavLink to="/doctors" className={linkCls}>Find doctors</NavLink>
            {user && <NavLink to="/appointments" className={linkCls}>My appointments</NavLink>}
            {user && <NavLink to="/profile" className={linkCls}>Profile</NavLink>}
            {user?.role === "admin" && <NavLink to="/admin" className={linkCls}>Admin</NavLink>}
            {user ? (
              <button className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-ink-soft" onClick={async () => { await logout(); nav("/"); }}>Sign out</button>
            ) : (
              <div className="mt-2 flex gap-2"><Button variant="ghost" size="sm" to="/login">Sign in</Button><Button size="sm" to="/register">Create account</Button></div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  const cfg = useConfig();
  return (
    <footer className="mt-24 border-t border-line bg-night text-white/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5"><PulseMark /><span className="font-display text-xl font-extrabold text-white">Med<span className="text-[#4fd1c5]">Pulse</span></span></div>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">Find a doctor, choose a time and pay online. Your confirmation arrives by email. You can cancel up to {cfg.cancelCutoffHours} hours before a visit; {cfg.cancellationFeePercent}% of the fee is kept as a cancellation charge.</p>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Patients</p>
          <ul className="mt-3 space-y-2 text-white/65">
            <li><Link className="hover:text-white" to="/doctors">Find doctors</Link></li>
            <li><Link className="hover:text-white" to="/appointments">My appointments</Link></li>
            <li><Link className="hover:text-white" to="/profile">Profile</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold text-white">Need urgent care?</p>
          <p className="mt-3 text-white/65">MedPulse is for planned visits. In an emergency, call your local emergency number (112 in India).</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/45">© {new Date().getFullYear()} MedPulse</div>
    </footer>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
      <Navbar />
      <main id="main" key={pathname} className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

export function Protected({ children, admin }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (admin && user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

export const SectionTitle = ({ title, sub, action }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
      {sub && <p className="mt-1 text-ink-soft">{sub}</p>}
    </div>
    {action}
  </div>
);

