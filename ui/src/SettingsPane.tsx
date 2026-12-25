import { useCallback, useEffect, useState, type ReactNode } from "react";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { formatShortcut } from "./format";
import {
  ipc,
  type Settings,
  type ShortcutAction,
  type ShortcutStatus,
  type ThemePreference,
} from "./ipc";
import { LanguagePairControls } from "./LanguagePairControls";
import { ProviderSettings } from "./ProviderSettings";
import { captureBinding, type KeyPress } from "./shortcuts";
import { settingsWriter } from "./settingsWrite";
import { UpdateSettings } from "./UpdateSettings";

/** The four actions, named the way the engine names them in its messages. */
const ACTIONS: { action: ShortcutAction; label: string; description: string }[] =
  [
    {
      action: "quick_translate",
      label: "Quick Translate",
      description: "Shows a translation of the Selection in a popup.",
    },
    {
      action: "replace",
      label: "Replace",
      description: "Replaces the Selection with its translation.",
    },
    {
      action: "read_aloud",
      label: "Read Aloud",
      description: "Speaks the Selection in its own language.",
    },
    {
      action: "translate_window",
      label: "Translate Window",
      description: "Opens this window with the Selection.",
    },
  ];

const THEMES: { theme: ThemePreference; label: string; icon: typeof SunIcon }[] =
  [
    { theme: "system", label: "System", icon: MonitorIcon },
    { theme: "light", label: "Light", icon: SunIcon },
    { theme: "dark", label: "Dark", icon: MoonIcon },
  ];

/**
 * Everything the Settings surface changes: one Target for the Language Pair, four
 * global shortcuts captured by pressing them, the provider rows, and the reset.
 * Every write goes through the engine's settings store; a change the engine
 * refuses is shown where it was made and the saved value stays as it was.
 */
export function SettingsPane({
  settings,
  onSettingsSaved,
}: {
  settings: Settings;
  onSettingsSaved: (settings: Settings) => void;
}) {
  const [recording, setRecording] = useState<ShortcutAction | null>(null);
  const [problems, setProblems] = useState<
    Partial<Record<ShortcutAction, string>>
  >({});
  const [historyNotice, setHistoryNotice] = useState<string | null>(null);
  const [themeNotice, setThemeNotice] = useState<string | null>(null);
  const [openAtLaunchNotice, setOpenAtLaunchNotice] = useState<string | null>(
    null,
  );
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetProblems, setResetProblems] = useState<string[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loginEnabled, setLoginEnabled] = useState<boolean | null>(null);
  const [loginProblem, setLoginProblem] = useState<string | null>(null);
  const [launchConflicts, setLaunchConflicts] = useState<ShortcutStatus[]>([]);

  // The shortcuts macOS refused at launch are not a per-row problem until the
  // user tries that row; they are fetched once so the first painted list says
  // which actions are not working.
  const loadConflicts = useCallback(async () => {
    try {
      setLaunchConflicts(await ipc.shortcutConflicts());
    } catch {
      // The launch check could not be read; the rows still work as they are.
    }
  }, []);

  useEffect(() => {
    void loadConflicts();
  }, [loadConflicts]);

  // The switch shows what macOS actually has, not what the settings file
  // remembers: a login item the user removed by hand must not read as on.
  useEffect(() => {
    let cancelled = false;
    ipc
      .startAtLoginEnabled()
      .then((enabled) => {
        if (!cancelled) setLoginEnabled(enabled);
      })
      .catch(() => {
        if (!cancelled) {
          setLoginProblem("The login item state could not be read.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveStartAtLogin = async (enabled: boolean) => {
    setBusy(true);
    setLoginProblem(null);
    try {
      const outcome = await ipc.setStartAtLogin(enabled);
      setLoginEnabled(outcome.enabled);
      // A failed read answers with defaults that are not the user's settings;
      // only a change that actually reached the file is safe to mirror here.
      if (!outcome.problem) onSettingsSaved(outcome.settings);
      if (outcome.problem) setLoginProblem(outcome.problem);
    } catch {
      setLoginProblem("The login item could not be changed.");
      // The command refused outright; ask again rather than assume a state.
      try {
        setLoginEnabled(await ipc.startAtLoginEnabled());
      } catch {
        // The actual state stays unknown; the switch keeps its last value.
      }
    } finally {
      setBusy(false);
    }
  };

  // The shell applies the saved appearance to the whole app as a side effect of
  // this save, so the native chrome and every window follow at once.
  const saveTheme = async (theme: ThemePreference) => {
    setBusy(true);
    setThemeNotice(null);
    try {
      const outcome = await settingsWriter.change({ kind: "theme", theme });
      if (outcome.mirror === null) {
        setThemeNotice(outcome.problem);
        return;
      }
      onSettingsSaved(outcome.mirror.settings);
      setThemeNotice(outcome.notice);
    } finally {
      setBusy(false);
    }
  };

  const saveOpenAtLaunch = async (enabled: boolean) => {
    setBusy(true);
    setOpenAtLaunchNotice(null);
    try {
      const outcome = await settingsWriter.change({
        kind: "open_window_at_launch",
        enabled,
      });
      if (outcome.mirror === null) {
        setOpenAtLaunchNotice(outcome.problem);
        return;
      }
      onSettingsSaved(outcome.mirror.settings);
      setOpenAtLaunchNotice(outcome.notice);
    } finally {
      setBusy(false);
    }
  };

  // History recording changes only what future results do: entries already
  // stored stay readable, so this is a plain settings write, not a purge.
  const saveHistory = async (enabled: boolean) => {
    setBusy(true);
    setHistoryNotice(null);
    try {
      const outcome = await settingsWriter.change({
        kind: "save_history",
        enabled,
      });
      if (outcome.mirror === null) {
        setHistoryNotice(outcome.problem);
        return;
      }
      onSettingsSaved(outcome.mirror.settings);
      setHistoryNotice(outcome.notice);
    } finally {
      setBusy(false);
    }
  };

  const applyRebind = useCallback(
    async (action: ShortcutAction, binding: string) => {
      setRecording(null);
      setBusy(true);
      try {
        const outcome = await settingsWriter.change({
          kind: "rebind",
          action,
          binding,
        });
        if (outcome.mirror === null) {
          setProblems((current) => ({ ...current, [action]: outcome.problem }));
          return;
        }
        // Only a binding that is both live and saved enters the view: what is
        // shown and what relaunching will restore are the same thing.
        setProblems((current) => {
          const next = { ...current };
          delete next[action];
          return next;
        });
        // The shell drops this action's launch refusal when the rebind is
        // saved; mirror that instead of re-showing a refusal that is gone.
        setLaunchConflicts((current) =>
          current.filter((status) => status.action !== action),
        );
        onSettingsSaved(outcome.mirror.settings);
      } finally {
        setBusy(false);
      }
    },
    [onSettingsSaved],
  );

  // Press-to-record: while an action is listening, the next combination is the
  // new binding. Modifier-only presses keep listening; Escape cancels. The
  // listener runs in the capture phase so a combination never also reaches the
  // window as a command.
  useEffect(() => {
    if (!recording) return;

    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.code === "Escape") {
        setRecording(null);
        return;
      }
      const binding = captureBinding(event as KeyPress);
      if (!binding) return;
      void applyRebind(recording, binding);
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [recording, applyRebind]);

  const reset = async () => {
    setBusy(true);
    setResetNotice(null);
    setResetProblems([]);
    try {
      const outcome = await settingsWriter.change({ kind: "reset" });
      setResetProblems(outcome.refusals);
      if (outcome.mirror === null) {
        setResetNotice(outcome.problem);
        return;
      }
      onSettingsSaved(outcome.mirror.settings);
      setProblems({});
      setResetNotice(outcome.notice);
      setConfirmReset(false);
    } finally {
      setBusy(false);
      // A reset clears every launch refusal; read the list back rather than
      // assuming it, because the command may have failed before clearing.
      void loadConflicts();
    }
  };

  const problemConflicts = launchConflicts.filter(
    (status) => status.problem !== null,
  );

  return (
    <div className="flex flex-col gap-6 px-4 py-4">
      <Section title="Appearance">
        <Group>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Label id="appearance-label" className="font-normal">
                Theme
              </Label>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Follows the Mac, or stays Light or Dark.
              </p>
            </div>
            <div
              role="group"
              aria-labelledby="appearance-label"
              className="flex shrink-0 items-center gap-0.5 rounded-md bg-muted p-0.5"
            >
              {THEMES.map(({ theme, label, icon: Icon }) => (
                <button
                  key={theme}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={settings.theme === theme}
                  disabled={busy}
                  onClick={() => {
                    void saveTheme(theme);
                  }}
                  className={cn(
                    "inline-flex size-7 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50",
                    settings.theme === theme &&
                      "bg-card text-foreground shadow-sm",
                  )}
                >
                  <Icon aria-hidden="true" className="size-3.5" />
                </button>
              ))}
            </div>
          </div>
          {themeNotice ? (
            <p className="text-xs text-muted-foreground">{themeNotice}</p>
          ) : null}
        </Group>
      </Section>

      <Section title="Language Pair">
        <Group>
          <LanguagePairControls
            pair={settings.language_pair}
            onSettingsSaved={onSettingsSaved}
          />
        </Group>
      </Section>

      <Section title="Startup">
        <Group className="gap-0 p-0">
          <div className="divide-y divide-border/50">
            <div className="flex items-center justify-between gap-3 px-3.5 py-3">
              <Label htmlFor="start-at-login" className="font-normal">
                Start Neris at login
              </Label>
              <Switch
                id="start-at-login"
                checked={loginEnabled ?? false}
                disabled={busy || loginEnabled === null}
                onCheckedChange={(checked) => {
                  void saveStartAtLogin(checked);
                }}
              />
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-3">
              <div className="min-w-0">
                <Label htmlFor="open-at-launch" className="font-normal">
                  Open Translate Window at launch
                </Label>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Off keeps Neris in the menu bar until you ask for the window.
                </p>
              </div>
              <Switch
                id="open-at-launch"
                checked={settings.open_window_at_launch}
                disabled={busy}
                onCheckedChange={(checked) => {
                  void saveOpenAtLaunch(checked);
                }}
              />
            </div>
          </div>
          {loginProblem ? (
            <p className="px-3.5 pb-3 text-xs text-destructive" role="alert">
              {loginProblem}
            </p>
          ) : null}
          {openAtLaunchNotice ? (
            <p className="px-3.5 pb-3 text-xs text-muted-foreground">
              {openAtLaunchNotice}
            </p>
          ) : null}
        </Group>
      </Section>

      <Section title="History">
        <Group>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="save-history" className="font-normal">
              Save translations to History
            </Label>
            <Switch
              id="save-history"
              checked={settings.save_history}
              disabled={busy}
              onCheckedChange={(checked) => {
                void saveHistory(checked);
              }}
            />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Off by default. Entries already saved stay on this Mac and can still be
            opened from History.
          </p>
          {historyNotice ? (
            <p className="text-xs text-muted-foreground">{historyNotice}</p>
          ) : null}
        </Group>
      </Section>

      <Section title="Shortcuts">
        {problemConflicts.length > 0 ? (
          <div
            role="status"
            className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5"
          >
            <p className="text-xs text-foreground">
              These shortcuts were not live when Neris started:
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {problemConflicts.map((status) => (
                <li className="text-xs text-destructive" key={status.action}>
                  <strong className="font-medium">
                    {actionLabel(status.action)}
                  </strong>{" "}
                  ({formatShortcut(status.binding)}): {status.problem}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <p className="text-xs leading-relaxed text-muted-foreground">
          Choose one, then press the combination you want. At least one of Ctrl,
          Alt, Cmd or Shift is required.
        </p>

        <Group className="gap-0 p-0">
          <div className="divide-y divide-border/50">
            {ACTIONS.map(({ action, label, description }) => (
              <div
                key={action}
                className="flex flex-col gap-1.5 px-3.5 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-body font-medium tracking-ui text-foreground">
                      {label}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {recording === action ? (
                      <span className="text-xs text-primary">
                        Press the combination…
                      </span>
                    ) : (
                      <Kbd>{formatShortcut(settings.shortcuts[action])}</Kbd>
                    )}
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() =>
                        setRecording(recording === action ? null : action)
                      }
                      disabled={
                        busy || (recording !== null && recording !== action)
                      }
                    >
                      {recording === action ? "Listening…" : "Change"}
                    </Button>
                  </div>
                </div>
                {problems[action] ? (
                  <p className="text-xs text-destructive" role="alert">
                    {problems[action]}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </Group>
      </Section>

      <Section title="Providers">
        <ProviderSettings
          settings={settings}
          onSettingsSaved={onSettingsSaved}
        />
      </Section>

      <Section title="Updates">
        <Group>
          <UpdateSettings
            settings={settings}
            onSettingsSaved={onSettingsSaved}
          />
        </Group>
      </Section>

      <Section title="Reset">
        <Group>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Puts back the shipped shortcuts and the default language pair.
            History and API keys are kept.
          </p>
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="destructive" onClick={reset} disabled={busy}>
                Reset shortcuts and language pair
              </Button>
              <Button
                variant="ghost"
                onClick={() => setConfirmReset(false)}
                disabled={busy}
              >
                Keep my settings
              </Button>
            </div>
          ) : (
            <div>
              <Button
                variant="outline"
                onClick={() => setConfirmReset(true)}
                disabled={busy}
              >
                Reset shortcuts and language pair…
              </Button>
            </div>
          )}
          {resetNotice ? (
            <p className="text-xs text-muted-foreground">{resetNotice}</p>
          ) : null}
          {resetProblems.length > 0 ? (
            <ul className="flex flex-col gap-1">
              {resetProblems.map((problem) => (
                <li className="text-xs text-destructive" key={problem}>
                  {problem}
                </li>
              ))}
            </ul>
          ) : null}
        </Group>
      </Section>
    </div>
  );
}

/** One titled block of the sheet. The heading is a label, not a landmark: the
 * sheet already has one title. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="select-none px-0.5 text-xs font-semibold tracking-ui text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

/** One inset group: the macOS grouped-form look, one card per section. */
function Group({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-lg border border-border/60 bg-card px-3.5 py-3",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The name the Settings rows and the launch warning share for an action. */
function actionLabel(action: ShortcutAction): string {
  return ACTIONS.find((entry) => entry.action === action)?.label ?? action;
}
