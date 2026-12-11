import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  GraduationCap,
  Languages,
  MapPin,
} from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";
import { useConfig } from "../lib/config";
import { Avatar, Button, ErrorNote, Spinner, inputCls } from "../components/ui";
import {
  addDays,
  clinicToday,
  longDate,
  parseDay,
  rupees,
  time12,
  DAYS,
  workingDays,
} from "../lib/format";

const PERIODS = [
  ["Morning", 0, 12],
  ["Afternoon", 12, 17],
  ["Evening", 17, 24],
];

export default function DoctorDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const cfg = useConfig();
  const nav = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [calendar, setCalendar] = useState([]);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState(null);
  const [slot, setSlot] = useState(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const latest = useRef("");

  useEffect(() => {
    api(`/doctors/${id}`)
      .then(setDoctor)
      .catch((e) => setError(e.message));
    api(`/doctors/${id}/calendar`)
      .then((cal) => {
        setCalendar(cal);
        setDate((cal.find((d) => d.open > 0) || cal[0])?.date || "");
      })
      .catch(() => {
        // Calendar unavailable: still let the patient pick any day, and load that day's slots directly.
        const today = clinicToday();
        const cal = Array.from({ length: 31 }, (_, i) => ({
          date: addDays(today, i),
          open: null,
        }));
        setCalendar(cal);
        setDate(today);
      });
  }, [id]);

  const loadSlots = (d = date) => {
    latest.current = d;
    if (!d) {
      setSlots([]);
      return;
    }
    setSlots(null);
    api(`/doctors/${id}/slots?date=${d}`)
      .then((r) => {
        if (latest.current === d) setSlots(r.slots);
      })
      .catch((e) => {
        if (latest.current === d) {
          setError(e.message);
          setSlots([]);
        }
      });
  };
  useEffect(() => {
    setSlot(null);
    loadSlots();
  }, [id, date]); // eslint-disable-line react-hooks/exhaustive-deps

  const grouped = useMemo(
    () =>
      (slots || []).reduce((acc, s) => {
        const h = Number(s.startTime.slice(0, 2));
        const p = PERIODS.find(([, a, b]) => h >= a && h < b)[0];
        (acc[p] ||= []).push(s);
        return acc;
      }, {}),
    [slots],
  );

  async function book() {
    if (!user) {
      nav("/login", { state: { from: `/doctors/${id}` } });
      return;
    }
    setBusy(true);
    setError("");
    try {
      const a = await api("/appointments", {
        method: "POST",
        body: { doctorId: id, date, startTime: slot.startTime, reason },
      });
      nav(`/checkout/${a._id}`);
    } catch (e) {
      setError(e.message);
      if (e.status === 409) {
        setSlot(null);
        loadSlots();
      }
    } finally {
      setBusy(false);
    }
  }

  if (error && !doctor)
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorNote>{error}</ErrorNote>
        <Button className="mt-4" variant="ghost" to="/doctors">
          Back to doctors
        </Button>
      </div>
    );
  if (!doctor) return <Spinner />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        to="/doctors"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
      >
        <ArrowLeft size={15} /> All doctors
      </Link>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section>
          <div className="flex flex-col items-start gap-4 min-[420px]:flex-row sm:gap-5">
            <Avatar doctor={doctor} size={96} rounded="rounded-3xl" />
            <div className="min-w-0">
              <h1 className="break-words font-display text-2xl font-extrabold sm:text-4xl">
                {doctor.name}
              </h1>
              <p className="mt-1 text-lg font-semibold text-brand-deep">
                {doctor.specialization}
              </p>
              <p className="mt-1 text-ink-soft">{doctor.qualification}</p>
            </div>
          </div>
          <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
            <li className="flex items-center gap-2.5 rounded-xl border border-line bg-card px-4 py-3">
              <Briefcase size={16} className="text-brand" />{" "}
              {doctor.experienceYears} years of experience
            </li>
            {doctor.languages?.length > 0 && (
              <li className="flex items-center gap-2.5 rounded-xl border border-line bg-card px-4 py-3">
                <Languages size={16} className="text-brand" />{" "}
                {doctor.languages.join(", ")}
              </li>
            )}
            {(doctor.clinic || doctor.city) && (
              <li className="flex items-center gap-2.5 rounded-xl border border-line bg-card px-4 py-3 sm:col-span-2">
                <MapPin size={16} className="text-brand" />{" "}
                {[doctor.clinic, doctor.city].filter(Boolean).join(", ")}
              </li>
            )}
            <li className="flex items-center gap-2.5 rounded-xl border border-line bg-card px-4 py-3 sm:col-span-2">
              <GraduationCap size={16} className="text-brand" /> Consults{" "}
              {workingDays(doctor.availability)}, {doctor.slotMinutes}-minute
              visits
            </li>
          </ul>
          {doctor.about && (
            <div className="mt-8">
              <h2 className="font-display text-xl font-bold">About</h2>
              <p className="mt-2 max-w-prose leading-relaxed text-ink-soft">
                {doctor.about}
              </p>
            </div>
          )}
        </section>

        <aside className="self-start rounded-3xl border border-line bg-card p-5 shadow-sm sm:p-6 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-bold">
              Book an appointment
            </h2>
            <p>
              <span className="font-display text-2xl font-extrabold">
                {rupees(doctor.fee)}
              </span>{" "}
              <span className="text-xs text-ink-mute">consultation</span>
            </p>
          </div>

          <p className="mt-5 text-sm font-semibold">Choose a date</p>
          {calendar.length === 0 ? (
            <Spinner label="Loading dates" />
          ) : (
            <div
              className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-2"
              role="listbox"
              aria-label="Dates"
            >
              {calendar.map((c) => {
                const d = parseDay(c.date);
                const selected = c.date === date;
                const off = c.open === 0;
                const unknown = c.open === null;
                return (
                  <button
                    key={c.date}
                    role="option"
                    aria-selected={selected}
                    disabled={off}
                    onClick={() => setDate(c.date)}
                    className={`flex w-16 shrink-0 flex-col items-center rounded-xl border px-2 py-2.5 text-center transition-colors ${selected ? "border-night bg-night text-white" : off ? "border-line bg-paper text-ink-mute/60" : "border-line bg-card hover:border-brand"}`}
                  >
                    <span className="text-xs font-semibold">
                      {DAYS[d.getDay()]}
                    </span>
                    <span className="font-display text-xl font-bold leading-tight">
                      {d.getDate()}
                    </span>
                    <span className="text-[10px] font-semibold">
                      {d.toLocaleDateString("en-IN", { month: "short" })}
                    </span>
                    <span
                      className={`mt-1 text-[10px] ${selected ? "text-white/70" : off ? "" : "text-brand-deep"}`}
                    >
                      {off ? "Full" : unknown ? "" : `${c.open} open`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {date && (
            <p className="mt-4 text-sm font-semibold">
              Choose a time{" "}
              <span className="font-normal text-ink-mute">
                on {longDate(date)}
              </span>
            </p>
          )}
          {!date && calendar.length > 0 ? (
            <p className="mt-3 rounded-xl bg-paper px-4 py-6 text-center text-sm text-ink-mute">
              Choose a date to see open times.
            </p>
          ) : slots === null ? (
            <Spinner label="Loading times" />
          ) : slots.length === 0 ? (
            <p className="mt-3 rounded-xl bg-paper px-4 py-6 text-center text-sm text-ink-mute">
              {doctor.availability?.length
                ? "No open times on this day. Choose another date."
                : "This doctor hasn't set working hours yet. Please check back soon."}
            </p>
          ) : (
            <div className="mt-2 space-y-4">
              {PERIODS.filter(([p]) => grouped[p]).map(([p]) => (
                <div key={p}>
                  <p className="mb-1.5 text-xs font-semibold text-ink-mute">
                    {p}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {grouped[p].map((s) => {
                      const off = s.status !== "available";
                      const sel = slot?.startTime === s.startTime;
                      return (
                        <button
                          key={s.startTime}
                          disabled={off}
                          aria-pressed={sel}
                          onClick={() => setSlot(s)}
                          title={
                            s.status === "booked"
                              ? "Already booked"
                              : s.status === "past"
                                ? "Time has passed"
                                : ""
                          }
                          className={`rounded-lg border px-1 py-2 text-sm font-semibold transition-colors ${sel ? "border-brand bg-brand text-white" : off ? "border-transparent bg-paper text-ink-mute/50 line-through" : "border-line bg-card hover:border-brand hover:bg-mint"}`}
                        >
                          {time12(s.startTime)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {slot && (
            <div className="mt-5 space-y-3">
              <label className="block text-sm font-semibold">
                What is the visit for?{" "}
                <span className="font-normal text-ink-mute">(optional)</span>
                <textarea
                  className={`${inputCls} mt-1.5 resize-none`}
                  rows={2}
                  maxLength={500}
                  placeholder="For example: recurring headache for two weeks"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <div className="rounded-xl bg-mint px-4 py-3 text-sm text-brand-deep">
                <span className="font-semibold">{longDate(date)}</span> at{" "}
                <span className="font-semibold">{time12(slot.startTime)}</span>{" "}
                with {doctor.name}
              </div>
            </div>
          )}
          <div className="mt-4">
            <ErrorNote>{error}</ErrorNote>
          </div>
          <Button
            size="lg"
            className="mt-4 w-full"
            disabled={!slot}
            loading={busy}
            onClick={book}
          >
            {!slot
              ? "Select a time"
              : user
                ? `Continue to pay ${rupees(doctor.fee)}`
                : "Sign in to book"}
          </Button>
          <p className="mt-3 text-center text-xs text-ink-mute">
            Your slot is held for {cfg.holdMinutes} minutes while you pay.
          </p>
        </aside>
      </div>
    </div>
  );
}
