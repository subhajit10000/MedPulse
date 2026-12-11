import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeIndianRupee,
  Baby,
  Bone,
  Brain,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Ear,
  Eye,
  Heart,
  Search,
  ShieldCheck,
  Smile,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { api } from "../lib/api";
import DoctorCard from "../components/DoctorCard";
import { Button } from "../components/ui";
import { useConfig } from "../lib/config";
import { SectionTitle } from "../components/Layout";

const ICONS = {
  Cardiologist: Heart,
  Pediatrician: Baby,
  Neurologist: Brain,
  "Orthopedic Surgeon": Bone,
  Ophthalmologist: Eye,
  Dentist: Smile,
  "ENT Specialist": Ear,
};

// Adds the .in class once the element scrolls into view (CSS handles the fade/slide).
function Reveal({ as: Tag = "div", delay = 0, className = "", children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return void el?.classList.add("in");
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} style={{ "--d": `${delay}ms` }} className={`reveal ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

// Counts up to `to` the first time it becomes visible.
function CountUp({ to, suffix = "" }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || reduce || !("IntersectionObserver" in window)) return void setN(to);
    let raf;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / 1200);
        setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);
  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}

const Eyebrow = ({ children }) => (
  <p className="section-eyebrow mb-2 text-xs font-bold uppercase text-brand">{children}</p>
);

export default function Home() {
  const nav = useNavigate();
  const cfg = useConfig();
  const [q, setQ] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ specializations: [] });

  useEffect(() => {
    api("/doctors?sort=experience")
      .then((d) => {
        setDoctors(d.slice(0, 6));
        setTotal(d.length);
      })
      .catch(() => {});
    api("/doctors/filters")
      .then(setFilters)
      .catch(() => {});
  }, []);

  const specs = filters.specializations;
  const stats = [
    total > 0 && { icon: Stethoscope, value: total, suffix: "", label: "Doctors" },
    specs.length > 0 && { icon: Heart, value: specs.length, suffix: "", label: "Specialities" },
    { icon: CalendarCheck, value: cfg.bookingWindowDays, suffix: " days", label: "Booking window" },
    { icon: Clock, value: cfg.holdMinutes, suffix: " min", label: "Slot held while you pay" },
  ].filter(Boolean);

  const steps = [
    [CalendarClock, "Choose a time", "Open a doctor's profile, pick a date and tap any free slot. Booked and past times are greyed out."],
    [BadgeIndianRupee, "Pay the fee", `Your slot is held for ${cfg.holdMinutes} minutes while you pay by UPI, card or net banking.`],
    [ShieldCheck, "Get confirmed", `We email your booking details. Cancel up to ${cfg.cancelCutoffHours} hours before and get your fee back, minus a ${cfg.cancellationFeePercent}% cancellation charge.`],
  ];

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <section className="relative isolate overflow-hidden border-b border-line bg-night text-white">
        <div className="hero-grid absolute inset-0 -z-10" aria-hidden="true" />
        <div className="orb orb-a -left-24 -top-24 -z-10 h-96 w-96 bg-brand/50" aria-hidden="true" />
        <div className="orb orb-b -right-20 top-10 -z-10 h-[26rem] w-[26rem] bg-[#4fd1c5]/25" aria-hidden="true" />
        <div className="orb orb-a bottom-0 left-1/3 -z-10 h-72 w-72 bg-pulse/20" aria-hidden="true" />

        <svg
          className="pointer-events-none absolute inset-x-0 bottom-6 -z-10 w-full opacity-70 sm:bottom-10"
          viewBox="0 0 1200 140"
          preserveAspectRatio="none"
          aria-hidden="true"
          height="140"
        >
          <path
            className="pulse-line"
            d="M0 100 H640 L670 100 L690 98 L712 112 L735 100 H830 L852 100 L880 22 L914 132 L944 6 L976 118 L1000 100 H1200"
            fill="none"
            stroke="#4fd1c5"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-40 pt-20 sm:px-6 sm:pb-48 sm:pt-28 lg:grid-cols-[1.15fr_.85fr]">
          <div>
            <p className="rise glass mb-6 inline-flex items-center gap-2.5 rounded-full px-4 py-1.5 text-sm font-semibold text-[#8ff0e6]">
              <span className="relative flex h-2.5 w-2.5">
                <span className="live-dot absolute inset-0 rounded-full bg-pulse" />
              </span>
              Appointments open for the next {cfg.bookingWindowDays} days
            </p>
            <h1 className="rise max-w-3xl font-display text-5xl font-extrabold leading-[1.02] sm:text-7xl" style={{ animationDelay: ".1s" }}>
              Pick your doctor.
              <br />
              <span className="text-shimmer">Pick your hour.</span>
            </h1>
            <p className="rise mt-6 max-w-xl text-lg text-white/75" style={{ animationDelay: ".25s" }}>
              Browse specialists, see their open time slots and pay the consultation fee online. You get a confirmed appointment in under two minutes.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                nav(`/doctors?q=${encodeURIComponent(q.trim())}`);
              }}
              style={{ animationDelay: ".4s" }}
              className="rise mt-9 flex max-w-xl flex-col gap-2 rounded-2xl bg-card p-2 shadow-2xl shadow-black/30 ring-4 ring-white/10 transition focus-within:ring-[#4fd1c5]/40 sm:flex-row"
            >
              <label className="flex flex-1 items-center gap-3 px-3">
                <Search size={18} className="text-ink-mute" />
                <span className="sr-only">Search doctors, specialities or cities</span>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Doctor, speciality or city"
                  className="w-full bg-transparent py-3 text-ink placeholder:text-ink-mute focus:outline-none"
                />
              </label>
              <Button size="lg" type="submit" className="btn-shine">
                Search doctors <ArrowRight size={16} />
              </Button>
            </form>
            <ul className="rise mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70" style={{ animationDelay: ".55s" }}>
              {["Instant confirmation", "Secure online payment", "Free to browse"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-[#4fd1c5]" /> {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Decorative booking preview (illustration only) */}
          <div className="rise relative mx-auto hidden w-full max-w-sm lg:block" style={{ animationDelay: ".5s" }} aria-hidden="true">
            <div className="float-slow glass rounded-3xl p-6 shadow-2xl shadow-black/30">
              <div className="flex items-center gap-3">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-brand ring-pulse">
                  <Heart size={22} className="heart-beat" fill="currentColor" />
                </span>
                <div>
                  <p className="font-display text-lg font-bold leading-tight">Choose a slot</p>
                  <p className="text-xs text-white/60">Live availability</p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs font-semibold">
                {["10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM"].map((t, i) => (
                  <span
                    key={t}
                    className={`rounded-lg px-2 py-2 ${i === 3 ? "bg-[#4fd1c5] text-night shadow-lg shadow-[#4fd1c5]/30" : i === 1 || i === 4 ? "bg-white/5 text-white/30 line-through" : "bg-white/10 text-white/85"}`}
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-sm">
                <span className="text-white/70">Pay online</span>
                <span className="flex items-center gap-1.5 font-semibold text-[#8ff0e6]">
                  <Wallet size={15} /> UPI · Card
                </span>
              </div>
            </div>
            <div className="float-slow delay glass absolute -bottom-9 -left-8 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-xl shadow-black/30">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#4fd1c5] text-night">
                <CheckCircle2 size={20} />
              </span>
              <div>
                <p className="text-sm font-bold leading-tight">Appointment confirmed</p>
                <p className="text-xs text-white/60">Details sent to your email</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Stats strip ---------------- */}
      <section className="relative z-10 mx-auto -mt-16 max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-xl shadow-brand/10 lg:grid-cols-4">
          {stats.map(({ icon: Icon, value, suffix, label }, i) => (
            <Reveal key={label} delay={i * 90} className="flex items-center gap-4 bg-card px-5 py-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-mint text-brand-deep">
                <Icon size={20} />
              </span>
              <div>
                <p className="font-display text-2xl font-extrabold leading-none sm:text-3xl">
                  <CountUp to={value} suffix={suffix} />
                </p>
                <p className="mt-1 text-xs text-ink-mute sm:text-sm">{label}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- Specialities ---------------- */}
      {specs.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
          <Reveal>
            <Eyebrow>Find the right care</Eyebrow>
            <SectionTitle title="Browse by speciality" />
          </Reveal>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {specs.map((s, i) => {
              const Icon = ICONS[s] || Stethoscope;
              return (
                <Reveal key={s} delay={(i % 4) * 70}>
                  <Link
                    to={`/doctors?specialization=${encodeURIComponent(s)}`}
                    className="spec-tile lift group flex items-center gap-3 rounded-xl border border-line bg-card px-4 py-3.5 text-sm font-semibold hover:border-brand hover:bg-mint"
                  >
                    <span className="spec-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mint text-brand">
                      <Icon size={18} />
                    </span>
                    <span className="flex-1">{s}</span>
                    <ArrowRight size={15} className="-translate-x-1 text-brand opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* ---------------- Doctors ---------------- */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <Reveal>
          <Eyebrow>Our specialists</Eyebrow>
          <SectionTitle
            title="Experienced doctors"
            sub="Sorted by years in practice."
            action={
              <Button variant="ghost" size="sm" to="/doctors">
                See all doctors <ArrowRight size={14} />
              </Button>
            }
          />
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.map((d, i) => (
            <Reveal key={d._id} delay={(i % 3) * 110} className="min-w-0">
              <DoctorCard doctor={d} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <Reveal>
          <Eyebrow>Simple by design</Eyebrow>
          <SectionTitle title="How booking works" />
        </Reveal>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map(([Icon, t, d], i) => (
            <Reveal as="li" key={t} delay={i * 130} className="lift group relative overflow-hidden rounded-2xl border border-line bg-card p-6">
              <span className="pointer-events-none absolute -right-2 -top-6 font-display text-9xl font-extrabold text-mint transition-transform duration-500 group-hover:scale-110" aria-hidden="true">
                {i + 1}
              </span>
              <div className="relative flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-white shadow-lg shadow-brand/30">
                  <Icon size={20} />
                </span>
                <span className="font-display text-sm font-bold text-ink-mute">Step {i + 1}</span>
              </div>
              <div className="step-line mt-5 h-0.5 w-full rounded-full" />
              <h3 className="relative mt-4 font-display text-xl font-bold">{t}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-ink-soft">{d}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ---------------- Closing call to action ---------------- */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <Reveal className="cta-glow relative overflow-hidden rounded-3xl px-6 py-14 text-center text-white sm:px-12">
          <div className="hero-grid absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold sm:text-4xl">
              Your next appointment is a few taps away.
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-white/70">
              Find a specialist, choose a time that suits you and get confirmed straight away.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button size="lg" to="/doctors" className="btn-shine">
                Find a doctor <ArrowRight size={16} />
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
