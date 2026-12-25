/**
 * The Language Pair section's pure rules: the two offered languages the pair
 * runs between (From = partner, To = target), and the sentence that says which
 * way text goes. The component only draws them.
 */
import type { Language, LanguagePair } from "./ipc";
import { languageName } from "./languageLabel";

/** Which side of the pair a change names. `partner` is the From language; the
 * text in `target` (To) reverses back into `partner`. */
export type LanguagePairSide = "partner" | "target";

/** The sentence under the pair. Text in the To language goes back to From;
 * everything else — including an unreadable script — goes into To. */
export function directionSentence(pair: LanguagePair): string {
  return `Text in ${languageName(pair.target)} translates into ${languageName(pair.partner)}; everything else translates into ${languageName(pair.target)}.`;
}

/**
 * Choose one side of the pair. Choosing a language that is already on the other
 * side swaps the two, so the pair never names the same language twice; choosing
 * the value already saved returns the pair untouched.
 */
export function withLanguagePair(
  pair: LanguagePair,
  side: LanguagePairSide,
  language: Language,
): LanguagePair {
  const current = side === "partner" ? pair.partner : pair.target;
  if (current === language) return pair;

  const other = side === "partner" ? pair.target : pair.partner;
  if (language === other) {
    return { partner: pair.target, target: pair.partner };
  }
  return side === "partner"
    ? { ...pair, partner: language }
    : { ...pair, target: language };
}
