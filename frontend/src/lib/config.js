import { useEffect, useState } from "react";
import { api } from "./api";

const DEFAULTS = {
  paymentMode: "demo",
  keyKind: null,
  holdMinutes: 10,
  cancelCutoffHours: 2,
  cancellationFeePercent: 50,
  bookingWindowDays: 30,
};
let cache = null;

// Public booking rules from the server (cancellation charge, hold time, payment mode), fetched once.
export function useConfig() {
  const [cfg, setCfg] = useState(cache || DEFAULTS);
  useEffect(() => {
    if (cache) return;
    api("/appointments/config")
      .then((c) => {
        cache = { ...DEFAULTS, ...c };
        setCfg(cache);
      })
      .catch(() => {});
  }, []);
  return cfg;
}
