import { describe, expect, it } from "vitest";

import { cn } from "./utils";

describe("the class merger", () => {
  it("keeps the custom text colour next to a custom text size", () => {
    const merged = cn(
      "text-sm text-action-foreground hover:bg-action/90",
      "text-body font-semibold",
    );

    expect(merged).toContain("text-action-foreground");
    expect(merged).toContain("text-body");
    expect(merged).not.toContain("text-sm");
  });

  it("keeps text-body when a colour class follows it", () => {
    const merged = cn("text-body", "text-muted-foreground");

    expect(merged).toContain("text-body");
    expect(merged).toContain("text-muted-foreground");
  });

  it("still lets a later text colour replace an earlier one", () => {
    const merged = cn("text-action-foreground", "text-foreground");

    expect(merged).toBe("text-foreground");
  });
});
