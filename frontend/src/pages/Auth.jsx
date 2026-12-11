import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";
import {
  Button,
  ErrorNote,
  Field,
  Notice,
  PulseMark,
  inputCls,
} from "../components/ui";

const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
const PW_RULE =
  "Use at least 8 characters with uppercase, lowercase, a number and a symbol.";

function Shell({ title, sub, children, footer }) {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1fr_1.1fr] md:py-20">
      <div className="hidden md:block">
        <PulseMark size={48} />
        <h2 className="mt-6 font-display text-4xl font-extrabold leading-tight">
          Your next appointment is a few taps away.
        </h2>
        <p className="mt-4 max-w-sm text-ink-soft">
          Keep all your bookings in one place, and get a refund automatically if
          you cancel in time. A cancellation charge applies.
        </p>
      </div>
      <div className="rounded-3xl border border-line bg-card p-6 shadow-sm sm:p-8">
        <h1 className="font-display text-2xl font-bold">{title}</h1>
        {sub && <p className="mt-1 text-sm text-ink-soft">{sub}</p>}
        <div className="mt-6 space-y-4">{children}</div>
        <div className="mt-6 text-center text-sm text-ink-soft">{footer}</div>
      </div>
    </div>
  );
}

const Password = ({ label = "Password", value, onChange, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <Field label={label}>
      <div className="relative">
        <input
          className={`${inputCls} pr-11`}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-mute hover:text-ink"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </Field>
  );
};

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ email: loc.state?.email || "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const u = await login(f.email.trim().toLowerCase(), f.password);
      nav(
        loc.state?.from || (u.role === "admin" ? "/admin" : "/appointments"),
        { replace: true },
      );
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Shell
      title="Welcome back"
      sub="Sign in to book and manage appointments."
      footer={
        <>
          New to MedPulse?{" "}
          <Link
            className="font-semibold text-brand-deep"
            to="/register"
            state={loc.state}
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Notice>{loc.state?.notice}</Notice>
        <Field label="Email">
          <input
            className={inputCls}
            type="email"
            autoComplete="email"
            value={f.email}
            onChange={(e) => setF({ ...f, email: e.target.value })}
            required
          />
        </Field>
        <Password
          value={f.password}
          autoComplete="current-password"
          onChange={(e) => setF({ ...f, password: e.target.value })}
        />
        <div className="text-right text-sm">
          <Link className="font-semibold text-brand-deep" to="/forgot-password">
            Forgot password?
          </Link>
        </div>
        <ErrorNote>{err}</ErrorNote>
        <Button size="lg" className="w-full" loading={busy} type="submit">
          Sign in
        </Button>
      </form>
    </Shell>
  );
}

export function Register() {
  const nav = useNavigate();
  const loc = useLocation();
  const [step, setStep] = useState("details");
  const [f, setF] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [otp, setOtp] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const email = f.email.trim().toLowerCase();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      if (step === "details") {
        if (!strong.test(f.password)) throw new Error(PW_RULE);
        await api("/auth/register", {
          method: "POST",
          body: { ...f, email, phone: f.phone.trim() || undefined },
        });
        setStep("verify");
        setMsg(
          `We sent a 6-digit code to ${email}. It expires in a few minutes.`,
        );
      } else {
        if (!/^\d{6}$/.test(otp.trim()))
          throw new Error("Enter the 6-digit code from your email.");
        await api("/auth/verify-email", {
          method: "POST",
          body: { email, otp: otp.trim() },
        });
        nav("/login", {
          replace: true,
          state: {
            email,
            from: loc.state?.from,
            notice: "Email verified. Sign in to continue.",
          },
        });
      }
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    setErr("");
    setMsg("");
    try {
      await api("/auth/resend-otp", { method: "POST", body: { email } });
      setMsg("A new code is on its way.");
    } catch (x) {
      setErr(x.message);
    }
  }
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <Shell
      title={step === "details" ? "Create your account" : "Verify your email"}
      sub={
        step === "details"
          ? "It takes a minute. You'll confirm your email next."
          : undefined
      }
      footer={
        <>
          Already registered?{" "}
          <Link
            className="font-semibold text-brand-deep"
            to="/login"
            state={loc.state}
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {step === "details" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name">
                <input
                  className={inputCls}
                  value={f.firstName}
                  onChange={on("firstName")}
                  required
                  minLength={2}
                  autoComplete="given-name"
                />
              </Field>
              <Field label="Last name">
                <input
                  className={inputCls}
                  value={f.lastName}
                  onChange={on("lastName")}
                  required
                  minLength={2}
                  autoComplete="family-name"
                />
              </Field>
            </div>
            <Field label="Email">
              <input
                className={inputCls}
                type="email"
                value={f.email}
                onChange={on("email")}
                required
                autoComplete="email"
              />
            </Field>
            <Field
              label="Phone (optional)"
              hint="Used by the clinic if your appointment changes."
            >
              <input
                className={inputCls}
                type="tel"
                value={f.phone}
                onChange={on("phone")}
                autoComplete="tel"
              />
            </Field>
            <Password
              value={f.password}
              onChange={on("password")}
              autoComplete="new-password"
            />
            <p className="-mt-2 text-xs text-ink-mute">{PW_RULE}</p>
          </>
        ) : (
          <>
            <Notice>{msg}</Notice>
            <Field label="Verification code">
              <input
                className={`${inputCls} text-center font-mono text-2xl tracking-[0.5em]`}
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                autoFocus
                required
              />
            </Field>
            <button
              type="button"
              onClick={resend}
              className="text-sm font-semibold text-brand-deep"
            >
              Send a new code
            </button>
          </>
        )}
        <ErrorNote>{err}</ErrorNote>
        <Button size="lg" className="w-full" loading={busy} type="submit">
          {step === "details" ? "Create account" : "Verify email"}
        </Button>
      </form>
    </Shell>
  );
}

export function Forgot() {
  const nav = useNavigate();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    const em = email.trim().toLowerCase();
    try {
      if (step === "email") {
        await api("/auth/forgot-password", {
          method: "POST",
          body: { email: em },
        });
        setStep("reset");
        setMsg(`We sent a 6-digit code to ${em}.`);
      } else {
        if (!/^\d{6}$/.test(otp.trim()))
          throw new Error("Enter the 6-digit code from your email.");
        if (!strong.test(pw)) throw new Error(PW_RULE);
        await api("/auth/reset-password", {
          method: "POST",
          body: { email: em, otp: otp.trim(), newPassword: pw },
        });
        nav("/login", {
          replace: true,
          state: {
            email: em,
            notice: "Password reset. Sign in with your new password.",
          },
        });
      }
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Shell
      title="Reset your password"
      footer={
        <Link className="font-semibold text-brand-deep" to="/login">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Notice>{msg}</Notice>
        <Field label="Email">
          <input
            className={inputCls}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            readOnly={step === "reset"}
          />
        </Field>
        {step === "reset" && (
          <>
            <Field label="Verification code">
              <input
                className={`${inputCls} text-center font-mono text-xl tracking-[0.4em]`}
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                required
              />
            </Field>
            <Password
              label="New password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete="new-password"
            />
          </>
        )}
        <ErrorNote>{err}</ErrorNote>
        <Button size="lg" className="w-full" loading={busy} type="submit">
          {step === "email" ? "Send code" : "Reset password"}
        </Button>
      </form>
    </Shell>
  );
}
