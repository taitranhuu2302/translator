import { useId, useState } from "react";
import { ArrowLeftRightIcon } from "lucide-react";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { LanguagePair, Settings } from "./ipc";
import { languageName, OFFERED_LANGUAGES } from "./languageLabel";
import {
  directionSentence,
  type LanguagePairSide,
} from "./settingsView";
import { settingsWriter } from "./settingsWrite";

/**
 * The two sides of the Language Pair, in the Settings form and in the Translate
 * Window's language bar. Choosing a language that is already on the other side
 * makes the writer swap the pair, so the same language can never be on both
 * sides. Every change goes through the shared settings write protocol.
 */
export function LanguagePairControls({
  pair,
  onSettingsSaved,
  variant = "settings",
}: {
  pair: LanguagePair;
  onSettingsSaved: (settings: Settings) => void;
  variant?: "settings" | "bar";
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fromId = useId();
  const toId = useId();

  const change = async (side: LanguagePairSide, language: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const outcome = await settingsWriter.change({
        kind: "language_pair",
        side,
        language,
      });
      if (outcome.mirror === null) {
        setNotice(outcome.problem);
        return;
      }
      onSettingsSaved(outcome.mirror.settings);
      setNotice(outcome.notice);
    } finally {
      setBusy(false);
    }
  };

  const select = (
    side: LanguagePairSide,
    value: string,
    id?: string,
  ) => {
    const offered = OFFERED_LANGUAGES.some(
      (language) => language.code === value,
    );
    return (
      <Select
        value={value}
        onValueChange={(next) => {
          void change(side, next as string);
        }}
        disabled={busy}
      >
        <SelectTrigger
          id={id}
          aria-label={side === "partner" ? "From language" : "To language"}
          size={variant === "bar" ? "sm" : "default"}
          className={
            variant === "bar"
              ? "w-auto min-w-0 gap-1 border-border/60 px-2"
              : "w-full"
          }
        >
          {/* The trigger names the language, not its code: Base UI prints the
              raw value unless told how to read it. */}
          <SelectValue>
            {(current) => languageName(String(current ?? ""))}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {OFFERED_LANGUAGES.map((language) => (
            <SelectItem key={language.code} value={language.code}>
              {language.name}
            </SelectItem>
          ))}
          {/* A language saved outside this view still shows instead of a blank
              select; choosing an offered language replaces it. */}
          {offered ? null : (
            <SelectItem value={value}>{languageName(value)}</SelectItem>
          )}
        </SelectContent>
      </Select>
    );
  };

  if (variant === "bar") {
    return (
      <div className="flex select-none items-center gap-1.5">
        {select("partner", pair.partner)}
        <ArrowLeftRightIcon
          aria-hidden="true"
          className="size-3.5 shrink-0 text-muted-foreground"
        />
        {select("target", pair.target)}
        {notice ? (
          <span className="ml-1 truncate text-xs text-muted-foreground">
            {notice}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={fromId} className="font-normal">
            From
          </Label>
          {select("partner", pair.partner, fromId)}
        </div>

        <ArrowLeftRightIcon
          aria-hidden="true"
          className="mb-2 size-4 text-muted-foreground"
        />

        <div className="flex min-w-0 flex-col gap-2">
          <Label htmlFor={toId} className="font-normal">
            To
          </Label>
          {select("target", pair.target, toId)}
        </div>
      </div>

      <p
        className="text-xs leading-relaxed text-muted-foreground"
        aria-live="polite"
      >
        {directionSentence(pair)}
      </p>
      {notice ? (
        <p className="text-xs text-muted-foreground">{notice}</p>
      ) : null}
    </div>
  );
}
