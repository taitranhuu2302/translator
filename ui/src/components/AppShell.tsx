import type { ReactNode } from "react";
import { HistoryIcon, SettingsIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import type { Mode } from "../ipc";
import { NerisMark } from "./NerisMark";

/** macOS draws the traffic lights in the top-leading corner of an overlaid title
 * bar; the toolbar pads past them so nothing sits underneath. */
const TRAFFIC_LIGHT_INSET = "pl-[78px]";

/**
 * The window frame: a unified toolbar the content extends into, the mode switch
 * centred between the app mark and the trailing panel buttons. The provider is
 * not here: it is only known once an answer arrives, so it is part of the
 * answer's own metadata (see `TranslatePanes`).
 *
 * It holds no state and calls no IPC — every surface inside it is handed its
 * data, which is also how the preview harness draws the real app.
 */
export function AppShell({
  mode,
  onModeChange,
  onOpenHistory,
  onOpenSettings,
  children,
}: {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  children: ReactNode;
}) {
  return (
    <TooltipProvider delay={400}>
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground">
        {/* `data-tauri-drag-region="deep"` makes the whole toolbar draggable,
            including the brand mark and the empty columns; clickable controls
            (tabs, buttons) still block dragging and keep their own clicks. */}
        <header
          data-tauri-drag-region="deep"
          className={cn(
            "grid h-12 shrink-0 select-none grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-border/50 pr-3",
            TRAFFIC_LIGHT_INSET,
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <NerisMark className="size-4 shrink-0 text-primary" />
            <span className="truncate text-body font-semibold tracking-ui">
              Neris
            </span>
          </div>

          <Tabs
            value={mode}
            onValueChange={(value) => onModeChange(value as Mode)}
            className="gap-0"
          >
            <TabsList className="h-8 gap-0.5 rounded-lg bg-muted p-0.5">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <TabsTrigger
                      value="translate"
                      className="h-7 w-24 px-3"
                      aria-keyshortcuts="Meta+1"
                    />
                  }
                >
                  Translate
                </TooltipTrigger>
                <TooltipContent>
                  Translate <Kbd>⌘1</Kbd>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <TabsTrigger
                      value="improve"
                      className="h-7 w-24 px-3"
                      aria-keyshortcuts="Meta+2"
                    />
                  }
                >
                  Improve
                </TooltipTrigger>
                <TooltipContent>
                  Improve <Kbd>⌘2</Kbd>
                </TooltipContent>
              </Tooltip>
            </TabsList>
          </Tabs>

          <div className="flex items-center justify-end gap-1">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="History"
                    onClick={onOpenHistory}
                  />
                }
              >
                <HistoryIcon />
              </TooltipTrigger>
              <TooltipContent>History</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Settings"
                    onClick={onOpenSettings}
                  />
                }
              >
                <SettingsIcon />
              </TooltipTrigger>
              <TooltipContent>Settings</TooltipContent>
            </Tooltip>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </TooltipProvider>
  );
}
