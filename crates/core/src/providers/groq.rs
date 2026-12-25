//! Groq's OpenAI-compatible chat completions, the Improve rung. It is the only
//! provider that improves text: Azure and MyMemory translate, and returning
//! `NotConfigured` from them lets the ladder fall through to this one.
//!
//! Structured Outputs (`json_schema`, `strict`) cannot stream, so the request
//! asks for `json_object` and the answer is accumulated. The shape is then
//! enforced at the end by a strict `serde_json` parse: anything that is not
//! exactly the two fields is a typed `MalformedResponse`, never prose the view
//! has to split. Streaming is only presentation — the returned `Improvement` is
//! the authority.
//!
//! The key is read from the credential store when a request is about to be made,
//! never at construction, so saving a key takes effect without a restart. No key
//! is `MissingKey { Groq }`, which names the provider and the fix and still lets
//! the ladder fall through.

use std::sync::Arc;

use serde::Deserialize;

use crate::error::{AuthFailure, ProviderError};
use crate::language::Language;
use crate::model::{ImproveDelta, Improvement, ProviderId, ProviderTranslation};
use crate::ports::{
    CredentialStore, HttpClient, HttpMethod, HttpRequest, ImproveRequest, TranslateRequest,
    TranslationProvider,
};
use crate::providers::failure::{
    self, AuthStatus, BodyDetail, FailurePolicy, Meaning, ServerErrors, ServerFamily, Unrecognised,
};
use crate::providers::improve_stream::ImprovementStream;

pub const ENDPOINT: &str = "https://api.groq.com/openai/v1/chat/completions";

/// Groq's failure policy: 401 and 403 are both a bad key, 422 and 498 are a
/// temporary refusal to serve this request, and every other unrecognised status
/// is a typed malformed response carrying Groq's own `error.message`.
const FAILURES: FailurePolicy = FailurePolicy {
    provider: ProviderId::Groq,
    auth_statuses: &[
        AuthStatus {
            status: 401,
            codes: &[],
            fallback: Meaning::Authentication(AuthFailure::InvalidKey),
        },
        AuthStatus {
            status: 403,
            codes: &[],
            fallback: Meaning::Authentication(AuthFailure::InvalidKey),
        },
    ],
    unavailable_statuses: &[
        (
            422,
            "Groq could not serve this request right now (HTTP {status})",
        ),
        (
            498,
            "Groq could not serve this request right now (HTTP {status})",
        ),
    ],
    rate_limit_reason: "Groq is rate-limiting requests; try again shortly",
    server_errors: ServerErrors {
        family: ServerFamily::Network,
        from: 500,
        to: 599,
    },
    unrecognised: Unrecognised::Malformed(BodyDetail::ErrorMessage),
    quota_markers: &[],
};
const MODEL: &str = "openai/gpt-oss-120b";
const CONTENT_TYPE: &str = "application/json";
const ACCEPT: &str = "text/event-stream";

/// The instructions go in the user message, not a system prompt: Groq's own
/// guidance for gpt-oss is to avoid system prompts, and JSON mode requires the
/// word "JSON" to appear in the conversation.
///
/// The rules are the Improve surface's contract: `corrected` is conservative
/// (grammar only), `better` rewrites for fluency without changing meaning or
/// tone, both may be the same sentence when the input is already good, and the
/// answer is bare JSON because the stream is parsed strictly. An empty input
/// never reaches the model — the provider answers empty before any request and
/// the engine's blank rule refuses it first.
const PROMPT: &str = "You are an English writing assistant. Improve the English text provided by the user.\n\
\n\
Return valid JSON only, with exactly two non-empty string fields:\n\
{\"corrected\": \"...\", \"better\": \"...\"}\n\
\n\
Rules:\n\
- \"corrected\": Fix only grammar, spelling, capitalization, and punctuation errors. Preserve the original meaning, wording, sentence structure, tone, and register as much as possible.\n\
- \"better\": Rewrite the text to sound more natural, fluent, and concise in English while preserving its exact meaning, intent, tone, and register.\n\
- Do not add, remove, or assume information that is not explicitly present in the original text.\n\
- Do not unnecessarily change already-correct expressions.\n\
- If the original text is already correct and natural, return it unchanged in both fields.\n\
- Both fields must be non-empty.\n\
- Escape special characters properly to ensure valid JSON.\n\
- Do not include Markdown code fences, explanations, or any text outside the JSON object.";

pub struct GroqProvider {
    http: Arc<dyn HttpClient>,
    credentials: Arc<dyn CredentialStore>,
}

impl GroqProvider {
    pub fn new(http: Arc<dyn HttpClient>, credentials: Arc<dyn CredentialStore>) -> Self {
        Self { http, credentials }
    }

    fn key(&self) -> Result<String, ProviderError> {
        match self.credentials.get(ProviderId::Groq) {
            Ok(Some(key)) if !key.trim().is_empty() => Ok(key),
            // Not configured is not "nothing to say": it names the provider and
            // where to fix it, because Improve has no keyless fallback.
            Ok(_) => Err(ProviderError::MissingKey {
                provider: ProviderId::Groq,
            }),
            Err(error) => Err(failure::unreadable_key(&FAILURES, &error)),
        }
    }

    /// Translation's key lookup deliberately answers `None` rather than
    /// `MissingKey`: the ladder has keyless rungs, so an unconfigured Groq must
    /// fall through quietly instead of ending the ladder with "Groq needs an
    /// API key". A key store that cannot be read is still a typed failure.
    fn translation_key(&self) -> Result<Option<String>, ProviderError> {
        match self.credentials.get(ProviderId::Groq) {
            Ok(Some(key)) if !key.trim().is_empty() => Ok(Some(key)),
            Ok(_) => Ok(None),
            Err(error) => Err(failure::unreadable_key(&FAILURES, &error)),
        }
    }

    fn body(&self, text: &str) -> Result<String, ProviderError> {
        let content = format!("{PROMPT}\n\nText:\n{text}");
        serde_json::to_string(&serde_json::json!({
            "model": MODEL,
            "messages": [{ "role": "user", "content": content }],
            "temperature": 0.6,
            "top_p": 0.95,
            "max_completion_tokens": 2048,
            "reasoning_effort": "low",
            // `parsed` keeps the thinking out of `content`; `raw` is rejected
            // with JSON mode, and would put reasoning into the answer.
            "reasoning_format": "parsed",
            "response_format": { "type": "json_object" },
            "stream": true,
        }))
        .map_err(|error| {
            FAILURES.malformed(format!("the request body could not be built: {error}"))
        })
    }

    fn headers(&self, key: &str) -> Vec<(String, String)> {
        vec![
            ("Content-Type".to_owned(), CONTENT_TYPE.to_owned()),
            ("Accept".to_owned(), ACCEPT.to_owned()),
            ("Authorization".to_owned(), format!("Bearer {key}")),
        ]
    }

    /// Translation is one ordinary (non-streaming) chat completion. The body
    /// carries only what the model needs: the text, and the language to put it
    /// in. The source is named only when the engine resolved one.
    fn translation_body(&self, request: &TranslateRequest) -> Result<String, ProviderError> {
        if request.target.code().trim().is_empty() {
            // The engine always resolves a Target before asking. Without one
            // there is nothing to translate into, so let the ladder move on.
            return Err(ProviderError::NotConfigured);
        }
        let source = match &request.source {
            Some(language) => format!(" from {}", language_label(language)),
            None => String::new(),
        };
        let content = format!(
            "Translate the text below{source} into {}. \
             Return only the translation, with no commentary.\n\nText:\n{}",
            language_label(&request.target),
            request.text
        );
        serde_json::to_string(&serde_json::json!({
            "model": MODEL,
            "messages": [{ "role": "user", "content": content }],
            "temperature": 0,
            "stream": false,
        }))
        .map_err(|error| {
            FAILURES.malformed(format!("the request body could not be built: {error}"))
        })
    }
}

/// The language as the prompt should name it. v1 only offers English and
/// Vietnamese; anything else is named by its own code rather than guessed.
fn language_label(language: &Language) -> String {
    match language.code() {
        "en" => "English".to_owned(),
        "vi" => "Vietnamese".to_owned(),
        other => other.to_owned(),
    }
}

impl TranslationProvider for GroqProvider {
    /// Translate through Groq, the ladder's last rung for text the others could
    /// not handle. Without a key it answers `NotConfigured` (never
    /// `MissingKey`) so the ladder reports the real reason and still falls
    /// through. The prompt names no detected source: the engine resolved the
    /// direction, and the answer is exactly the model's translation.
    fn translate(&self, request: &TranslateRequest) -> Result<ProviderTranslation, ProviderError> {
        if request.text.trim().is_empty() {
            return Ok(ProviderTranslation {
                text: String::new(),
                provider: ProviderId::Groq,
                detected_source: None,
            });
        }

        // Before the network, so a keyless translation costs nothing.
        let Some(key) = self.translation_key()? else {
            return Err(ProviderError::NotConfigured);
        };
        let body = self.translation_body(request)?;
        let http_request = HttpRequest {
            method: HttpMethod::Post,
            url: ENDPOINT.to_owned(),
            headers: self.headers(&key),
            body: Some(body),
        };

        let response = self
            .http
            .execute(&http_request)
            .map_err(|error| failure::transport(&FAILURES, error))?;
        if !(200..=299).contains(&response.status) {
            return Err(failure::status(&FAILURES, response.status, &response.body)
                .expect("Groq's failure policy settles every non-success status"));
        }
        let answer: ChatAnswer = serde_json::from_str(&response.body).map_err(|error| {
            FAILURES.malformed(format!("the answer was not the expected shape: {error}"))
        })?;
        let text = answer
            .choices
            .into_iter()
            .next()
            .and_then(|choice| choice.message.content)
            .map(|content| content.trim().to_owned())
            .filter(|content| !content.is_empty())
            .ok_or_else(|| FAILURES.malformed("the answer carried no translation text"))?;
        Ok(ProviderTranslation {
            text,
            provider: ProviderId::Groq,
            detected_source: None,
        })
    }

    fn improve(&self, request: &ImproveRequest) -> Result<Improvement, ProviderError> {
        // One code path: the non-streaming answer is the streaming answer with
        // nobody listening.
        self.improve_streaming(request, &mut |_| {})
    }

    fn improve_streaming(
        &self,
        request: &ImproveRequest,
        sink: &mut dyn FnMut(&ImproveDelta),
    ) -> Result<Improvement, ProviderError> {
        if request.text.trim().is_empty() {
            return Ok(Improvement {
                corrected: String::new(),
                better: String::new(),
            });
        }

        // Before the network, so a keyless Improve costs nothing.
        let key = self.key()?;
        let body = self.body(&request.text)?;
        let http_request = HttpRequest {
            method: HttpMethod::Post,
            url: ENDPOINT.to_owned(),
            headers: self.headers(&key),
            body: Some(body),
        };

        let mut lines = SseLines::default();
        let mut document = String::new();
        let mut extractor = ImprovementStream::new();
        let mut raw = String::new();
        let mut finished: Option<String> = None;
        let mut saw_done = false;
        let mut failure: Option<String> = None;

        let status = self
            .http
            .stream(&http_request, &mut |chunk| {
                raw.push_str(&String::from_utf8_lossy(chunk));
                for line in lines.push(chunk) {
                    match read_line(&line, &mut document, &mut extractor, &mut *sink) {
                        ReadLine::Continue => {}
                        ReadLine::Done => {
                            saw_done = true;
                            return false;
                        }
                        ReadLine::Finished(reason) => {
                            finished = Some(reason);
                            return false;
                        }
                        ReadLine::Failed(message) => {
                            failure = Some(message);
                            return false;
                        }
                    }
                }
                true
            })
            .map_err(|error| failure::transport(&FAILURES, error))?;

        // A final line may arrive without its trailing newline.
        if !saw_done && finished.is_none() && failure.is_none() {
            if let Some(line) = lines.finish() {
                match read_line(&line, &mut document, &mut extractor, &mut *sink) {
                    ReadLine::Continue => {}
                    ReadLine::Done => saw_done = true,
                    ReadLine::Finished(reason) => finished = Some(reason),
                    ReadLine::Failed(message) => failure = Some(message),
                }
            }
        }

        if !(200..=299).contains(&status) {
            return Err(failure::status(&FAILURES, status, &raw)
                .expect("Groq's failure policy settles every non-success status"));
        }
        if let Some(message) = failure {
            return Err(FAILURES.malformed(message));
        }
        if !saw_done && finished.is_none() {
            return Err(FAILURES.malformed("the stream ended before the model finished the answer"));
        }
        match finished.as_deref() {
            Some("stop") | None => {}
            Some("length") => {
                return Err(FAILURES.malformed(
                    "the answer was cut off at the token limit before both fields were finished",
                ))
            }
            Some(other) => {
                return Err(
                    FAILURES.malformed(format!("the model stopped without an answer ({other})"))
                )
            }
        }

        // The accumulated document is the authority. The deltas were only there
        // to show progress; a stream that never produced valid JSON with two
        // non-empty fields is a failure, not a partial answer.
        let improvement: Improvement = serde_json::from_str(&document).map_err(|error| {
            FAILURES.malformed(format!("the answer was not the expected JSON: {error}"))
        })?;
        if improvement.corrected.trim().is_empty() {
            return Err(FAILURES.malformed("the answer carried an empty corrected field"));
        }
        if improvement.better.trim().is_empty() {
            return Err(FAILURES.malformed("the answer carried an empty better field"));
        }
        Ok(improvement)
    }
}

/// One decoded `data:` line from the stream.
enum ReadLine {
    Continue,
    /// `[DONE]`: the stream said it is over.
    Done,
    /// The final chunk carried a `finish_reason`.
    Finished(String),
    /// The line was not what the protocol promised.
    Failed(String),
}

fn read_line(
    line: &str,
    document: &mut String,
    extractor: &mut ImprovementStream,
    sink: &mut dyn FnMut(&ImproveDelta),
) -> ReadLine {
    let line = line.trim_end_matches('\r');
    if line.is_empty() || line.starts_with(':') {
        // Blank separators and comments such as `: ping` carry no answer.
        return ReadLine::Continue;
    }
    let payload = match line.strip_prefix("data:") {
        Some(payload) => payload.strip_prefix(' ').unwrap_or(payload),
        // `event:`, `id:` and other fields are not part of the answer.
        None => return ReadLine::Continue,
    };
    if payload.trim() == "[DONE]" {
        return ReadLine::Done;
    }
    let event: StreamEvent = match serde_json::from_str(payload) {
        Ok(event) => event,
        Err(error) => {
            return ReadLine::Failed(format!("an event in the stream was not JSON: {error}"))
        }
    };
    // `choices` is empty on the optional usage chunk.
    let Some(choice) = event.choices.into_iter().next() else {
        return ReadLine::Continue;
    };
    if let Some(content) = choice.delta.content {
        if !content.is_empty() {
            document.push_str(&content);
            extractor.feed(content.as_bytes(), sink);
        }
    }
    match choice.finish_reason {
        Some(reason) => ReadLine::Finished(reason),
        None => ReadLine::Continue,
    }
}

#[derive(Deserialize)]
struct StreamEvent {
    #[serde(default)]
    choices: Vec<StreamChoice>,
}

/// A non-streaming chat completion. The fields are required: an envelope
/// without `choices`, or a message without content, is a malformed answer rather
/// than an empty translation.
#[derive(Deserialize)]
struct ChatAnswer {
    choices: Vec<ChatChoice>,
}

#[derive(Deserialize)]
struct ChatChoice {
    message: ChatMessage,
}

#[derive(Deserialize)]
struct ChatMessage {
    content: Option<String>,
}

#[derive(Deserialize)]
struct StreamChoice {
    #[serde(default)]
    delta: StreamDelta,
    #[serde(default)]
    finish_reason: Option<String>,
}

#[derive(Default, Deserialize)]
struct StreamDelta {
    /// The token slice. `reasoning` is deliberately not read: with
    /// `reasoning_format: "parsed"` it is separate, and it is not the answer.
    #[serde(default)]
    content: Option<String>,
}

/// Splits a byte stream into complete lines. A line is only decoded once its
/// `\n` has arrived, so a UTF-8 character split across two reads is never
/// decoded half-way; a `\n` byte cannot occur inside a multi-byte character.
#[derive(Default)]
struct SseLines {
    pending: Vec<u8>,
}

impl SseLines {
    fn push(&mut self, bytes: &[u8]) -> Vec<String> {
        self.pending.extend_from_slice(bytes);
        let mut lines = Vec::new();
        while let Some(index) = self.pending.iter().position(|&byte| byte == b'\n') {
            let line: Vec<u8> = self.pending.drain(..=index).collect();
            lines.push(decode_line(&line[..line.len() - 1]));
        }
        lines
    }

    /// A final line with no trailing newline, if one is left.
    fn finish(&mut self) -> Option<String> {
        if self.pending.is_empty() {
            return None;
        }
        let line: Vec<u8> = self.pending.drain(..).collect();
        Some(decode_line(&line))
    }
}

fn decode_line(bytes: &[u8]) -> String {
    let bytes = match bytes.last() {
        Some(b'\r') => &bytes[..bytes.len() - 1],
        _ => bytes,
    };
    String::from_utf8_lossy(bytes).into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::error::HttpError;
    use crate::language::Language;
    use crate::model::ImprovePart;
    use crate::testing::{FakeCredentials, FakeHttpClient};

    fn provider_with(http: &FakeHttpClient, credentials: &FakeCredentials) -> GroqProvider {
        GroqProvider::new(Arc::new(http.clone()), Arc::new(credentials.clone()))
    }

    fn keyed(http: &FakeHttpClient) -> GroqProvider {
        provider_with(
            http,
            &FakeCredentials::with_secret(ProviderId::Groq, "groq-key"),
        )
    }

    fn request(text: &str) -> ImproveRequest {
        ImproveRequest {
            text: text.to_owned(),
        }
    }

    fn translation_request(
        text: &str,
        source: Option<Language>,
        target: Language,
    ) -> TranslateRequest {
        TranslateRequest {
            text: text.to_owned(),
            source,
            target,
        }
    }

    fn chat_answer(content: &str) -> String {
        serde_json::json!({
            "choices": [{ "message": { "content": content } }]
        })
        .to_string()
    }

    #[test]
    fn a_translation_without_a_key_falls_through_as_not_configured() {
        // Translation has a keyless rung, so an unconfigured Groq must not
        // present itself as a missing key: that would end the ladder with a
        // misleading "Groq needs an API key" instead of falling through.
        let http = FakeHttpClient::responding_with(200, chat_answer("Xin chào"));
        let error = provider_with(&http, &FakeCredentials::default())
            .translate(&translation_request(
                "Hello",
                Some(Language::english()),
                Language::vietnamese(),
            ))
            .expect_err("there is no key");

        assert_eq!(error, ProviderError::NotConfigured);
        assert!(
            http.requests().is_empty(),
            "a keyless translation costs no request"
        );
    }

    #[test]
    fn translating_blank_text_answers_empty_without_a_request() {
        let http = FakeHttpClient::responding_with(200, chat_answer("unused"));
        let answer = keyed(&http)
            .translate(&translation_request(
                "   \n",
                Some(Language::english()),
                Language::vietnamese(),
            ))
            .expect("blank text has nothing to translate");

        assert_eq!(
            answer,
            ProviderTranslation {
                text: String::new(),
                provider: ProviderId::Groq,
                detected_source: None,
            }
        );
        assert!(http.requests().is_empty());
    }

    #[test]
    fn a_translation_asks_groq_for_the_target_text_and_nothing_else() {
        let http = FakeHttpClient::responding_with(200, chat_answer("  Chào buổi sáng  "));
        let answer = keyed(&http)
            .translate(&translation_request(
                "Good morning",
                Some(Language::english()),
                Language::vietnamese(),
            ))
            .expect("Groq translates");

        assert_eq!(
            answer,
            ProviderTranslation {
                text: "Chào buổi sáng".to_owned(),
                provider: ProviderId::Groq,
                detected_source: None,
            }
        );

        let requests = http.requests();
        assert_eq!(requests.len(), 1);
        assert_eq!(requests[0].method, HttpMethod::Post);
        assert_eq!(requests[0].url, ENDPOINT);
        assert!(requests[0]
            .headers
            .contains(&("Authorization".to_owned(), "Bearer groq-key".to_owned())));

        let body: serde_json::Value =
            serde_json::from_str(requests[0].body.as_deref().expect("a body"))
                .expect("the body is JSON");
        assert_eq!(body["model"], MODEL);
        assert_eq!(body["stream"], false);
        assert_eq!(body["temperature"], 0);
        let prompt = body["messages"][0]["content"]
            .as_str()
            .expect("a user message");
        assert!(prompt.contains("Vietnamese"), "{prompt}");
        assert!(prompt.contains("from English"), "{prompt}");
        assert!(prompt.contains("Return only the translation"), "{prompt}");
        assert!(prompt.contains("Good morning"), "{prompt}");
    }

    #[test]
    fn the_translation_prompt_names_a_source_language_only_when_one_was_given() {
        let http = FakeHttpClient::responding_with(200, chat_answer("Xin chào"));
        keyed(&http)
            .translate(&translation_request("Hello", None, Language::vietnamese()))
            .expect("Groq translates without a source");

        let body: serde_json::Value =
            serde_json::from_str(http.requests()[0].body.as_deref().expect("a body"))
                .expect("the body is JSON");
        let prompt = body["messages"][0]["content"]
            .as_str()
            .expect("a user message");
        assert!(prompt.contains("into Vietnamese"), "{prompt}");
        assert!(!prompt.contains("from "), "{prompt}");
    }

    #[test]
    fn an_empty_translation_is_a_typed_error() {
        let http = FakeHttpClient::responding_with(200, chat_answer("   "));
        let error = keyed(&http)
            .translate(&translation_request(
                "Hello",
                Some(Language::english()),
                Language::vietnamese(),
            ))
            .expect_err("an empty answer is no translation");

        assert!(matches!(
            error,
            ProviderError::MalformedResponse {
                provider: ProviderId::Groq,
                ..
            }
        ));
    }

    #[test]
    fn a_translation_answer_with_no_choices_is_a_typed_error() {
        let http = FakeHttpClient::responding_with(200, r#"{"choices":[]}"#);
        let error = keyed(&http)
            .translate(&translation_request(
                "Hello",
                Some(Language::english()),
                Language::vietnamese(),
            ))
            .expect_err("no choice is no translation");

        assert!(matches!(error, ProviderError::MalformedResponse { .. }));
    }

    #[test]
    fn a_translation_401_is_the_same_bad_key_as_improve() {
        let http =
            FakeHttpClient::responding_with(401, r#"{"error":{"message":"Invalid API Key"}}"#);
        let error = keyed(&http)
            .translate(&translation_request(
                "Hello",
                Some(Language::english()),
                Language::vietnamese(),
            ))
            .expect_err("a rejected key fails");

        assert_eq!(
            error,
            ProviderError::AuthenticationFailed {
                provider: ProviderId::Groq,
                cause: AuthFailure::InvalidKey,
            }
        );
    }

    #[test]
    fn a_translation_429_is_unavailable_and_not_a_session_ban() {
        let http =
            FakeHttpClient::responding_with(429, r#"{"error":{"message":"Rate limit reached"}}"#);
        let error = keyed(&http)
            .translate(&translation_request(
                "Hello",
                Some(Language::english()),
                Language::vietnamese(),
            ))
            .expect_err("a rate limit fails this request");

        assert!(
            matches!(error, ProviderError::Unavailable { .. }),
            "a 429 must not end the rung's session: {error:?}"
        );
    }

    #[test]
    fn a_translation_500_is_a_network_failure_naming_groq() {
        let http = FakeHttpClient::responding_with(500, "oops");
        let error = keyed(&http)
            .translate(&translation_request(
                "Hello",
                Some(Language::english()),
                Language::vietnamese(),
            ))
            .expect_err("a server error fails");

        assert_eq!(
            error,
            ProviderError::Network {
                provider: ProviderId::Groq,
                message: "Groq answered HTTP 500".to_owned(),
            }
        );
    }

    fn content_event(content: &str) -> String {
        format!(
            "data: {}\n\n",
            serde_json::json!({
                "choices": [{
                    "index": 0,
                    "delta": { "content": content },
                    "finish_reason": null
                }]
            })
        )
    }

    fn finish_event(reason: &str) -> String {
        format!(
            "data: {}\n\n",
            serde_json::json!({
                "choices": [{ "index": 0, "delta": {}, "finish_reason": reason }]
            })
        )
    }

    const DONE: &str = "data: [DONE]\n\n";

    /// A complete answer split across three token-sized content events, then a
    /// stop chunk and the terminator.
    fn successful_stream() -> String {
        format!(
            "{}{}{}{}{}",
            content_event("{\"corrected\":\"He goes "),
            content_event("home.\",\"better\":\"He's "),
            content_event("heading home.\"}"),
            finish_event("stop"),
            DONE,
        )
    }

    fn improvement() -> Improvement {
        Improvement {
            corrected: "He goes home.".to_owned(),
            better: "He's heading home.".to_owned(),
        }
    }

    #[test]
    fn no_key_is_a_named_missing_key_and_never_touches_the_network() {
        let http = FakeHttpClient::streaming(200, successful_stream());
        let error = provider_with(&http, &FakeCredentials::default())
            .improve_streaming(&request("He go home."), &mut |_| {})
            .expect_err("there is no key");

        assert_eq!(
            error,
            ProviderError::MissingKey {
                provider: ProviderId::Groq
            }
        );
        assert!(
            http.requests().is_empty(),
            "a keyless Improve must cost no request"
        );
    }

    #[test]
    fn a_blank_key_counts_as_missing() {
        let http = FakeHttpClient::streaming(200, successful_stream());
        let credentials = FakeCredentials::with_secret(ProviderId::Groq, "   ");
        let error = provider_with(&http, &credentials)
            .improve(&request("He go home."))
            .expect_err("a blank key is no key");

        assert_eq!(
            error,
            ProviderError::MissingKey {
                provider: ProviderId::Groq
            }
        );
        assert!(http.requests().is_empty());
    }

    #[test]
    fn a_streaming_answer_returns_both_parts_and_reports_them_as_they_arrive() {
        let http = FakeHttpClient::streaming(200, successful_stream());
        let mut corrected = String::new();
        let mut better = String::new();
        let answer = keyed(&http)
            .improve_streaming(&request("He go home."), &mut |delta| match delta.part {
                ImprovePart::Corrected => corrected.push_str(&delta.text),
                ImprovePart::Better => better.push_str(&delta.text),
            })
            .expect("a clean stream improves");

        assert_eq!(answer, improvement());
        assert_eq!(corrected, "He goes home.");
        assert_eq!(better, "He's heading home.");
    }

    #[test]
    fn every_byte_boundary_of_the_stream_gives_the_same_answer() {
        let stream = successful_stream();
        let bytes = stream.as_bytes();
        for split in 0..=bytes.len() {
            let http = FakeHttpClient::streaming_in_chunks(vec![
                bytes[..split].to_vec(),
                bytes[split..].to_vec(),
            ]);
            let mut corrected = String::new();
            let mut better = String::new();
            let answer = keyed(&http)
                .improve_streaming(&request("He go home."), &mut |delta| match delta.part {
                    ImprovePart::Corrected => corrected.push_str(&delta.text),
                    ImprovePart::Better => better.push_str(&delta.text),
                })
                .unwrap_or_else(|error| panic!("split at byte {split} failed: {error}"));

            assert_eq!(answer, improvement(), "split at byte {split}");
            assert_eq!(corrected, "He goes home.", "split at byte {split}");
            assert_eq!(better, "He's heading home.", "split at byte {split}");
        }
    }

    #[test]
    fn one_byte_at_a_time_decodes_the_same_answer() {
        let bytes = successful_stream().into_bytes();
        let http =
            FakeHttpClient::streaming_in_chunks(bytes.chunks(1).map(<[u8]>::to_vec).collect());
        let answer = keyed(&http)
            .improve(&request("He go home."))
            .expect("the stream decodes one byte at a time");

        assert_eq!(answer, improvement());
    }

    #[test]
    fn the_stream_stops_at_the_terminator_and_ignores_whatever_follows() {
        // Bytes after `[DONE]` are not part of the answer; if the provider kept
        // reading, this garbage would fail the event parse.
        let body = format!("{}not an SSE event at all", successful_stream());
        let http = FakeHttpClient::streaming(200, body);
        let answer = keyed(&http)
            .improve(&request("He go home."))
            .expect("nothing after [DONE] is read");

        assert_eq!(answer, improvement());
    }

    #[test]
    fn comments_and_blank_lines_are_ignored() {
        let body = format!(
            ": ping\n\n{}: keep-alive\n\n{}",
            content_event("{\"corrected\":\"Fine.\",\"better\":\"Good.\"}"),
            finish_event("stop")
        );
        let http = FakeHttpClient::streaming(200, body);
        let answer = keyed(&http)
            .improve(&request("Fine."))
            .expect("comments carry no answer");

        assert_eq!(
            answer,
            Improvement {
                corrected: "Fine.".to_owned(),
                better: "Good.".to_owned(),
            }
        );
    }

    #[test]
    fn a_done_terminator_without_a_finish_reason_still_ends_the_answer() {
        let body = format!(
            "{}{DONE}",
            content_event("{\"corrected\":\"Fine.\",\"better\":\"Good.\"}")
        );
        let http = FakeHttpClient::streaming(200, body);
        let answer = keyed(&http)
            .improve(&request("Fine."))
            .expect("done ends it");

        assert_eq!(answer.corrected, "Fine.");
        assert_eq!(answer.better, "Good.");
    }

    #[test]
    fn a_done_terminator_without_a_trailing_newline_still_ends_the_answer() {
        let body = format!(
            "{}{}",
            content_event("{\"corrected\":\"Fine.\",\"better\":\"Good.\"}"),
            "data: [DONE]"
        );
        let http = FakeHttpClient::streaming(200, body);
        let answer = keyed(&http)
            .improve(&request("Fine."))
            .expect("the final line is read");

        assert_eq!(answer.corrected, "Fine.");
    }

    #[test]
    fn the_request_is_a_streaming_json_object_request_with_the_bearer_key() {
        let http = FakeHttpClient::streaming(200, successful_stream());
        keyed(&http)
            .improve(&request("He go home."))
            .expect("the fake answers");

        let requests = http.requests();
        assert_eq!(requests.len(), 1);
        assert_eq!(requests[0].method, HttpMethod::Post);
        assert_eq!(requests[0].url, ENDPOINT);
        assert!(requests[0]
            .headers
            .contains(&("Authorization".to_owned(), "Bearer groq-key".to_owned())));
        assert!(requests[0]
            .headers
            .contains(&("Content-Type".to_owned(), CONTENT_TYPE.to_owned())));
        assert!(requests[0]
            .headers
            .contains(&("Accept".to_owned(), ACCEPT.to_owned())));

        let body: serde_json::Value =
            serde_json::from_str(requests[0].body.as_deref().expect("a body"))
                .expect("the body is JSON");
        assert_eq!(body["model"], MODEL);
        assert_eq!(body["stream"], true);
        assert_eq!(body["response_format"]["type"], "json_object");
        assert_eq!(body["reasoning_format"], "parsed");
        assert_eq!(body["reasoning_effort"], "low");
        assert_eq!(body["max_completion_tokens"], 2048);

        let prompt = body["messages"][0]["content"]
            .as_str()
            .expect("a user message");
        assert!(prompt.contains("JSON"), "{prompt}");
        assert!(prompt.contains("corrected"), "{prompt}");
        assert!(prompt.contains("better"), "{prompt}");
        assert!(prompt.contains("He go home."), "{prompt}");
        // The rules that keep the two fields honest: meaning and tone are
        // preserved, nothing is invented, and an already-good sentence comes
        // back unchanged rather than rewritten for its own sake.
        assert!(
            prompt.contains("Do not add, remove, or assume information"),
            "{prompt}"
        );
        assert!(
            prompt.contains("preserving its exact meaning, intent, tone, and register"),
            "{prompt}"
        );
        assert!(
            prompt.contains("return it unchanged in both fields"),
            "{prompt}"
        );
        assert!(
            prompt.contains("Do not include Markdown code fences"),
            "{prompt}"
        );
    }

    #[test]
    fn a_401_is_a_bad_key() {
        let http = FakeHttpClient::streaming_with_status(
            401,
            vec![br#"{"error":{"message":"Invalid API Key"}}"#.to_vec()],
        );
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("a rejected key fails");

        assert_eq!(
            error,
            ProviderError::AuthenticationFailed {
                provider: ProviderId::Groq,
                cause: AuthFailure::InvalidKey,
            }
        );
    }

    #[test]
    fn a_429_is_unavailable_and_not_a_session_ban() {
        let http = FakeHttpClient::streaming_with_status(
            429,
            vec![br#"{"error":{"message":"Rate limit reached"}}"#.to_vec()],
        );
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("a rate limit fails this request");

        assert!(
            matches!(error, ProviderError::Unavailable { .. }),
            "a 429 must not end the rung's session: {error:?}"
        );
    }

    #[test]
    fn a_500_is_a_network_failure_naming_groq() {
        let http = FakeHttpClient::streaming_with_status(500, vec![b"oops".to_vec()]);
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("a server error fails");

        assert_eq!(
            error,
            ProviderError::Network {
                provider: ProviderId::Groq,
                message: "Groq answered HTTP 500".to_owned(),
            }
        );
    }

    #[test]
    fn a_bad_request_is_a_typed_malformed_response_with_the_message() {
        let http = FakeHttpClient::streaming_with_status(
            400,
            vec![br#"{"error":{"message":"json_object mode needs the word JSON"}}"#.to_vec()],
        );
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("a 400 fails");

        match error {
            ProviderError::MalformedResponse { provider, message } => {
                assert_eq!(provider, ProviderId::Groq);
                assert!(message.contains("json_object mode"), "{message}");
            }
            other => panic!("expected a typed malformed response, got {other:?}"),
        }
    }

    #[test]
    fn an_unreachable_network_is_offline() {
        let http = FakeHttpClient::failing_stream_with(HttpError::Unreachable {
            message: "no route".to_owned(),
        });
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("offline fails");

        assert_eq!(error, ProviderError::Offline);
    }

    #[test]
    fn an_answer_that_is_not_json_is_a_typed_error() {
        let body = format!(
            "{}{}",
            content_event("Here is your improved sentence!"),
            finish_event("stop")
        );
        let http = FakeHttpClient::streaming(200, body);
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("prose is not an improvement");

        assert!(
            matches!(
                error,
                ProviderError::MalformedResponse {
                    provider: ProviderId::Groq,
                    ..
                }
            ),
            "malformed output must be typed: {error:?}"
        );
    }

    #[test]
    fn an_empty_field_is_a_typed_error_not_a_half_answer() {
        let body = format!(
            "{}{}",
            content_event("{\"corrected\":\"He goes home.\",\"better\":\"   \"}"),
            finish_event("stop")
        );
        let http = FakeHttpClient::streaming(200, body);
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("a blank half must not be shown");

        assert!(matches!(error, ProviderError::MalformedResponse { .. }));
    }

    #[test]
    fn a_missing_field_is_a_typed_error() {
        let body = format!(
            "{}{}",
            content_event("{\"corrected\":\"He goes home.\"}"),
            finish_event("stop")
        );
        let http = FakeHttpClient::streaming(200, body);
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("one field is not both");

        assert!(matches!(error, ProviderError::MalformedResponse { .. }));
    }

    #[test]
    fn a_length_finish_is_a_typed_error() {
        // The JSON would be truncated; the token cap must be visible as a
        // failure, never as a quieter, shorter answer.
        let body = format!(
            "{}{}",
            content_event("{\"corrected\":\"He goes home.\",\"better\":\"He's head"),
            finish_event("length")
        );
        let http = FakeHttpClient::streaming(200, body);
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("a cut-off answer is a failure");

        match error {
            ProviderError::MalformedResponse { message, .. } => {
                assert!(message.contains("token limit"), "{message}");
            }
            other => panic!("expected a typed malformed response, got {other:?}"),
        }
    }

    #[test]
    fn a_stream_that_ends_without_a_finish_is_a_typed_error() {
        let body = content_event("{\"corrected\":\"He goes home.\",\"better\":\"Fine.\"}");
        let http = FakeHttpClient::streaming(200, body);
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("an abrupt end is not a finished answer");

        assert!(matches!(error, ProviderError::MalformedResponse { .. }));
    }

    #[test]
    fn an_event_that_is_not_json_is_a_typed_error() {
        let body = format!("data: not json\n\n{}", finish_event("stop"));
        let http = FakeHttpClient::streaming(200, body);
        let error = keyed(&http)
            .improve(&request("He go home."))
            .expect_err("a broken event is malformed");

        assert!(matches!(error, ProviderError::MalformedResponse { .. }));
    }

    #[test]
    fn a_usage_chunk_with_no_choices_is_ignored() {
        let body = format!(
            "{}{}{DONE}",
            content_event("{\"corrected\":\"Fine.\",\"better\":\"Good.\"}"),
            "data: {\"choices\":[],\"usage\":{\"total_tokens\":42}}\n\n"
        );
        let http = FakeHttpClient::streaming(200, body);
        let answer = keyed(&http)
            .improve(&request("Fine."))
            .expect("usage is not an answer");

        assert_eq!(answer.corrected, "Fine.");
    }

    #[test]
    fn an_empty_request_is_an_empty_improvement_without_a_request() {
        let http = FakeHttpClient::streaming(200, successful_stream());
        let answer = keyed(&http)
            .improve(&request("   "))
            .expect("empty text has nothing to improve");

        assert_eq!(
            answer,
            Improvement {
                corrected: String::new(),
                better: String::new(),
            }
        );
        assert!(http.requests().is_empty());
    }

    #[test]
    fn a_whole_body_in_one_chunk_decodes() {
        // A client that cannot stream hands the whole body over once; the
        // provider must decode that identically.
        let http = FakeHttpClient::streaming(200, successful_stream());
        let answer = keyed(&http)
            .improve(&request("He go home."))
            .expect("one chunk decodes");

        assert_eq!(answer, improvement());
    }
}
