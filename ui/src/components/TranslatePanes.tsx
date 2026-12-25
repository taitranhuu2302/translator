import {
  ArrowLeftRightIcon,
  CheckIcon,
  CopyIcon,
  LoaderIcon,
  SparklesIcon,
  TextCursorInputIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { providerLabel } from "../format";
import { partLabel, type ImproveResult } from "../improveWindow";
import { directionLabel } from "../languageLabel";
import type {
  Direction,
  ImprovePart,
  LanguagePair,
  Mode,
  Settings,
} from "../ipc";
import { LanguagePairControls } from "../LanguagePairControls";
import { NoticeView } from "../NoticeView";
import type { TranslateResult } from "../translateWindow";
import { EmptyState } from "./EmptyState";

const IMPROVE_PARTS: ImprovePart[] = ["corrected", "better"];

/**
 * One workspace in two roles.
 *
 * The workspace is a single surface split by a hairline: Source sits on the
 * quieter tone, the result on the higher one, so the eye reads input → output
 * rather than two unrelated boxes. Both modes draw this — only the labels, the
 * placeholder and the result body change.
 */
export function TranslatePanes({
  mode,
  text,
  onTextChange,
  onSubmit,
  result,
  liveDirection,
  improvement,
  copied,
  copiedPart,
  onCopy,
  onCopyPart,
  onSwap,
  canSwap,
  shortcut,
  languagePair,
  onSettingsSaved,
}: {
  mode: Mode;
  text: string;
  onTextChange: (value: string) => void;
  onSubmit: () => void;
  result: TranslateResult;
  /** The direction the next Translate would run in, or null when the text has
   * no guess to show. It labels the Source pane and decides nothing. */
  liveDirection: Direction | null;
  improvement: ImproveResult;
  copied: boolean;
  copiedPart: ImprovePart | null;
  onCopy: () => void;
  onCopyPart: (part: ImprovePart) => void;
  onSwap: () => void;
  canSwap: boolean;
  shortcut: string;
  /** The saved pair, drawn as the window's language bar when present. */
  languagePair?: LanguagePair;
  onSettingsSaved?: (settings: Settings) => void;
}) {
  const isImprove = mode === "improve";
  const busy = isImprove
    ? improvement.phase === "improving"
    : result.phase === "translating";
  const actionLabel = isImprove ? "Improve" : "Translate";
  const canCopy = !isImprove && result.phase === "translated";
  const improveParts =
    improvement.phase === "improving" || improvement.phase === "improved"
      ? improvement
      : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
      {languagePair && onSettingsSaved ? (
        <LanguagePairControls
          pair={languagePair}
          onSettingsSaved={onSettingsSaved}
          variant="bar"
        />
      ) : null}
      <div className="grid min-h-0 flex-1 grid-cols-2 overflow-hidden rounded-xl border border-border/60 bg-card">
        <section className="@container flex min-h-0 flex-col bg-background/60 dark:bg-background/40">
          <PaneHeader label="Source">
            {/* The live Detection. It sits in the header, not in an aria-live
                region: it changes with every keystroke and is advice, not an
                announcement. An em dash is the honest answer when the guess has
                nothing to name. */}
            {isImprove ? null : (
              <span className="ml-auto min-w-0 truncate text-xs text-muted-foreground">
                {liveDirection ? directionLabel(liveDirection) : "—"}
              </span>
            )}
          </PaneHeader>

          <Textarea
            aria-label={isImprove ? "English text to improve" : "Text to translate"}
            className="min-h-0 flex-1 resize-none rounded-none border-0 bg-transparent px-4 py-3 tracking-content shadow-none focus-visible:ring-0 dark:bg-transparent"
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
            onKeyDown={(event) => {
              // Enter acts; Shift+Enter is the newline the editor needs.
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                onSubmit();
              }
            }}
            placeholder={
              isImprove
                ? "Type an English sentence to correct and improve."
                : `Select text in any app and press ${shortcut}, or type here.`
            }
            spellCheck={false}
            autoFocus
          />

          <footer className="flex shrink-0 items-center gap-3 px-4 pt-1 pb-3">
            <Button
              onClick={onSubmit}
              className="min-w-20 px-3 text-body font-semibold"
            >
              {busy ? <LoaderIcon className="animate-spin" /> : null}
              {actionLabel}
            </Button>
            {/* At the window's narrowest the button and this hint cannot both be
                whole, so the hint steps aside rather than ending in an ellipsis. */}
            <span className="hidden truncate text-xs text-muted-foreground @[22rem]:inline">
              {text.trim().length === 0
                ? isImprove
                  ? "Nothing to improve — the window opens empty."
                  : "Nothing selected — the window opens empty."
                : `Enter ${isImprove ? "improves" : "translates"} · Shift+Enter adds a line`}
            </span>
            {text.length > 0 ? (
              <span className="ml-auto shrink-0 text-2xs tabular-nums text-muted-foreground">
                {text.length} characters
              </span>
            ) : null}
          </footer>
        </section>

        <section className="flex min-h-0 flex-col border-l border-border/60 bg-card">
          <PaneHeader label={isImprove ? "Improved" : "Translation"}>
            {result.phase === "translated" ? (
              <span className="min-w-0 truncate text-xs text-muted-foreground">
                {directionLabel(result.translation)} ·{" "}
                {providerLabel(result.translation.provider)}
              </span>
            ) : null}

            {isImprove ? null : (
              <div className="ml-auto flex shrink-0 items-center gap-0.5">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Swap"
                        onClick={onSwap}
                        disabled={!canSwap}
                      />
                    }
                  >
                    <ArrowLeftRightIcon />
                  </TooltipTrigger>
                  <TooltipContent>Swap</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={copied ? "Copied" : "Copy"}
                        onClick={onCopy}
                        disabled={!canCopy}
                      />
                    }
                  >
                    {copied ? <CheckIcon /> : <CopyIcon />}
                  </TooltipTrigger>
                  <TooltipContent>{copied ? "Copied" : "Copy"}</TooltipContent>
                </Tooltip>
              </div>
            )}
          </PaneHeader>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            {isImprove ? (
              <>
                {improvement.phase === "empty" ? (
                  <EmptyState
                    icon={SparklesIcon}
                    title="Press Enter to improve."
                    detail="The sentence comes back corrected, then written more naturally."
                  />
                ) : null}

                {improveParts ? (
                  <div className="flex flex-col gap-4">
                    {IMPROVE_PARTS.map((part) => (
                      <section key={part}>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <h3 className="text-body font-semibold tracking-ui text-muted-foreground">
                            {partLabel(part)}
                          </h3>
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => onCopyPart(part)}
                            disabled={improveParts[part].length === 0}
                          >
                            {copiedPart === part ? (
                              <CheckIcon />
                            ) : (
                              <CopyIcon />
                            )}
                            {copiedPart === part ? "Copied" : "Copy"}
                          </Button>
                        </div>
                        {improveParts[part].length > 0 ? (
                          <p
                            className="whitespace-pre-wrap text-content tracking-content text-foreground/95"
                            aria-label={partLabel(part)}
                          >
                            {improveParts[part]}
                          </p>
                        ) : (
                          <AnswerSkeleton />
                        )}
                      </section>
                    ))}
                  </div>
                ) : null}

                {improvement.phase === "failed" ? (
                  <NoticeView notice={improvement} />
                ) : null}
              </>
            ) : (
              <>
                {result.phase === "empty" ? (
                  <EmptyState
                    icon={TextCursorInputIcon}
                    title="Press Enter to translate."
                    detail="The result can be selected in part."
                  />
                ) : null}

                {result.phase === "translating" ? (
                  <div>
                    <AnswerSkeleton />
                    <p role="status" className="sr-only">
                      Translating…
                    </p>
                  </div>
                ) : null}

                {result.phase === "translated" ? (
                  <p
                    className="whitespace-pre-wrap text-content tracking-content text-foreground/95"
                    aria-label="Translation"
                  >
                    {result.translation.text}
                  </p>
                ) : null}

                {result.phase === "failed" ? (
                  <NoticeView notice={result} />
                ) : null}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function PaneHeader({
  label,
  children,
}: {
  label: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex h-10 shrink-0 select-none items-center gap-2 px-4">
      <span className="shrink-0 text-xs font-semibold tracking-ui text-foreground/80">
        {label}
      </span>
      {children}
    </header>
  );
}

/** A skeleton in the shape of a paragraph, so the answer does not move the
 * layout when it lands. */
function AnswerSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-2", className)} aria-hidden="true">
      <Skeleton className="h-3.5 w-[94%] bg-foreground/10" />
      <Skeleton className="h-3.5 w-[88%] bg-foreground/10" />
      <Skeleton className="h-3.5 w-[91%] bg-foreground/10" />
      <Skeleton className="h-3.5 w-[52%] bg-foreground/10" />
    </div>
  );
}
