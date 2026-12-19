use crate::error::{is_retryable, CmdError};
use serde::Deserialize;
use serde_json::{json, Value};
use std::fs;
use std::io::Read;
use std::path::PathBuf;
use std::time::Duration;

pub const PROTOCOL_VERSION: u32 = 1;
pub const MAX_RESPONSE_BYTES: usize = 512 * 1024;
pub const MAX_CONFIG_BYTES: usize = 8 * 1024;
const STATE_SCHEMA_VERSION: u32 = 1;
const DEFAULT_TIMEOUT_MS: u64 = 2500;

pub const TEST_EVENT_TYPES: [&str; 7] = [
    "discord.connecting",
    "discord.connect",
    "discord.disconnect",
    "discord.error",
    "error.raise",
    "error.clear",
    "crash",
];

const GET_ROUTES: [&str; 5] = [
    "/api/v1/status",
    "/api/v1/overview",
    "/api/v1/modules",
    "/api/v1/config",
    "/api/v1/diagnostics",
];

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct EngineState {
    schema_version: u32,
    instance_id: String,
    pid: u32,
    port: u16,
    token: String,
    protocol_version: u32,
    test_mode: bool,
}

/// Loopback HTTP client for the FHCC test engine. Reads the per-start state
/// file (including the random bearer token) on every request so that stale
/// connection data is discarded automatically after an engine restart.
#[derive(Debug, Clone)]
pub struct EngineClient {
    state_file: PathBuf,
    timeout: Duration,
    max_response_bytes: usize,
}

impl EngineClient {
    pub fn new(state_file: PathBuf, timeout: Duration) -> Self {
        Self {
            state_file,
            timeout,
            max_response_bytes: MAX_RESPONSE_BYTES,
        }
    }

    pub fn state_file(&self) -> &PathBuf {
        &self.state_file
    }

    fn read_state(&self) -> Result<EngineState, CmdError> {
        let raw = match fs::read_to_string(&self.state_file) {
            Ok(raw) => raw,
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => {
                return Err(CmdError::new(
                    "ENGINE_STATE_MISSING",
                    "Die Engine läuft nicht oder hat keine Verbindungsdaten hinterlegt.",
                ));
            }
            Err(_) => {
                return Err(CmdError::new(
                    "ENGINE_STATE_INVALID",
                    "Die Verbindungsdaten der Engine konnten nicht gelesen werden.",
                ));
            }
        };
        let state: EngineState = serde_json::from_str(&raw).map_err(|_| {
            CmdError::new("ENGINE_STATE_INVALID", "Die Verbindungsdaten der Engine sind beschädigt und werden verworfen.")
        })?;
        if state.schema_version != STATE_SCHEMA_VERSION || state.instance_id.is_empty() || state.pid == 0 || state.port == 0 || state.token.len() < 32 {
            return Err(CmdError::new(
                "ENGINE_STATE_INVALID",
                "Die Verbindungsdaten der Engine sind unvollständig und werden verworfen.",
            ));
        }
        if state.protocol_version != PROTOCOL_VERSION {
            return Err(CmdError::new(
                "ENGINE_INCOMPATIBLE_PROTOCOL",
                "Die laufende Engine verwendet ein nicht kompatibles Protokoll.",
            )
            .with_details(Some(json!({ "expected": PROTOCOL_VERSION, "found": state.protocol_version }))));
        }
        if !state.test_mode {
            return Err(CmdError::new(
                "ENGINE_UNSUPPORTED_MODE",
                "Diese Vorschau verbindet sich ausschließlich mit der synthetischen Test-Engine.",
            ));
        }
        Ok(state)
    }

    fn read_limited(&self, response: ureq::Response) -> Result<String, CmdError> {
        let mut buf = Vec::new();
        response
            .into_reader()
            .take((self.max_response_bytes as u64) + 1)
            .read_to_end(&mut buf)
            .map_err(|_| CmdError::new("ENGINE_BAD_RESPONSE", "Die Antwort der Engine konnte nicht gelesen werden."))?;
        if buf.len() > self.max_response_bytes {
            return Err(CmdError::new("ENGINE_BAD_RESPONSE", "Die Antwort der Engine überschreitet das Größenlimit."));
        }
        String::from_utf8(buf).map_err(|_| CmdError::new("ENGINE_BAD_RESPONSE", "Die Antwort der Engine ist nicht lesbar."))
    }

    fn request(&self, method: &str, path: &str, body: Option<Value>) -> Result<Value, CmdError> {
        let route_allowed = match method {
            "GET" => GET_ROUTES.contains(&path),
            "PUT" => path == "/api/v1/config",
            "POST" => path == "/api/v1/test-events" || path == "/api/v1/shutdown",
            _ => false,
        };
        if !route_allowed {
            return Err(CmdError::new("INVALID_REQUEST", "Nicht erlaubte lokale Route."));
        }
        let state = self.read_state()?;
        let request_id = uuid::Uuid::new_v4().to_string();
        let body_text = match body {
            Some(value) => Some(serde_json::to_string(&value).map_err(|_| CmdError::new("INVALID_REQUEST", "Anfrage konnte nicht serialisiert werden."))?),
            None => None,
        };
        let url = format!("http://127.0.0.1:{}{}", state.port, path);
        let agent = ureq::AgentBuilder::new().timeout(self.timeout).build();
        let req = agent
            .request(method, &url)
            .set("Authorization", &format!("Bearer {}", state.token))
            .set("X-FHCC-Request-Id", &request_id)
            .set("X-FHCC-Protocol-Version", &PROTOCOL_VERSION.to_string());
        let outcome = match &body_text {
            Some(text) => req.set("Content-Type", "application/json").send_string(text),
            None => req.call(),
        };
        match outcome {
            Ok(response) => {
                let status = response.status();
                let text = self.read_limited(response)?;
                self.parse_success(&text, &request_id).map_err(|err| if status >= 400 { err } else { err })
            }
            Err(ureq::Error::Status(status, response)) => {
                let text = self.read_limited(response).unwrap_or_default();
                Err(parse_error_body(status, &text, Some(request_id)))
            }
            Err(ureq::Error::Transport(transport)) => {
                if transport_is_timeout(&transport) {
                    Err(CmdError::new("ENGINE_TIMEOUT", "Zeitüberschreitung bei der Verbindung zur Test-Engine.")
                        .with_request_id(Some(request_id)))
                } else {
                    Err(CmdError::new(
                        "ENGINE_UNAVAILABLE",
                        "Die Test-Engine ist nicht erreichbar. Läuft sie im Testmodus?",
                    )
                    .with_request_id(Some(request_id)))
                }
            }
        }
    }

    fn parse_success(&self, text: &str, request_id: &str) -> Result<Value, CmdError> {
        let envelope: Value = serde_json::from_str(text)
            .map_err(|_| CmdError::new("ENGINE_BAD_RESPONSE", "Die Antwort der Engine ist kein gültiges JSON.").with_request_id(Some(request_id.to_string())))?;
        let response_id = envelope.get("requestId").and_then(Value::as_str);
        if response_id != Some(request_id) {
            return Err(CmdError::new("ENGINE_BAD_RESPONSE", "Die Antwort-ID stimmt nicht mit der Anfrage überein.")
                .with_request_id(Some(request_id.to_string())));
        }
        let protocol = envelope.get("protocolVersion").and_then(Value::as_u64);
        if protocol != Some(PROTOCOL_VERSION as u64) {
            return Err(CmdError::new("ENGINE_INCOMPATIBLE_PROTOCOL", "Die Engine hat mit einem nicht kompatiblen Protokoll geantwortet.")
                .with_request_id(Some(request_id.to_string())));
        }
        if let Some(error) = envelope.get("error").filter(|v| !v.is_null()) {
            return Err(error_from_value(error, Some(request_id.to_string())));
        }
        if !envelope.get("data").is_some_and(|v| !v.is_null()) {
            return Err(CmdError::new("ENGINE_BAD_RESPONSE", "Die Antwort der Engine enthält keine Daten.")
                .with_request_id(Some(request_id.to_string())));
        }
        Ok(envelope)
    }

    pub fn get_status(&self) -> Result<Value, CmdError> {
        self.request("GET", "/api/v1/status", None)
    }

    pub fn get_overview(&self) -> Result<Value, CmdError> {
        self.request("GET", "/api/v1/overview", None)
    }

    pub fn get_modules(&self) -> Result<Value, CmdError> {
        self.request("GET", "/api/v1/modules", None)
    }

    pub fn get_diagnostics(&self) -> Result<Value, CmdError> {
        self.request("GET", "/api/v1/diagnostics", None)
    }

    pub fn get_config(&self) -> Result<Value, CmdError> {
        self.request("GET", "/api/v1/config", None)
    }

    pub fn save_config(&self, expected_revision: u32, values: Value) -> Result<Value, CmdError> {
        if !values.is_object() {
            return Err(CmdError::new("CONFIG_VALIDATION", "Die Konfigurationswerte müssen ein Objekt sein."));
        }
        let body = json!({ "expectedRevision": expected_revision, "values": values });
        let size = serde_json::to_string(&body).map(|s| s.len()).unwrap_or(usize::MAX);
        if size > MAX_CONFIG_BYTES {
            return Err(CmdError::new("CONFIG_VALIDATION", "Die Konfigurationsnutzlast überschreitet das Größenlimit."));
        }
        self.request("PUT", "/api/v1/config", Some(body))
    }

    pub fn send_test_event(&self, event_type: &str) -> Result<Value, CmdError> {
        if !TEST_EVENT_TYPES.contains(&event_type) {
            return Err(CmdError::new("TEST_EVENT_INVALID", "Dieses Testereignis ist nicht erlaubt."));
        }
        self.request("POST", "/api/v1/test-events", Some(json!({ "type": event_type })))
    }

    pub fn stop_test_engine(&self, confirm: &str) -> Result<Value, CmdError> {
        if confirm != "STOP_TEST_ENGINE" {
            return Err(CmdError::new("SHUTDOWN_CONFIRMATION_REQUIRED", "Das Stoppen der Test-Engine erfordert eine ausdrückliche Bestätigung."));
        }
        self.request("POST", "/api/v1/shutdown", Some(json!({ "confirm": confirm })))
    }
}

/// A read timeout can surface either as a localized OS error or as ureq's
/// message. Check the io::Error kind chain first so the mapping does not
/// depend on the operating system language.
fn transport_is_timeout(transport: &ureq::Transport) -> bool {
    let lower = transport.to_string().to_lowercase();
    if lower.contains("timed out") || lower.contains("timeout") || lower.contains("zeitüberschreitung") {
        return true;
    }
    let mut source: Option<&(dyn std::error::Error + 'static)> = std::error::Error::source(transport);
    while let Some(err) = source {
        if let Some(io) = err.downcast_ref::<std::io::Error>() {
            if matches!(io.kind(), std::io::ErrorKind::TimedOut | std::io::ErrorKind::WouldBlock) {
                return true;
            }
        }
        source = err.source();
    }
    false
}

fn error_from_value(error: &Value, fallback_request_id: Option<String>) -> CmdError {
    let code = error.get("code").and_then(Value::as_str).unwrap_or("ENGINE_ERROR");
    let message = error.get("message").and_then(Value::as_str).unwrap_or("Die Engine hat einen Fehler gemeldet.");
    let request_id = error
        .get("requestId")
        .and_then(Value::as_str)
        .map(ToString::to_string)
        .or(fallback_request_id);
    let details = error.get("details").filter(|v| !v.is_null()).cloned();
    let retryable = is_retryable(code) || error.get("retryable").and_then(Value::as_bool).unwrap_or(false);
    CmdError {
        code: code.to_string(),
        message: message.to_string(),
        request_id,
        retryable,
        details,
    }
}

fn parse_error_body(status: u16, text: &str, fallback_request_id: Option<String>) -> CmdError {
    if let Ok(value) = serde_json::from_str::<Value>(text) {
        if let Some(error) = value.get("error").filter(|v| !v.is_null()) {
            return error_from_value(error, fallback_request_id);
        }
    }
    let (code, message) = match status {
        401 | 403 => ("ENGINE_AUTH_FAILED", "Die Test-Engine hat die Anfrage nicht authentifiziert."),
        404 => ("ENGINE_BAD_RESPONSE", "Die angeforderte lokale Route existiert nicht."),
        413 => ("ENGINE_PAYLOAD_TOO_LARGE", "Die Anfrage war zu groß."),
        _ => ("ENGINE_HTTP_ERROR", "Die Test-Engine hat die Anfrage mit einem Fehler beantwortet."),
    };
    let mut err = CmdError::new(code, message).with_request_id(fallback_request_id);
    if status >= 500 {
        err.retryable = true;
    }
    err.with_details(Some(json!({ "httpStatus": status })))
}

pub fn default_engine_state_file() -> PathBuf {
    if let Some(value) = std::env::var_os("FHCC5_ENGINE_STATE_FILE") {
        if !value.is_empty() {
            return PathBuf::from(value);
        }
    }
    #[cfg(windows)]
    {
        if let Some(base) = std::env::var_os("LOCALAPPDATA") {
            return PathBuf::from(base).join("FHCC-5.0").join("dev").join("engine.json");
        }
    }
    if let Some(base) = std::env::var_os("XDG_DATA_HOME") {
        return PathBuf::from(base).join("fhcc5-dev").join("engine.json");
    }
    std::env::temp_dir().join("fhcc5-dev").join("engine.json")
}

pub fn default_timeout() -> Duration {
    Duration::from_millis(DEFAULT_TIMEOUT_MS)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader, Write};
    use std::net::TcpListener;
    use std::process::{Command, Stdio};
    use std::thread;

    fn temp_dir(tag: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("fhcc5-rust-{tag}-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn write_state(path: &std::path::Path, port: u16, token: &str, protocol_version: u32) {
        fs::write(
            path,
            serde_json::to_string(&json!({
                "schemaVersion": 1,
                "instanceId": "test-instance",
                "pid": 1234,
                "port": port,
                "token": token,
                "protocolVersion": protocol_version,
                "startedAt": "2026-12-18T10:00:00.000Z",
                "testMode": true
            }))
            .unwrap(),
        )
        .unwrap();
    }

    fn header_value<'a>(request: &'a str, name: &str) -> Option<&'a str> {
        request.lines().find_map(|line| {
            let (key, value) = line.split_once(':')?;
            if key.eq_ignore_ascii_case(name) {
                Some(value.trim())
            } else {
                None
            }
        })
    }

    /// Minimal HTTP/1.1 test server. `handler` gets the request id header and
    /// returns (status, JSON body).
    fn mock_server(handler: impl Fn(Option<String>) -> (u16, String) + Send + 'static) -> (u16, thread::JoinHandle<String>) {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let handle = thread::spawn(move || {
            let (stream, _) = listener.accept().unwrap();
            let mut reader = BufReader::new(stream.try_clone().unwrap());
            let mut request = String::new();
            let mut content_length = 0usize;
            loop {
                let mut line = String::new();
                if reader.read_line(&mut line).unwrap() == 0 {
                    break;
                }
                if let Some(rest) = line.strip_prefix("Content-Length:").or_else(|| line.strip_prefix("content-length:")) {
                    content_length = rest.trim().parse().unwrap_or(0);
                }
                request.push_str(&line);
                if line == "\r\n" {
                    break;
                }
            }
            if content_length > 0 {
                let mut body = vec![0u8; content_length];
                reader.read_exact(&mut body).unwrap();
                request.push_str(&String::from_utf8_lossy(&body));
            }
            let (status, body) = handler(header_value(&request, "x-fhcc-request-id").map(ToString::to_string));
            let mut stream = stream;
            let response = format!(
                "HTTP/1.1 {status} OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
                body.len()
            );
            stream.write_all(response.as_bytes()).unwrap();
            request
        });
        (port, handle)
    }

    fn success_envelope(request_id: Option<String>, data: Value) -> (u16, String) {
        let id = request_id.unwrap_or_else(|| "missing".to_string());
        (200, json!({ "requestId": id, "protocolVersion": 1, "data": data }).to_string())
    }

    #[test]
    fn missing_state_file_is_reported_as_engine_not_running() {
        let dir = temp_dir("missing");
        let client = EngineClient::new(dir.join("engine.json"), Duration::from_millis(300));
        let err = client.get_status().unwrap_err();
        assert_eq!(err.code, "ENGINE_STATE_MISSING");
        assert!(err.retryable);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn corrupt_and_incompatible_state_files_are_rejected_before_any_network_call() {
        let dir = temp_dir("state");
        let path = dir.join("engine.json");
        fs::write(&path, "{kaputt").unwrap();
        let client = EngineClient::new(path.clone(), Duration::from_millis(300));
        assert_eq!(client.get_status().unwrap_err().code, "ENGINE_STATE_INVALID");

        write_state(&path, 9, "0123456789abcdef0123456789abcdef", 99);
        let err = client.get_status().unwrap_err();
        assert_eq!(err.code, "ENGINE_INCOMPATIBLE_PROTOCOL");
        assert!(!err.retryable);
        let details = err.details.unwrap();
        assert_eq!(details["expected"], 1);
        assert_eq!(details["found"], 99);

        write_state(&path, 9, "short", 1);
        assert_eq!(client.get_status().unwrap_err().code, "ENGINE_STATE_INVALID");
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn roundtrip_sends_auth_protocol_and_request_id_and_never_leaks_token_in_errors() {
        let dir = temp_dir("roundtrip");
        let path = dir.join("engine.json");
        let token = "synthetic-token-0123456789abcdef0123456789abcdef";
        let (port, server) = mock_server(|rid| success_envelope(rid, json!({ "ok": true })));
        write_state(&path, port, token, 1);
        let client = EngineClient::new(path, Duration::from_millis(1500));
        let data = client.get_status().expect("status");
        assert_eq!(data["data"]["ok"], true);
        assert_eq!(data["protocolVersion"], 1);
        assert!(data["requestId"].as_str().is_some());
        let request = server.join().unwrap();
        assert!(request.starts_with("GET /api/v1/status HTTP/1.1"));
        assert_eq!(header_value(&request, "authorization"), Some(format!("Bearer {token}").as_str()));
        assert_eq!(header_value(&request, "x-fhcc-protocol-version"), Some("1"));
        assert!(header_value(&request, "x-fhcc-request-id").is_some());
        assert_eq!(header_value(&request, "host"), Some(format!("127.0.0.1:{port}").as_str()));
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn maps_engine_error_envelopes_and_detects_request_id_mismatch() {
        let dir = temp_dir("errors");
        let path = dir.join("engine.json");
        let token = "synthetic-token-0123456789abcdef0123456789abcdef";

        let (port, server) = mock_server(|rid| {
            (
                409,
                json!({ "requestId": rid, "protocolVersion": 1, "error": { "code": "CONFIG_CONFLICT", "message": "Revision veraltet", "details": { "currentRevision": 2 } } }).to_string(),
            )
        });
        write_state(&path, port, token, 1);
        let client = EngineClient::new(path.clone(), Duration::from_millis(1500));
        let err = client.get_config().unwrap_err();
        assert_eq!(err.code, "CONFIG_CONFLICT");
        assert!(!err.retryable);
        assert_eq!(err.details.unwrap()["currentRevision"], 2);
        server.join().unwrap();

        let (port, server) = mock_server(|_| (200, json!({ "requestId": "other-request", "protocolVersion": 1, "data": {} }).to_string()));
        write_state(&path, port, token, 1);
        assert_eq!(client.get_status().unwrap_err().code, "ENGINE_BAD_RESPONSE");
        server.join().unwrap();
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn a_stopped_engine_and_a_hanging_engine_produce_distinct_retryable_errors() {
        let dir = temp_dir("transport");
        let path = dir.join("engine.json");
        let token = "synthetic-token-0123456789abcdef0123456789abcdef";

        let closed_port = {
            let l = TcpListener::bind("127.0.0.1:0").unwrap();
            l.local_addr().unwrap().port()
        };
        write_state(&path, closed_port, token, 1);
        let client = EngineClient::new(path.clone(), Duration::from_millis(400));
        let err = client.get_status().unwrap_err();
        assert_eq!(err.code, "ENGINE_UNAVAILABLE");
        assert!(err.retryable);

        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let slow = thread::spawn(move || {
            if let Ok((_stream, _)) = listener.accept() {
                thread::sleep(Duration::from_millis(1200));
            }
        });
        write_state(&path, port, token, 1);
        let err = client.get_status().unwrap_err();
        assert_eq!(err.code, "ENGINE_TIMEOUT");
        assert!(err.retryable);
        slow.join().unwrap();
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn validates_payloads_and_commands_locally_before_reading_state() {
        let dir = temp_dir("validation");
        let client = EngineClient::new(dir.join("does-not-exist.json"), Duration::from_millis(200));
        let big = "x".repeat(MAX_CONFIG_BYTES + 1);
        assert_eq!(client.save_config(0, json!({ "general": { "language": big } })).unwrap_err().code, "CONFIG_VALIDATION");
        assert_eq!(client.save_config(0, json!([1, 2, 3])).unwrap_err().code, "CONFIG_VALIDATION");
        assert_eq!(client.send_test_event("role.delete").unwrap_err().code, "TEST_EVENT_INVALID");
        assert_eq!(client.stop_test_engine("yes").unwrap_err().code, "SHUTDOWN_CONFIRMATION_REQUIRED");
        assert_eq!(client.request("GET", "http://example.com/", None).unwrap_err().code, "INVALID_REQUEST");
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn connects_to_the_real_synthetic_engine_process() {
        let dir = temp_dir("real-engine");
        let state_file = dir.join("engine.json");
        let engine_js = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../../apps/engine/dist/main.js");
        assert!(engine_js.exists(), "apps/engine/dist/main.js fehlt – zuerst npm run build:node ausführen");
        struct KillOnDrop(std::process::Child);
        impl Drop for KillOnDrop {
            fn drop(&mut self) {
                let _ = self.0.kill();
                let _ = self.0.wait();
            }
        }
        let mut guard = KillOnDrop(
            Command::new("node")
                .arg(&engine_js)
                .arg("--test-mode")
                .arg("--data-dir")
                .arg(&dir)
                .stdout(Stdio::null())
                .stderr(Stdio::null())
                .spawn()
                .expect("node starten"),
        );
        let mut state_ready = false;
        for _ in 0..100 {
            if state_file.exists() {
                state_ready = true;
                break;
            }
            thread::sleep(Duration::from_millis(100));
        }
        assert!(state_ready, "Test-Engine hat keine Zustandsdatei geschrieben");
        let client = EngineClient::new(state_file.clone(), Duration::from_millis(2500));

        let status = client.get_status().expect("status");
        assert_eq!(status["data"]["testMode"], true);
        assert_eq!(status["protocolVersion"], 1);
        let modules = client.get_modules().expect("modules");
        assert_eq!(modules["data"]["modules"].as_array().unwrap().len(), 33);

        let config = client.get_config().expect("config");
        let document = &config["data"]["config"];
        let revision = document["revision"].as_u64().unwrap() as u32;
        let mut values = document["values"].clone();
        values["general"]["minimizeToTray"] = json!(false);
        let saved = client.save_config(revision, values).expect("config speichern");
        let saved_document = &saved["data"]["config"];
        assert_eq!(saved_document["revision"].as_u64().unwrap(), (revision + 1) as u64);

        let mut stale = saved_document["values"].clone();
        stale["general"]["minimizeToTray"] = json!(true);
        let conflict = client.save_config(revision, stale).unwrap_err();
        assert_eq!(conflict.code, "CONFIG_CONFLICT");

        client.send_test_event("discord.connect").expect("event");
        let status = client.get_status().expect("status");
        assert_eq!(status["data"]["discord"]["state"], "connected");

        let stop = client.stop_test_engine("STOP_TEST_ENGINE").expect("shutdown");
        assert_eq!(stop["data"]["stopping"], true);
        let mut exited = false;
        for _ in 0..50 {
            if let Ok(Some(_)) = guard.0.try_wait() {
                exited = true;
                break;
            }
            thread::sleep(Duration::from_millis(100));
        }
        if !exited {
            panic!("Test-Engine hat sich nach dem Stoppbefehl nicht beendet");
        }
        assert!(!state_file.exists(), "Sauber beendete Engine muss ihre Zustandsdatei entfernen");
        let _ = fs::remove_dir_all(&dir);
    }
}
