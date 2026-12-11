import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CalendarDays, CheckCircle2, MapPin, Receipt } from "lucide-react";
import { api } from "../lib/api";
import {
  Avatar,
  Button,
  ErrorNote,
  Spinner,
  StatusBadge,
} from "../components/ui";
import CancelDialog from "../components/CancelDialog";
import { useConfig } from "../lib/config";
import { longDate, rupees, time12 } from "../lib/format";

const canCancel = (a, hours = 2) =>
  ["pending", "confirmed"].includes(a.status) &&
  (a.status === "pending" ||
    new Date(a.startsAt) - Date.now() > hours * 3600000);

const paymentLine = (a) => {
  if (a.paymentStatus === "partially_refunded")
    return `Paid ${rupees(a.fee)} · Refunded ${rupees(a.refundAmount)} · Cancellation charge ${rupees(a.cancellationFee)}`;
  if (a.paymentStatus === "refunded")
    return `Paid ${rupees(a.fee)} · Refunded in full`;
  if (a.paymentStatus === "paid") return `${rupees(a.fee)} · Paid`;
  return `${rupees(a.fee)} · Not paid`;
};

export default function AppointmentDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [a, setA] = useState(null);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(false);
  const [notice, setNotice] = useState("");
  const cfg = useConfig();

  useEffect(() => {
    api(`/appointments/${id}`)
      .then(setA)
      .catch((e) => setError(e.message));
  }, [id]);

  if (!a)
    return error ? (
      <div className="mx-auto max-w-xl px-4 py-16">
        <ErrorNote>{error}</ErrorNote>
      </div>
    ) : (
      <Spinner />
    );
  const justBooked = params.get("booked") && a.status === "confirmed";
  const ref = String(a._id).slice(-8).toUpperCase();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {justBooked && (
        <div className="pop mb-6 flex items-start gap-3 rounded-2xl bg-night p-5 text-white">
          <CheckCircle2 className="mt-0.5 shrink-0 text-[#4fd1c5]" />
          <div>
            <p className="font-display text-xl font-bold">
              You're booked with {a.doctor.name}
            </p>
            <p className="mt-1 text-sm text-white/70">
              Payment received. We've emailed your confirmation. Please arrive
              10 minutes early.
            </p>
          </div>
        </div>
      )}
      <div className="rounded-3xl border border-line bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-4">
            <Avatar doctor={a.doctor} size={64} />
            <div>
              <Link
                to={`/doctors/${a.doctor._id}`}
                className="font-display text-xl font-bold hover:text-brand-deep"
              >
                {a.doctor.name}
              </Link>
              <p className="text-sm font-semibold text-brand-deep">
                {a.doctor.specialization}
              </p>
            </div>
          </div>
          <StatusBadge status={a.status} />
        </div>
        <dl className="mt-6 space-y-4 border-t border-line pt-6 text-sm">
          <div className="flex gap-3">
            <CalendarDays size={18} className="mt-0.5 text-brand" />
            <div>
              <dt className="text-xs text-ink-mute">When</dt>
              <dd className="font-semibold">
                {longDate(a.date)}, {time12(a.startTime)} to {time12(a.endTime)}{" "}
                IST
              </dd>
            </div>
          </div>
          {(a.doctor.clinic || a.doctor.city) && (
            <div className="flex gap-3">
              <MapPin size={18} className="mt-0.5 text-brand" />
              <div>
                <dt className="text-xs text-ink-mute">Where</dt>
                <dd className="font-semibold">
                  {[a.doctor.clinic, a.doctor.city].filter(Boolean).join(", ")}
                </dd>
              </div>
            </div>
          )}
          <div className="flex gap-3">
            <Receipt size={18} className="mt-0.5 text-brand" />
            <div>
              <dt className="text-xs text-ink-mute">Payment</dt>
              <dd className="font-semibold">{paymentLine(a)}</dd>
            </div>
          </div>
          {a.reason && (
            <div>
              <dt className="text-xs text-ink-mute">Reason for visit</dt>
              <dd>{a.reason}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-ink-mute">Booking reference</dt>
            <dd className="font-mono font-semibold">{ref}</dd>
          </div>
          {a.status === "cancelled" && a.cancelReason && (
            <div>
              <dt className="text-xs text-ink-mute">Cancellation</dt>
              <dd>{a.cancelReason}</dd>
            </div>
          )}
        </dl>
        {a.status === "cancelled" && a.refundAmount > 0 && (
          <p className="mt-5 rounded-xl bg-mint px-4 py-3 text-sm text-brand-deep">
            {rupees(a.refundAmount)} is being refunded to your original payment
            method. It usually arrives in 5 to 7 working days.
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mt-5 rounded-xl bg-mint px-4 py-3 text-sm text-brand-deep"
          >
            {notice}
          </p>
        )}
        <div className="mt-6">
          <ErrorNote>{error}</ErrorNote>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {a.status === "pending" && (
            <Button to={`/checkout/${a._id}`}>Pay {rupees(a.fee)}</Button>
          )}
          {canCancel(a) && (
            <Button variant="danger" onClick={() => setDialog(true)}>
              Cancel appointment
            </Button>
          )}
          {a.status === "confirmed" && !canCancel(a) && (
            <p className="text-sm text-ink-mute">
              Cancellation closes {cfg.cancelCutoffHours} hours before the
              visit.
            </p>
          )}
          <Button variant="ghost" to="/appointments">
            All appointments
          </Button>
        </div>
      </div>
      {dialog && (
        <CancelDialog
          appointment={a}
          onClose={() => setDialog(false)}
          onCancelled={(x) => {
            setA(x);
            setDialog(false);
            setNotice("Appointment cancelled. We've emailed you the details.");
          }}
        />
      )}
    </div>
  );
}
