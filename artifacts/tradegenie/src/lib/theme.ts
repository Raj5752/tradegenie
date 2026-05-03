import { useState, useEffect } from "react";
import { setAuthTokenGetter } from "@workspace/api-client-react";

export function useTheme() {
  useEffect(() => {
    const isDark = localStorage.getItem("theme") !== "light";
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);
}

export function initAuth() {
  setAuthTokenGetter(() => localStorage.getItem("tradegenie_token"));
}
