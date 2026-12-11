import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import {
  Avatar,
  Button,
  Empty,
  ErrorNote,
  Spinner,
  StatusBadge,
} from "../components/ui";
import { rupees, shortDate, time12 } from "../lib/format";

const TABS = [
  ["upcoming", "Upcoming"],
  ["past", "Past"],
  ["cancelled", "Cancelled"],
];

export default function MyAppointments() {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState("upcoming");
  const [error, setError] = useState("");
  useEffect(() => {
    api("/appointments/mine")
      .then(setList)
      .catch((e) => {
        setError(e.message);
        setList([]);
      });
  }, []);

  const now = Date.now();
  const filtered = (list || []).filter((a) => {
    if (tab === "cancelled") return a.status === "cancelled";
    const future = new Date(a.startsAt) > now;
    if (tab === "upcoming")
      return ["pending", "confirmed"].includes(a.status) && future;
    return a.status === "completed" || (a.status === "confirmed" && !future);
  });
  if (tab === "upcoming")
    filtered.sort((x, y) => new Date(x.startsAt) - new Date(y.startsAt));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">My appointments</h1>
        <Button size="sm" to="/doctors">
          Book a new one
        </Button>
      </div>
      <div
        className="mt-6 inline-flex rounded-xl border border-line bg-card p-1"
        role="tablist"
      >
        {TABS.map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === k ? "bg-night text-white" : "text-ink-soft hover:text-ink"}`}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="mt-6 space-y-3">
        <ErrorNote>{error}</ErrorNote>
        {list === null ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <Empty
            title={
              tab === "upcoming"
                ? "No upcoming appointments"
                : tab === "past"
                  ? "No past visits yet"
                  : "Nothing cancelled"
            }
            hint={
              tab === "upcoming"
                ? "Find a doctor and pick a time that suits you."
                : undefined
            }
            action={
              tab === "upcoming" && <Button to="/doctors">Find a doctor</Button>
            }
          />
        ) : (
          filtered.map((a) => (
            <Link
              key={a._id}
              to={
                a.status === "pending"
                  ? `/checkout/${a._id}`
                  : `/appointments/${a._id}`
              }
              className="flex items-center gap-4 rounded-2xl border border-line bg-card p-4 transition hover:border-brand/60"
            >
              <Avatar doctor={a.doctor} size={52} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display font-bold">
                  {a.doctor.name}
                </p>
                <p className="text-sm text-ink-soft">
                  {shortDate(a.date)}, {time12(a.startTime)}
                </p>
                <p className="text-xs text-ink-mute">
                  {a.doctor.specialization} · {rupees(a.fee)}
                </p>
              </div>
              <StatusBadge status={a.status} />
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
