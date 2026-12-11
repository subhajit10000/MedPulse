import { Link } from "react-router-dom";
import { Briefcase, Clock, MapPin } from "lucide-react";
import { Avatar } from "./ui";
import { rupees, workingDays } from "../lib/format";

export default function DoctorCard({ doctor: d }) {
  return (
    <Link
      to={`/doctors/${d._id}`}
      className="group flex h-full min-w-0 flex-col rounded-2xl border border-line bg-card p-5 transition hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-lg hover:shadow-brand/10"
    >
      <div className="flex items-start gap-4">
        <Avatar doctor={d} size={64} />
        <div className="min-w-0">
          <h3 className="truncate font-display text-lg font-bold group-hover:text-brand-deep">
            {d.name}
          </h3>
          <p className="text-sm font-semibold text-brand-deep">
            {d.specialization}
          </p>
          <p className="truncate text-xs text-ink-mute">{d.qualification}</p>
        </div>
      </div>
      <dl className="mt-4 space-y-1.5 text-sm text-ink-soft">
        <div className="flex items-center gap-2">
          <Briefcase size={14} className="shrink-0 text-ink-mute" />{" "}
          {d.experienceYears} years experience
        </div>
        {(d.clinic || d.city) && (
          <div className="flex items-center gap-2">
            <MapPin size={14} className="shrink-0 text-ink-mute" />{" "}
            <span className="truncate">
              {[d.clinic, d.city].filter(Boolean).join(", ")}
            </span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Clock size={14} className="shrink-0 text-ink-mute" />{" "}
          {workingDays(d.availability)}
        </div>
      </dl>
      <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
        <span>
          <span className="font-display text-xl font-bold">
            {rupees(d.fee)}
          </span>{" "}
          <span className="text-xs text-ink-mute">per visit</span>
        </span>
        <span className="rounded-lg bg-night px-3.5 py-2 text-sm font-semibold text-white group-hover:bg-brand">
          Book
        </span>
      </div>
    </Link>
  );
}
