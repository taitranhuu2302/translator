import { createCn } from "cn/config";

/**
 * The project's class merger, with the custom type ramp registered as font
 * sizes. Without this, the merge engine classifies an unknown `text-body` as a
 * text colour and drops a neighbouring `text-action-foreground` (or the other
 * way round) — the primary button lost its white text that way.
 */
const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["2xs", "body", "content", "title", "display"] },
      ],
    },
  },
});

/** Tailwind class merger with the DESIGN.md text tokens understood. */
export { cn };
