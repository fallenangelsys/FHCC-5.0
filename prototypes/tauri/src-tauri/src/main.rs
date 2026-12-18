// FHCC 5.0 – Tauri 2 Technologie-Prototyp (nur synthetische Daten)
//
// Dies ist kein produktiver FHCC-Client. Der Prototyp dient ausschließlich dem
// objektiven Vergleich der Desktop-Technologien in Phase 02.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::path::Path;
use std::sync::Mutex;
use std::time::{Instant, SystemTime, UNIX_EPOCH};

use serde::Serialize;
use tauri::{LogicalSize, Manager, State};

/// Gemeinsame synthetische Daten aller drei Prototypen – zur Kompilierzeit eingebettet.
const SHARED_DATA: &str = include_str!("../../../shared/data.json");

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct CliConfig {
    prototype: String,
    version: String,
    window_size: String,
    width: f64,
    height: f64,
    view: String,
    theme: String,
    accent: String,
    animations: bool,
    error_state: bool,
    scale: f64,
    bench: Option<String>,
    ready_file: Option<String>,
    hold_ms: u64,
}

struct AppState {
    start: Instant,
    shown: Mutex<Option<Instant>>,
    cli: CliConfig,
}

fn parse_args<I: IntoIterator<Item = String>>(args: I) -> CliConfig {
    let mut cfg = CliConfig {
        prototype: "tauri".into(),
        version: env!("CARGO_PKG_VERSION").into(),
        window_size: "1365x768".into(),
        width: 1365.0,
        height: 768.0,
        view: "dashboard".into(),
        theme: "dark".into(),
        accent: "aurora".into(),
        animations: true,
        error_state: false,
        scale: 1.0,
        bench: None,
        ready_file: None,
        hold_ms: 0,
    };
    let raw: Vec<String> = args.into_iter().collect();
    let mut i = 0;
    while i < raw.len() {
        let arg = raw[i].clone();
        let (key, mut value) = match arg.split_once('=') {
            Some((k, v)) => (k.to_string(), Some(v.to_string())),
            None => (arg, None),
        };
        let known = matches!(
            key.as_str(),
            "--window-size" | "--view" | "--theme" | "--accent" | "--animations" | "--error-state"
                | "--scale" | "--bench" | "--ready-file" | "--hold"
        );
        if known && value.is_none() && i + 1 < raw.len() {
            i += 1;
            value = Some(raw[i].clone());
        }
        if let Some(v) = value {
            match key.as_str() {
                "--window-size" => {
                    let lower = v.to_lowercase();
                    let parts: Vec<&str> = lower.split(['x', '×']).collect();
                    if parts.len() == 2 {
                        if let (Ok(w), Ok(h)) = (parts[0].parse::<f64>(), parts[1].parse::<f64>()) {
                            if (640.0..=7680.0).contains(&w) && (480.0..=4320.0).contains(&h) {
                                cfg.width = w;
                                cfg.height = h;
                                cfg.window_size = format!("{}x{}", w as i64, h as i64);
                            }
                        }
                    }
                }
                "--view" => cfg.view = v,
                "--theme" => cfg.theme = v,
                "--accent" => cfg.accent = v,
                "--animations" => cfg.animations = !matches!(v.as_str(), "off" | "false" | "0"),
                "--error-state" => cfg.error_state = matches!(v.as_str(), "on" | "true" | "1"),
                "--scale" => {
                    if let Ok(s) = v.parse::<f64>() {
                        if (0.5..=3.0).contains(&s) {
                            cfg.scale = s;
                        }
                    }
                }
                "--bench" => cfg.bench = Some(v),
                "--ready-file" => cfg.ready_file = Some(v),
                "--hold" => {
                    if let Ok(ms) = v.parse::<u64>() {
                        cfg.hold_ms = ms;
                    }
                }
                _ => {}
            }
        }
        i += 1;
    }
    cfg
}

fn write_atomic(path: &str, bytes: &[u8]) -> Result<(), String> {
    let target = Path::new(path);
    if let Some(parent) = target.parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent).map_err(|e| format!("create_dir_all: {e}"))?;
        }
    }
    let tmp = format!("{}.tmp-{}", path, std::process::id());
    fs::write(&tmp, bytes).map_err(|e| format!("write tmp: {e}"))?;
    if target.exists() {
        let _ = fs::remove_file(target);
    }
    fs::rename(&tmp, target).map_err(|e| format!("rename: {e}"))
}

#[tauri::command]
fn get_shared_data() -> &'static str {
    SHARED_DATA
}

#[tauri::command]
fn get_cli_config(state: State<AppState>) -> CliConfig {
    state.cli.clone()
}

#[tauri::command]
fn prototype_ready(state: State<AppState>) -> Result<(), String> {
    let start = state.start;
    let window_ms = state
        .shown
        .lock()
        .map_err(|_| "lock poisoned".to_string())?
        .map(|t| t.duration_since(start).as_millis() as u64)
        .unwrap_or(0);
    let ready_ms = start.elapsed().as_millis() as u64;
    let unix_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    if let Some(path) = &state.cli.ready_file {
        let payload = serde_json::json!({
            "prototype": "tauri",
            "version": env!("CARGO_PKG_VERSION"),
            "pid": std::process::id(),
            "windowMs": window_ms,
            "readyMs": ready_ms,
            "unixMs": unix_ms
        });
        write_atomic(path, serde_json::to_string_pretty(&payload).map_err(|e| e.to_string())?.as_bytes())?;
    }
    Ok(())
}

#[tauri::command]
fn write_bench(
    path: String,
    json: String,
    app: tauri::AppHandle,
    state: State<AppState>,
) -> Result<(), String> {
    write_atomic(&path, json.as_bytes())?;
    let hold = state.cli.hold_ms;
    std::thread::spawn(move || {
        if hold > 0 {
            std::thread::sleep(std::time::Duration::from_millis(hold));
        }
        app.exit(0);
    });
    Ok(())
}

fn main() {
    let start = Instant::now();
    let cli = parse_args(std::env::args().skip(1));
    let width = cli.width;
    let height = cli.height;

    tauri::Builder::default()
        .manage(AppState {
            start,
            shown: Mutex::new(None),
            cli,
        })
        .invoke_handler(tauri::generate_handler![
            get_shared_data,
            get_cli_config,
            prototype_ready,
            write_bench
        ])
        .setup(move |app| {
            let window = app
                .get_webview_window("main")
                .ok_or_else(|| "Hauptfenster nicht gefunden".to_string())?;
            window.set_size(LogicalSize::new(width, height))?;
            window.center()?;
            window.show()?;
            let _ = window.set_focus();
            if let Ok(mut shown) = app.state::<AppState>().shown.lock() {
                *shown = Some(Instant::now());
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Fehler beim Start des FHCC 5.0 Tauri-Prototyps");
}
