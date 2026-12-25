import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Preference = "system" | "light" | "dark";

const OPTIONS: Preference[] = ["system", "light", "dark"];

/**
 * Dev-only theme switch for the preview harness. The real app resolves the
 * theme from the saved setting through the shell's native appearance; the
 * browser has no shell, so the harness lets the reviewer force either theme.
 */
export function PreviewThemeSwitch() {
  const [preference, setPreference] = useState<Preference>("system");

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark =
        preference === "system" ? media.matches : preference === "dark";
      const root = document.documentElement;
      root.classList.toggle("dark", dark);
      root.style.colorScheme = dark ? "dark" : "light";
      root.dataset.theme = dark ? "dark" : "light";
    };

    apply();
    if (preference !== "system") return;
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [preference]);

  return (
    <div
      role="group"
      aria-label="Preview theme"
      className="flex items-center gap-0.5 rounded-md bg-muted p-0.5"
    >
      {OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={preference === option}
          onClick={() => setPreference(option)}
          className={cn(
            "rounded px-1.5 py-0.5 text-2xs font-medium capitalize transition-colors",
            preference === option
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
