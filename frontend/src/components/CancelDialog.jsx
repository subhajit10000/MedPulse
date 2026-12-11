import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { rupees } from "../lib/format";
import { Button, ErrorNote, Spinner } from "./ui";

// Shows exactly what cancelling costs before the patient commits.
export default function CancelDialog({ appointment: a, onClose, onCancelled }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const keep = useRef(null);

  useEffect(() => {
    api(`/appointments/${a._id}/cancel-preview`)
      .then(setPreview)
      .catch((e) => setError(e.message));
  }, [a._id]);
  useEffect(() => {
    keep.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      onCancelled(
        await api(`/appointments/${a._id}/cancel`, { method: "POST" }),
      );
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  const charged = preview && preview.paid > 0;
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-title"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-3xl bg-card p-6 shadow-2xl">
        <h2 id="cancel-title" className="font-display text-xl font-bold">
          Cancel this appointment?
        </h2>
        {!preview && !error && <Spinner label="Checking refund" />}
        {preview &&
          (charged ? (
            <>
              <p className="mt-2 text-sm text-ink-soft">
                A cancellation charge of {preview.percent}% applies. The rest
                goes back to your original payment method in 5 to 7 working
                days.
              </p>
              <dl className="mt-5 space-y-2.5 rounded-2xl bg-paper p-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Amount paid</dt>
                  <dd className="font-semibold">{rupees(preview.paid)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-ink-soft">
                    Cancellation charge ({preview.percent}%)
                  </dt>
                  <dd className="font-semibold text-danger-ink">
                    − {rupees(preview.cancellationFee)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-line pt-2.5">
                  <dt className="font-semibold">You get back</dt>
                  <dd className="font-display text-lg font-extrabold">
                    {rupees(preview.refund)}
                  </dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">
              You haven't paid for this booking, so nothing is charged. The slot
              is released for other patients.
            </p>
          ))}
        <div className="mt-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button ref={keep} variant="ghost" onClick={onClose}>
            Keep appointment
          </Button>
          <Button
            variant="danger"
            loading={busy}
            disabled={!preview}
            onClick={confirm}
          >
            Cancel appointment
          </Button>
        </div>
      </div>
    </div>
  );
}
