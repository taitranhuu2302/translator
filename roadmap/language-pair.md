# 11 — More languages in the pair

## Outcome

- The Language Pair can be any two of English, Vietnamese, Japanese, Korean, Chinese (Simplified) and Thai.

## Scope

- `Language::japanese`, `korean`, `chinese_simplified` and `thai`, and a `guess_language` that reads kana, Hangul, Thai and Han — kana wins over Han, Hangul wins over Han (ADR-0008's later addition).
- Settings names the sides From and To; choosing a language already on the other side swaps the pair instead of allowing the same language twice.
- The direction rule is unchanged: To text translates into From, everything else into To.

## Not included

- Extra Latin-script languages (French, Spanish, …), until detection can tell them apart from English and Vietnamese.
- A provider picker per language, or on-device models.

## Acceptance criteria

- Settings → Language Pair offers six languages on both sides and swapping never leaves the same language on both sides.
- Japanese, Korean, Thai and Han text are identified by script before any provider is asked; unreadable text falls back to From → To.
- The Translate Window, popup and history show the Direction for every offered language.
- `./scripts/test.sh` stays green.
