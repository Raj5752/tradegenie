import { useEffect } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

const THEME_KEY = "tradegenie_theme";

export type AppTheme = "dark" | "light" | "green" | "blue";

export function applyTheme(theme: AppTheme) {
  const root = document.documentElement;
  root.classList.remove("dark", "theme-green", "theme-blue");
  if (theme === "dark") {
    root.classList.add("dark");
  } else if (theme === "green") {
    root.classList.add("theme-green");
  } else if (theme === "blue") {
    root.classList.add("theme-blue");
  }
  localStorage.setItem(THEME_KEY, theme);
}

export function useTheme() {
  useEffect(() => {
    const stored = localStorage.getItem(THEME_KEY) as AppTheme | null;
    applyTheme(stored ?? "dark");
  }, []);
}

export function getStoredTheme() {
  return (localStorage.getItem(THEME_KEY) as AppTheme | null) ?? "dark";
}

export function initAuth() {
  setAuthTokenGetter(() => localStorage.getItem("tradegenie_token"));
}
