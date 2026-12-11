import { useCallback, useState } from "react";

const KEY = "medpulseTheme";

export function useTheme() {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );
  const toggle = useCallback(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(KEY, next ? "dark" : "light");
    } catch {
      /* storage blocked: theme just won't persist */
    }
    setDark(next);
  }, []);
  return { dark, toggle };
}
