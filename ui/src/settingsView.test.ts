import { describe, expect, it } from "vitest";

import type { LanguagePair } from "./ipc";
import { languageName } from "./languageLabel";
import { directionSentence, withLanguagePair } from "./settingsView";

const pair = (target: string, partner: string): LanguagePair => ({
  target,
  partner,
});

describe("the Language Pair sentence", () => {
  it("says which way text goes for the saved pair", () => {
    expect(directionSentence(pair("en", "vi"))).toBe(
      "Text in English translates into Vietnamese; everything else translates into English.",
    );
  });

  it("turns around when the pair turns around", () => {
    expect(directionSentence(pair("vi", "en"))).toBe(
      "Text in Vietnamese translates into English; everything else translates into Vietnamese.",
    );
  });

  it("names a language it does not offer by its own code", () => {
    expect(languageName("fr")).toBe("fr");
    expect(directionSentence(pair("en", "fr"))).toBe(
      "Text in English translates into fr; everything else translates into English.",
    );
  });
});

describe("choosing a side of the pair", () => {
  it("changes the To language and keeps From", () => {
    expect(withLanguagePair(pair("en", "vi"), "target", "ja")).toEqual(
      pair("ja", "vi"),
    );
  });

  it("changes the From language and keeps To", () => {
    expect(withLanguagePair(pair("en", "vi"), "partner", "ja")).toEqual(
      pair("en", "ja"),
    );
  });

  it("swaps the pair when the chosen language is already on the other side", () => {
    expect(withLanguagePair(pair("en", "vi"), "target", "vi")).toEqual(
      pair("vi", "en"),
    );
    expect(withLanguagePair(pair("en", "vi"), "partner", "en")).toEqual(
      pair("vi", "en"),
    );
  });

  it("leaves the pair alone when the same value is chosen again", () => {
    const current = pair("en", "vi");

    expect(withLanguagePair(current, "target", "en")).toBe(current);
    expect(withLanguagePair(current, "partner", "vi")).toBe(current);
  });
});
