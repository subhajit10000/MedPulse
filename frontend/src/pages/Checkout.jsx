import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CalendarDays, CreditCard, Lock, Timer } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";
import { useConfig } from "../lib/config";
import { Avatar, Button, ErrorNote, Spinner } from "../components/ui";
import { longDate, rupees, time12 } from "../lib/format";

const loadRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = resolve;
    s.onerror = () =>
      reject(
        new Error(
          "Couldn't load the payment window. Check your connection and try again.",
        ),
      );
    document.body.appendChild(s);
  });

function useCountdown(until) {
  const [left, setLeft] = useState(() =>
    until ? new Date(until) - Date.now() : 0,
  );
  useEffect(() => {
    if (!until) return;
    const tick = () => setLeft(new Date(until) - Date.now());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [until]);
  return Math.max(0, Math.floor(left / 1000));
}

export default function Checkout() {
  const { id } = useParams();
  const nav = useNavigate();
  const [a, setA] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const cfg = useConfig();
  const mode = cfg.paymentMode;
  const { user } = useAuth();
  const [card] = useState({
    number: "4242 4242 4242 4242",
    expiry: "12/30",
    cvc: "123",
    name: "",
  });
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    api(`/appointments/${id}`)
      .then((x) => {
        if (x.status === "confirmed")
          return nav(`/appointments/${id}`, { replace: true });
        setA(x);
      })
      .catch((e) => setError(e.message));
  }, [id, nav]);

  const secs = useCountdown(a?.holdExpiresAt);
  const expired =
    a && (a.status !== "pending" || (a.holdExpiresAt && secs === 0));

  async function pay(outcome) {
    setBusy(true);
    setError("");
    try {
      const order = await api(`/appointments/${id}/pay/order`, {
        method: "POST",
      });
      if (order.mode === "demo") {
        await api(`/appointments/${id}/pay/verify`, {
          method: "POST",
          body: { outcome },
        });
        nav(`/appointments/${id}?booked=1`, { replace: true });
        return;
      }
      await loadRazorpay();
      await new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          order_id: order.orderId,
          name: "MedPulse",
          description: `${a.doctor.name}, ${longDate(a.date)} ${time12(a.startTime)}`,
          prefill: {
            name: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
            email: user.email,
            contact: user.phone || "",
          },
          theme: { color: "#0f8b8d" },
          modal: {
            ondismiss: () =>
              reject(
                new Error(
                  "Payment window closed. Your slot is still held, so you can try again.",
                ),
              ),
          },
          handler: async (resp) => {
            try {
              await api(`/appointments/${id}/pay/verify`, {
                method: "POST",
                body: resp,
              });
              nav(`/appointments/${id}?booked=1`, { replace: true });
              resolve();
            } catch (e) {
              reject(e);
            }
          },
        });
        rzp.on("payment.failed", (r) =>
          reject(
            new Error(r.error?.description || "Payment failed. Try again."),
          ),
        );
        rzp.open();
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function release() {
    try {
      await api(`/appointments/${id}/cancel`, { method: "POST" });
    } catch {
      /* already released */
    }
    nav(`/doctors/${a.doctor._id}`);
  }

  if (!a)
    return error ? (
      <div className="mx-auto max-w-xl px-4 py-16">
        <ErrorNote>{error}</ErrorNote>
        <Button variant="ghost" className="mt-4" to="/appointments">
          My appointments
        </Button>
      </div>
    ) : (
      <Spinner />
    );

  const mm = String(Math.floor(secs / 60)).padStart(2, "0"),
    ss = String(secs % 60).padStart(2, "0");
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Confirm and pay</h1>
      {expired ? (
        <div className="mt-8 rounded-2xl border border-line bg-card p-8 text-center">
          <p className="font-display text-xl font-bold">
            This slot is no longer held
          </p>
          <p className="mx-auto mt-2 max-w-md text-ink-soft">
            The 10-minute payment window ended. Choose a time again to keep your
            booking.
          </p>
          <Button className="mt-6" to={`/doctors/${a.doctor._id}`}>
            Choose a time
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-[1fr_1.1fr]">
          <section className="self-start rounded-2xl border border-line bg-card p-6">
            <div className="flex items-center gap-4">
              <Avatar doctor={a.doctor} size={56} />
              <div>
                <p className="font-display text-lg font-bold">
                  {a.doctor.name}
                </p>
                <p className="text-sm text-brand-deep">
                  {a.doctor.specialization}
                </p>
              </div>
            </div>
            <dl className="mt-5 space-y-3 border-t border-line pt-5 text-sm">
              <div className="flex gap-2.5">
                <CalendarDays size={16} className="mt-0.5 text-brand" />
                <div>
                  <dt className="sr-only">When</dt>
                  <dd className="font-semibold">{longDate(a.date)}</dd>
                  <dd className="text-ink-soft">
                    {time12(a.startTime)} to {time12(a.endTime)} IST
                  </dd>
                </div>
              </div>
              {a.reason && (
                <div>
                  <dt className="text-xs text-ink-mute">Reason for visit</dt>
                  <dd>{a.reason}</dd>
                </div>
              )}
            </dl>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-5">
              <span>Consultation fee</span>
              <span className="font-display text-2xl font-extrabold">
                {rupees(a.fee)}
              </span>
            </div>
            <button
              onClick={release}
              className="mt-5 text-sm font-semibold text-ink-mute underline-offset-2 hover:text-danger-ink hover:underline"
            >
              Cancel and release this slot
            </button>
          </section>

          <section className="rounded-2xl border border-line bg-card p-6">
            <div
              className={`mb-5 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${secs < 120 ? "bg-danger-bg text-danger-ink" : "bg-warn-bg text-warn-ink"}`}
              role="timer"
            >
              <Timer size={16} /> Slot held for {mm}:{ss}
            </div>
            {mode === "demo" ? (
              <>
                <p className="rounded-xl border border-dashed border-brand/40 bg-mint px-4 py-3 text-sm text-brand-deep">
                  <b>Demo payment.</b> No real money is charged. Add Razorpay
                  keys on the server to take live payments.
                </p>
                <div className="mt-4 space-y-3">
                  <label className="block text-sm font-semibold">
                    Card number
                    <input
                      readOnly
                      value={card.number}
                      className="mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-3 font-mono text-sm"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block text-sm font-semibold">
                      Expiry
                      <input
                        readOnly
                        value={card.expiry}
                        className="mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-3 font-mono text-sm"
                      />
                    </label>
                    <label className="block text-sm font-semibold">
                      CVC
                      <input
                        readOnly
                        value={card.cvc}
                        className="mt-1.5 w-full rounded-xl border border-line bg-paper px-4 py-3 font-mono text-sm"
                      />
                    </label>
                  </div>
                </div>
              </>
            ) : mode === "unavailable" ? (
              <ErrorNote>
                Online payments aren't set up yet. Please contact the clinic to
                book.
              </ErrorNote>
            ) : (
              <>
                <p className="flex items-start gap-2 text-sm text-ink-soft">
                  <CreditCard
                    size={18}
                    className="mt-0.5 shrink-0 text-brand"
                  />{" "}
                  You'll pay in a secure Razorpay window. UPI, cards, net
                  banking and wallets are accepted.
                </p>
                {cfg.keyKind === "test" && (
                  <p className="mt-3 rounded-xl border border-dashed border-brand/40 bg-mint px-4 py-3 text-sm text-brand-deep">
                    <b>Razorpay test mode.</b> No real money is charged. Use
                    test card 4111 1111 1111 1111 with any future expiry and
                    CVV, or UPI id success@razorpay.
                  </p>
                )}
              </>
            )}
            <div className="mt-4">
              <ErrorNote>{error}</ErrorNote>
            </div>
            <Button
              size="lg"
              className="mt-4 w-full"
              loading={busy}
              disabled={mode === "unavailable"}
              onClick={() => pay("success")}
            >
              <Lock size={16} /> Pay {rupees(a.fee)}
            </Button>
            {mode === "demo" && (
              <button
                disabled={busy}
                onClick={() => pay("fail")}
                className="mt-3 w-full text-center text-xs font-semibold text-ink-mute hover:text-ink"
              >
                Simulate a declined payment
              </button>
            )}
            <p className="mt-4 text-center text-xs text-ink-mute">
              Cancel up to {cfg.cancelCutoffHours} hours before your visit. A{" "}
              {cfg.cancellationFeePercent}% cancellation charge applies.{" "}
              <Link to="/doctors" className="underline">
                Keep browsing
              </Link>
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
