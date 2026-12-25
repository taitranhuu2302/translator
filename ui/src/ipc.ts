/**
 * The frontend's only seam to the shell.
 *
 * Every command and event is wrapped here with hand-written types that mirror the
 * Rust engine's serde shapes. Components import this module; no component imports
 * `@tauri-apps/api` directly (scripts/test.sh enforces that).
 */
import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

import type { AnswerToken } from "./answerToken";

// --- Model -----------------------------------------------------------------

export type Language = string;

export type Mode = "translate" | "improve";

/** The saved appearance preference. `system` follows the Mac's appearance. */
export type ThemePreference = "system" | "light" | "dark";

export type ProviderId = "azure" | "my_memory" | "groq";

export interface LanguagePair {
  target: Language;
  partner: Language;
}

/** The two languages one translation runs between. Sent only when a window has
 * reversed the direction for itself (the Translate Window's Swap). */
export interface Direction {
  source: Language;
  target: Language;
}

export interface ShortcutBindings {
  quick_translate: string;
  replace: string;
  read_aloud: string;
  translate_window: string;
}

export interface Settings {
  language_pair: LanguagePair;
  shortcuts: ShortcutBindings;
  start_at_login: boolean;
  /** The Azure resource's region, e.g. `westeurope`. Empty means a global
   * resource, and no region header is sent. */
  azure_region: string;
  onboarding_seen: boolean;
  /** Whether a Release build looks for a newer Release at launch and every six
   * hours. A local build has no updater, so it changes nothing there. */
  auto_check_updates: boolean;
  /** Whether finished translations and improvements are written to History.
   * Off by default. Turning it off stops new rows only: entries already stored
   * stay readable and searchable. */
  save_history: boolean;
  /** The saved appearance preference. The shell applies it to the native app
   * appearance and every web view follows. */
  theme: ThemePreference;
  /** Whether launching the app opens the Translate Window. On by default;
   * off keeps Neris in the menu bar until a shortcut or the menu asks. */
  open_window_at_launch: boolean;
}

/** The four things a global shortcut can do. The spelling is the field name in
 * `ShortcutBindings`, so the wire, the settings file and the view share a word. */
export type ShortcutAction =
  | "quick_translate"
  | "replace"
  | "read_aloud"
  | "translate_window";

/** What one rebind did. `problem: null` means it is live and saved; otherwise
 * the stored binding is unchanged and the words say why. */
export interface RebindResult {
  binding: string;
  problem: string | null;
}

/** One action's result after a reset. */
export interface ShortcutStatus {
  action: ShortcutAction;
  binding: string;
  problem: string | null;
}

/** What a reset leaves behind. `save_problem` is set when the live shortcuts
 * changed but the settings file could not be written. */
export interface ResetOutcome {
  settings: Settings;
  bindings: ShortcutStatus[];
  save_problem: string | null;
}

/** What changing the login item left behind. `enabled` is the actual state
 * macOS reports, `settings` what the engine now holds, and `problem` a sentence
 * when the change could not be made or saved. */
export interface StartAtLoginOutcome {
  enabled: boolean;
  settings: Settings;
  problem: string | null;
}

/** Where the updater is in its life. `disabled` is a build that cannot update
 * itself: anything but a Release (local `scripts/build.sh` runs). */
export type UpdateState =
  | "disabled"
  | "idle"
  | "checking"
  | "downloading"
  | "up_to_date"
  | "ready"
  | "failed";

/** The update as the shell holds it. `available_version` is the one downloaded
 * and waiting for a restart when `state` is `ready`. */
export interface UpdateStatus {
  state: UpdateState;
  current_version: string;
  available_version: string | null;
  /** The sentence shown when `state` is `failed`. */
  problem: string | null;
}

/** The text the user selected when a shortcut fired. */
export interface Selection {
  text: string;
}

/** The steps a Replace moves through, as `core` reports them. The HUD names
 * one; the popup draws its own phases with the same words. */
export type ReplacePhase = "capturing" | "translating" | "replacing";

/**
 * What the Translate Window starts with. A missing Selection is an empty
 * `selection`, never a failure; a missing permission is a typed failure.
 */
export type Prefill =
  | { selection: Selection }
  | { failure: EngineError };

/**
 * What Quick Translate starts with, captured before the popup is shown. There
 * is no empty `selection` here: an empty Selection means nothing was selected.
 */
export type PopupPrefill =
  | { selection: Selection }
  | "nothing_selected"
  | { failure: CaptureError };

export interface Translation {
  text: string;
  provider: ProviderId;
  /** The language this text was translated from, as the engine resolved it
   * before the request. Unlike `detected_source`, it is never a provider's
   * opinion; it is the Direction the translation actually ran in. */
  source: Language;
  /** What the provider reported detecting, when it reports anything. Recorded,
   * never used to choose the Direction. */
  detected_source: Language | null;
  target: Language;
}

export interface Improvement {
  corrected: string;
  better: string;
}

/** Which half of an `Improvement` a streamed chunk belongs to. */
export type ImprovePart = "corrected" | "better";

export type TextOutcome =
  | { translation: Translation }
  | { improvement: Improvement };

export interface QuickTranslation {
  source_text: string;
  translation: Translation;
}

export interface Replacement {
  source_text: string;
  translation: Translation;
}

export interface ReadAloud {
  spoken_text: string;
}

export interface HistoryEntry {
  source: string;
  result: string;
  provider: ProviderId;
  mode: Mode;
  created_at: number;
  /** The direction the result was produced in, when it was known. */
  direction: Direction | null;
  /** Improve's corrected sentence; null for a translation, and for rows written
   * before Improve stored both parts. */
  corrected: string | null;
}

export interface ProviderStatus {
  azure_configured: boolean;
  groq_configured: boolean;
  /** Skipped for the rest of this session after an auth or quota failure. */
  azure_skipped: boolean;
  groq_skipped: boolean;
}

// --- Errors ----------------------------------------------------------------

export type CaptureError =
  | "no_accessibility"
  | "secure_input"
  | "nothing_selected"
  | "nothing_to_replace"
  | "not_writable"
  | { unavailable: { reason: string } };

/**
 * Why an authentication failure happened. A bad key is fixed with a new key; a
 * refused resource (Azure 403/403000) has a working key and needs the Azure
 * resource itself checked.
 */
export type AuthFailure = "invalid_key" | "resource_not_authorized";

export type ProviderError =
  | "not_configured"
  | "offline"
  /** The provider needs a key it does not have. It names the provider, so the
   * pane can say which key to add instead of "no provider is available". */
  | { missing_key: { provider: ProviderId } }
  | { quota_exceeded: { provider: ProviderId } }
  | {
      authentication_failed: {
        provider: ProviderId;
        /** Absent in payloads written before the cause existed: a bad key. */
        cause?: AuthFailure;
      };
    }
  | { network: { provider: ProviderId; message: string } }
  | { malformed_response: { provider: ProviderId; message: string } }
  | { unavailable: { reason: string } };

export type SpeechError =
  | { no_voice: { language: Language } }
  | { unavailable: { reason: string } };

export type HistoryError =
  | { unavailable: { reason: string } }
  | { storage: { message: string } };

export type SettingsError =
  | { unavailable: { reason: string } }
  | { storage: { message: string } };

export type CredentialError =
  | { unavailable: { reason: string } }
  | { storage: { message: string } };

/** Every engine outcome is a typed success or one of these. */
export type EngineError =
  /** Text was empty after trimming, so the engine made no request at all. */
  | "nothing_to_translate"
  | { capture: CaptureError }
  | { provider: ProviderError }
  | { speech: SpeechError }
  | { history: HistoryError }
  | { settings: SettingsError }
  | { credentials: CredentialError };

// --- Commands --------------------------------------------------------------

function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  return invoke<T>(command, args);
}

export const ipc = {
  quickTranslate: (): Promise<QuickTranslation> => call("quick_translate"),
  replaceSelection: (): Promise<Replacement> => call("replace_selection"),

  /** The popup's Enter: overwrite the captured Selection with the translation
   * already on screen. It neither re-reads the Selection nor translates again. */
  replaceWithTranslation: (
    sourceText: string,
    translation: Translation,
  ): Promise<Replacement> =>
    call("replace_with_translation", { sourceText, translation }),
  /** The step the Replace running now is on, or `null` when none runs. The HUD
   * claims this on mount, before an event can reach a page that just loaded. */
  replaceHudPhase: (): Promise<ReplacePhase | null> =>
    call("replace_hud_phase"),
  readAloud: (): Promise<ReadAloud> => call("read_aloud"),
  /** Translate or improve typed text. `direction` is omitted for the saved
   * Language Pair and given only after Swap, which applies to one window. */
  translateText: (
    text: string,
    mode: Mode,
    direction?: Direction | null,
  ): Promise<TextOutcome> =>
    call("translate_text", { text, mode, direction: direction ?? null }),
  /** The Direction a translation of `text` would run in, for naming it beside
   * the input before the user submits. `null` means the local guess could not
   * name a language. It is a label only: submitting resolves the direction
   * again, so this never decides where text goes. */
  detectDirection: (
    text: string,
    pair: LanguagePair,
  ): Promise<Direction | null> =>
    call("detect_direction", {
      text,
      target: pair.target,
      partner: pair.partner,
    }),
  /** Improve typed English and stream it back. The command returns once the
   * worker is started; the answer arrives as `translation-chunk`,
   * `translation-done` and `translation-error`, all tagged with the token's
   * wire id. */
  improveText: (token: AnswerToken, text: string): Promise<void> =>
    call("improve_text", { requestId: requestIdFor(token), text }),
  providerStatus: (): Promise<ProviderStatus> => call("provider_status"),

  /** Save one provider's API key in the Keychain. An empty key clears it. The
   * key is never written to the settings file or logged. */
  saveProviderKey: (provider: ProviderId, key: string): Promise<ProviderStatus> =>
    call("save_provider_key", { provider, key }),

  clearProviderKey: (provider: ProviderId): Promise<ProviderStatus> =>
    call("clear_provider_key", { provider }),

  getSettings: (): Promise<Settings> => call("get_settings"),
  saveSettings: (settings: Settings): Promise<void> =>
    call("save_settings", { settings }),

  /** Rebind one global shortcut. The engine decides: invalid, already used by
   * another action, unchanged, macOS refused, or applied. Only an applied
   * binding is live and saved. */
  rebindShortcut: (
    action: ShortcutAction,
    binding: string,
  ): Promise<RebindResult> =>
    call("rebind_shortcut", { action, binding }),

  /** Put the shipped shortcuts and the default pair back. History and keys are
   * untouched, and each shipped binding reports whether macOS accepted it. */
  resetShortcutsAndLanguagePair: (): Promise<ResetOutcome> =>
    call("reset_shortcuts_and_language_pair"),

  /** The shortcuts macOS refused when Neris started. Each stays until that
   * action is rebound or the shortcuts are reset. */
  shortcutConflicts: (): Promise<ShortcutStatus[]> =>
    call("shortcut_conflicts"),

  /** The actual login-item state macOS reports, never the saved preference. */
  startAtLoginEnabled: (): Promise<boolean> => call("start_at_login_enabled"),

  /** Enable or disable starting at login and save the preference. The answer
   * carries the state macOS ended up in and a sentence when it did not stick. */
  setStartAtLogin: (enabled: boolean): Promise<StartAtLoginOutcome> =>
    call("set_start_at_login", { enabled }),

  searchHistory: (query: string, limit: number): Promise<HistoryEntry[]> =>
    call("search_history", { query, limit }),

  /** Shape a stored entry for the window again. It reads no provider and
   * writes no history row. */
  reopenHistoryEntry: (entry: HistoryEntry): Promise<TextOutcome> =>
    call("reopen_history_entry", { entry }),

  /** The Selection captured when the window was opened, or null if none is
   * waiting. Capture happens before the window is shown, so this is the only
   * way the input pane learns what was selected. */
  takeSelectionPrefill: (): Promise<Prefill | null> =>
    call("take_selection_prefill"),

  /** The Selection captured before the popup was shown, or null if none is
   * waiting. The popup claims this on mount and on every `popup-prefill`. */
  takePopupPrefill: (): Promise<PopupPrefill | null> =>
    call("take_popup_prefill"),

  /** Dismiss the popup from inside it (Escape, or losing focus). */
  hidePopup: (): Promise<void> => call("hide_popup"),

  /** The popup's card measured its own content. The shell clamps the height to
   * the panel's bounds and re-places the card; this side never decides either. */
  setPopupHeight: (height: number): Promise<void> =>
    call("set_popup_height", { height }),

  /** The popup's Copy button: plain text to the system clipboard. */
  copyText: (text: string): Promise<void> => call("copy_text", { text }),

  accessibilityGranted: (): Promise<boolean> => call("accessibility_granted"),

  /** Ask macOS to prompt for Accessibility; resolves to the state after asking. */
  requestAccessibility: (): Promise<boolean> => call("request_accessibility"),

  /** Open System Settings at Privacy & Security → Accessibility. */
  openAccessibilitySettings: (): Promise<void> => call("open_accessibility_settings"),

  completeOnboarding: (): Promise<Settings> => call("complete_onboarding"),

  /** The update as the shell holds it right now, so a pane that opens late
   * still knows whether one is waiting. */
  updateStatus: (): Promise<UpdateStatus> => call("update_status"),

  /** Look for a newer Release now, download it, and answer with the state it
   * ended in. The background schedule is untouched. */
  checkForUpdates: (): Promise<UpdateStatus> => call("check_for_updates"),

  /** Quit and relaunch into the update already downloaded. Refused unless the
   * shell holds a ready one, so the button that calls this is only drawn then. */
  restartToUpdate: (): Promise<void> => call("restart_to_update"),
};

// --- Request ids -----------------------------------------------------------

/**
 * The shell knows one string request id per streamed Improve attempt; the UI
 * knows tokens. Both directions of that conversion live here, so no sender
 * invents an id and no listener parses one.
 */
export function requestIdFor(token: AnswerToken): string {
  return `${token.session}:${token.sequence}`;
}

/** The token an id stands for, or null when the id is not one this build
 * minted — which is the same as an answer for no attempt. */
export function tokenForRequestId(requestId: string): AnswerToken | null {
  const match = /^(\d+):(\d+)$/.exec(requestId);
  if (!match) return null;
  return { session: Number(match[1]), sequence: Number(match[2]) };
}

// --- Events ----------------------------------------------------------------

/**
 * Stream shapes as the shell sends them. Translation and Improve share one
 * event shape so the views have one code path; `part` is present only for
 * Improve, where each chunk belongs to the Corrected or the Better section.
 */
export interface TranslationChunk {
  request_id: string;
  text: string;
  part?: ImprovePart;
}

export interface TranslationDone {
  request_id: string;
  outcome: TextOutcome;
}

export interface TranslationError {
  request_id: string;
  error: EngineError;
}

/** What a listener sees: the same stream, with the wire id already turned back
 * into the token the surface stores. */
export interface TranslationChunkEvent {
  token: AnswerToken;
  text: string;
  part?: ImprovePart;
}

export interface TranslationDoneEvent {
  token: AnswerToken;
  outcome: TextOutcome;
}

export interface TranslationErrorEvent {
  token: AnswerToken;
  error: EngineError;
}

export const EVENTS = {
  translationChunk: "translation-chunk",
  translationDone: "translation-done",
  translationError: "translation-error",
  selectionPrefill: "selection-prefill",
  popupPrefill: "popup-prefill",
  replaceHudPhase: "replace-hud-phase",
  updateStatus: "update-status",
} as const;

/** Emitted after the popup is shown. The payload is empty: call
 * `takePopupPrefill` to claim what was captured. */
export function onPopupPrefill(handler: () => void): Promise<UnlistenFn> {
  return listen(EVENTS.popupPrefill, () => handler());
}

/** Emitted after the window is opened from a Selection. The payload is empty:
 * call `takeSelectionPrefill` to claim what was captured. */
export function onSelectionPrefill(handler: () => void): Promise<UnlistenFn> {
  return listen(EVENTS.selectionPrefill, () => handler());
}

/** Every step of a Replace, and the current one again as the HUD appears. */
export function onReplaceHudPhase(
  handler: (phase: ReplacePhase) => void,
): Promise<UnlistenFn> {
  return listen<ReplacePhase>(EVENTS.replaceHudPhase, ({ payload }) =>
    handler(payload),
  );
}

/** Every move the updater makes, from a check starting to an update waiting for
 * a restart. The window that opens mid-flight calls `updateStatus` once. */
export function onUpdateStatus(
  handler: (status: UpdateStatus) => void,
): Promise<UnlistenFn> {
  return listen<UpdateStatus>(EVENTS.updateStatus, ({ payload }) =>
    handler(payload),
  );
}

export function onTranslationChunk(
  handler: (event: TranslationChunkEvent) => void,
): Promise<UnlistenFn> {
  return listen<TranslationChunk>(EVENTS.translationChunk, ({ payload }) => {
    const token = tokenForRequestId(payload.request_id);
    if (!token) return;
    handler({ token, text: payload.text, part: payload.part });
  });
}

export function onTranslationDone(
  handler: (event: TranslationDoneEvent) => void,
): Promise<UnlistenFn> {
  return listen<TranslationDone>(EVENTS.translationDone, ({ payload }) => {
    const token = tokenForRequestId(payload.request_id);
    if (!token) return;
    handler({ token, outcome: payload.outcome });
  });
}

export function onTranslationError(
  handler: (event: TranslationErrorEvent) => void,
): Promise<UnlistenFn> {
  return listen<TranslationError>(EVENTS.translationError, ({ payload }) => {
    const token = tokenForRequestId(payload.request_id);
    if (!token) return;
    handler({ token, error: payload.error });
  });
}
