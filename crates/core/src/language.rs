use serde::{Deserialize, Serialize};

/// A language the app can translate to or from, identified by its provider code
/// (`en`, `vi`, …).
#[derive(Clone, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(transparent)]
pub struct Language(String);

impl Language {
    pub fn new(code: impl Into<String>) -> Self {
        Self(code.into())
    }

    pub fn english() -> Self {
        Self::new("en")
    }

    pub fn vietnamese() -> Self {
        Self::new("vi")
    }

    pub fn japanese() -> Self {
        Self::new("ja")
    }

    pub fn korean() -> Self {
        Self::new("ko")
    }

    /// Simplified Chinese, the code Azure accepts; MyMemory accepts it too.
    pub fn chinese_simplified() -> Self {
        Self::new("zh-Hans")
    }

    pub fn thai() -> Self {
        Self::new("th")
    }

    pub fn code(&self) -> &str {
        &self.0
    }
}

impl std::fmt::Display for Language {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formatter.write_str(&self.0)
    }
}

/// One configured Target and the partner implied by it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct LanguagePair {
    pub target: Language,
    pub partner: Language,
}

impl LanguagePair {
    pub fn new(target: Language, partner: Language) -> Self {
        Self { target, partner }
    }

    /// The language text in `detected` or unknown text is translated into:
    /// text already in the Target goes to the partner, everything else to the Target.
    pub fn destination_for(&self, detected: Option<&Language>) -> Language {
        match detected {
            Some(language) if *language == self.target => self.partner.clone(),
            _ => self.target.clone(),
        }
    }
}

impl Default for LanguagePair {
    fn default() -> Self {
        Self::new(Language::english(), Language::vietnamese())
    }
}

/// The two languages one piece of text is translated between. `source` is never
/// `target`: a provider rejects `en|en`, so a degenerate pair falls back to the
/// other language of the v1 pair instead of asking for a language into itself.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Direction {
    pub source: Language,
    pub target: Language,
}

impl LanguagePair {
    /// Resolve the Direction for `text` from the pair and its Detection. Text
    /// already in the Target goes to the partner; anything else goes to the
    /// Target. The source is the local guess when there is one, otherwise the
    /// pair's partner, so every request carries a complete language pair.
    pub fn direction_for(&self, text: &str) -> Direction {
        self.direction_from(guess_language(text).as_ref())
    }

    /// The Direction a translation of `text` would run in, but only when the
    /// local guess can name a source language.
    ///
    /// `None` is the same text `guess_language` admits it cannot read: the
    /// translation itself would still run, from the pair's partner, but there is
    /// no Detection to show. The Translate Window uses this to name the
    /// direction while the text is still being typed.
    pub fn detected_direction_for(&self, text: &str) -> Option<Direction> {
        let detected = guess_language(text)?;
        Some(self.direction_from(Some(&detected)))
    }

    fn direction_from(&self, detected: Option<&Language>) -> Direction {
        let source = detected.cloned().unwrap_or_else(|| self.partner.clone());
        let mut target = self.destination_for(detected);
        if target == source {
            target = fallback_other_language(&source);
        }
        Direction { source, target }
    }
}

/// The guard's escape hatch: a pair that names the same language twice has no
/// other side, so it falls back to the shipped English/Vietnamese pair instead
/// of sending `en|en`, which the provider rejects.
fn fallback_other_language(language: &Language) -> Language {
    if *language == Language::english() {
        Language::vietnamese()
    } else {
        Language::english()
    }
}

/// The app's own Detection: a lightweight reading of which language some text is
/// written in, made before any request so the Direction can be chosen. Read
/// Aloud uses the same guess to pick a speech voice. It is not a provider's
/// detection: the non-Latin languages are told apart by script, Vietnamese by
/// its letters and tone marks, and every other Latin letter reads as English.
/// Text carrying no script it knows has no guess, in which case the caller falls
/// back to the pair's From language.
///
/// Kana wins over Han so Japanese text with kanji is not mistaken for Chinese;
/// Hangul wins over Han for Korean Hanja. Unaccented Vietnamese (`toi di hoc`)
/// carries no mark and is therefore read as English — still the intentional
/// boundary from ADR-0008 for Latin text.
pub fn guess_language(text: &str) -> Option<Language> {
    let mut saw_latin_letter = false;
    let mut saw_kana = false;
    let mut saw_hangul = false;
    let mut saw_thai = false;
    let mut saw_han = false;

    for character in text.chars() {
        if carries_vietnamese_mark(character) {
            return Some(Language::vietnamese());
        }
        if is_japanese_kana(character) {
            saw_kana = true;
        } else if is_korean_hangul(character) {
            saw_hangul = true;
        } else if is_thai_letter(character) {
            saw_thai = true;
        } else if is_han_character(character) {
            saw_han = true;
        } else if is_latin_letter(character) {
            saw_latin_letter = true;
        }
    }

    if saw_kana {
        Some(Language::japanese())
    } else if saw_hangul {
        Some(Language::korean())
    } else if saw_thai {
        Some(Language::thai())
    } else if saw_han {
        Some(Language::chinese_simplified())
    } else {
        saw_latin_letter.then(Language::english)
    }
}

/// Hiragana, katakana and the halfwidth katakana block. Japanese always carries
/// at least one kana when written normally, which is what separates it from
/// Chinese Han characters.
fn is_japanese_kana(character: char) -> bool {
    ('\u{3040}'..='\u{30FF}').contains(&character)
        || ('\u{31F0}'..='\u{31FF}').contains(&character)
        || ('\u{FF66}'..='\u{FF9D}').contains(&character)
}

/// Hangul syllables, Jamo and compatibility Jamo.
fn is_korean_hangul(character: char) -> bool {
    ('\u{1100}'..='\u{11FF}').contains(&character)
        || ('\u{3130}'..='\u{318F}').contains(&character)
        || ('\u{A960}'..='\u{A97F}').contains(&character)
        || ('\u{AC00}'..='\u{D7A3}').contains(&character)
}

/// The Thai script block.
fn is_thai_letter(character: char) -> bool {
    ('\u{0E00}'..='\u{0E7F}').contains(&character)
}

/// CJK Unified Ideographs (basic block and the common extensions) plus
/// compatibility ideographs. Without kana or Hangul beside them these are read
/// as Chinese.
fn is_han_character(character: char) -> bool {
    ('\u{4E00}'..='\u{9FFF}').contains(&character)
        || ('\u{3400}'..='\u{4DBF}').contains(&character)
        || ('\u{20000}'..='\u{2A6DF}').contains(&character)
        || ('\u{2A700}'..='\u{2B73F}').contains(&character)
        || ('\u{2B740}'..='\u{2B81F}').contains(&character)
        || ('\u{2B820}'..='\u{2CEAF}').contains(&character)
        || ('\u{F900}'..='\u{FAFF}').contains(&character)
}

/// The letters and tone marks Vietnamese adds to the Latin alphabet. A tone-marked
/// vowel is Vietnamese evidence even where another language also uses it; the
/// heuristic only ever has to choose between Vietnamese and English.
fn carries_vietnamese_mark(character: char) -> bool {
    const VIETNAMESE_LETTERS: &str = "ăâđêôơưĂÂĐÊÔƠƯ";
    const VIETNAMESE_TONES: &str = "àáảãạầấẩẫậằắẳẵặèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ\
        ÀÁẢÃẠẦẤẨẪẬẰẮẲẴẶÈÉẺẼẸỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌỒỐỔỖỘỜỚỞỠỢÙÚỦŨỤỪỨỬỮỰỲÝỶỸỴ";
    /// The same tones written as combining marks, which some input methods emit.
    const COMBINING_TONES: &str = "\u{0300}\u{0301}\u{0303}\u{0309}\u{0323}";

    VIETNAMESE_LETTERS.contains(character)
        || VIETNAMESE_TONES.contains(character)
        || COMBINING_TONES.contains(character)
}

/// Latin letters, including the accented ones, but not the punctuation that
/// shares their Unicode range.
fn is_latin_letter(character: char) -> bool {
    character.is_ascii_alphabetic()
        || (('\u{00C0}'..='\u{024F}').contains(&character) && character.is_alphabetic())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn english_text_is_english() {
        assert_eq!(guess_language("Hello, world"), Some(Language::english()));
        assert_eq!(guess_language("Good morning"), Some(Language::english()));
    }

    #[test]
    fn vietnamese_letters_and_tones_are_vietnamese() {
        assert_eq!(guess_language("Xin chào"), Some(Language::vietnamese()));
        assert_eq!(guess_language("Tiếng Việt"), Some(Language::vietnamese()));
        assert_eq!(
            guess_language("Đây là câu trả lời."),
            Some(Language::vietnamese())
        );
        assert_eq!(guess_language("Hà Nội"), Some(Language::vietnamese()));
    }

    #[test]
    fn a_combining_tone_mark_is_vietnamese_evidence() {
        assert_eq!(guess_language("cha\u{0300}o"), Some(Language::vietnamese()));
    }

    #[test]
    fn text_without_a_letter_has_no_guess() {
        assert_eq!(guess_language(""), None);
        assert_eq!(guess_language("42 — 3.14 !?"), None);
        assert_eq!(guess_language("   "), None);
    }

    #[test]
    fn the_non_latin_languages_are_told_apart_by_script() {
        assert_eq!(guess_language("こんにちは"), Some(Language::japanese()));
        // Kanji plus kana is Japanese, never Chinese.
        assert_eq!(
            guess_language("日本語のテキスト"),
            Some(Language::japanese())
        );
        assert_eq!(guess_language("안녕하세요"), Some(Language::korean()));
        assert_eq!(guess_language("สวัสดี"), Some(Language::thai()));
        assert_eq!(
            guess_language("你好世界"),
            Some(Language::chinese_simplified())
        );
    }

    #[test]
    fn a_detected_direction_works_between_any_two_offered_languages() {
        // From English into Japanese: Japanese text comes back to English, and
        // English or unreadable text goes into Japanese.
        let pair = LanguagePair::new(Language::japanese(), Language::english());

        assert_eq!(
            pair.detected_direction_for("こんにちは"),
            Some(Direction {
                source: Language::japanese(),
                target: Language::english(),
            })
        );
        assert_eq!(
            pair.detected_direction_for("Hello"),
            Some(Direction {
                source: Language::english(),
                target: Language::japanese(),
            })
        );
        assert_eq!(
            pair.direction_for("42 !?"),
            Direction {
                source: Language::english(),
                target: Language::japanese(),
            }
        );
    }

    #[test]
    fn digits_and_punctuation_do_not_hide_the_latin_letters_beside_them() {
        assert_eq!(guess_language("42 apples"), Some(Language::english()));
    }

    #[test]
    fn a_detected_direction_reads_from_the_saved_pair() {
        let pair = LanguagePair::default();

        assert_eq!(
            pair.detected_direction_for("Xin chào"),
            Some(Direction {
                source: Language::vietnamese(),
                target: Language::english(),
            })
        );
        assert_eq!(
            pair.detected_direction_for("Hello"),
            Some(Direction {
                source: Language::english(),
                target: Language::vietnamese(),
            })
        );
    }

    #[test]
    fn a_detected_direction_follows_the_target_it_is_given() {
        // Target Vietnamese: Vietnamese text goes to English, not into itself.
        let pair = LanguagePair::new(Language::vietnamese(), Language::english());

        assert_eq!(
            pair.detected_direction_for("Xin chào"),
            Some(Direction {
                source: Language::vietnamese(),
                target: Language::english(),
            })
        );
        assert_eq!(
            pair.detected_direction_for("Hello"),
            Some(Direction {
                source: Language::english(),
                target: Language::vietnamese(),
            })
        );
    }

    #[test]
    fn a_detected_direction_is_absent_when_the_guess_is() {
        let pair = LanguagePair::default();

        assert_eq!(pair.detected_direction_for(""), None);
        assert_eq!(pair.detected_direction_for("42 !?"), None);
    }
}
