mod dpapi;
mod engine_client;
mod error;
mod window_state;

pub use error::CmdError;

use engine_client::{default_engine_state_file, default_timeout, EngineClient, PROTOCOL_VERSION};
use serde::Serialize;
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::webview::PageLoadEvent;
use tauri::{
    AppHandle, Emitter, LogicalSize, Manager, PhysicalPosition, PhysicalSize, State, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use window_state::{inner_size_for_outer, normalize_bounds, MonitorRect, WindowBounds, WindowStateStore};

const WINDOW_LABEL: &str = "main";
const SAVE_THROTTLE: Duration = Duration::from_millis(300);
/// Ereignisname der einzigen nativen Fensterzustandsquelle (SN-REV01/02).
pub const WINDOW_STATE_EVENT: &str = "fhcc://window-state";

/// Test-only switches for the practical Windows verification harness. They are
/// parsed strictly and only influence window size/zoom, the start route and
/// the ready-marker file. They never grant additional permissions.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct TestHarness {
    pub window_size: Option<(f64, f64)>,
    pub scale: Option<f64>,
    pub route: Option<String>,
    pub ready_file: Option<PathBuf>,
}

pub fn is_valid_test_route(route: &str) -> bool {
    if matches!(route, "/" | "/modules" | "/diagnostics" | "/settings" | "/about") {
        return true;
    }
    match route.strip_prefix("/modules/") {
        Some(id) => {
            let mut chars = id.chars();
            matches!(chars.next(), Some(c) if c.is_ascii_lowercase())
                && id.len() <= 40
                && chars.all(|c| c.is_ascii_alphanumeric())
        }
        None => false,
    }
}

pub fn parse_test_args<I, S>(args: I) -> Result<TestHarness, String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let args: Vec<String> = args.into_iter().map(|s| s.as_ref().to_string()).collect();
    let mut harness = TestHarness::default();
    let mut i = 0;
    while i < args.len() {
        let arg = &args[i];
        let mut value = || -> Result<String, String> {
            i += 1;
            args.get(i).cloned().ok_or_else(|| format!("Wert fehlt für {arg}"))
        };
        match arg.as_str() {
            "--fhcc-test-window-size" => {
                let raw = value()?;
                let (w, h) = raw.split_once('x').ok_or_else(|| "Fenstergröße erwartet WxH".to_string())?;
                let width: u32 = w.parse().map_err(|_| "Ungültige Fensterbreite".to_string())?;
                let height: u32 = h.parse().map_err(|_| "Ungültige Fensterhöhe".to_string())?;
                if !(400..=10000).contains(&width) || !(400..=10000).contains(&height) {
                    return Err("Fenstergröße außerhalb des zulässigen Bereichs".to_string());
                }
                harness.window_size = Some((width as f64, height as f64));
            }
            "--fhcc-test-scale" => {
                let raw = value()?;
                let scale: f64 = raw.parse().map_err(|_| "Ungültiger Zoomfaktor".to_string())?;
                if !scale.is_finite() || !(0.5..=3.0).contains(&scale) {
                    return Err("Zoomfaktor außerhalb des zulässigen Bereichs".to_string());
                }
                harness.scale = Some(scale);
            }
            "--fhcc-test-route" => {
                let raw = value()?;
                if !is_valid_test_route(&raw) {
                    return Err("Ungültige Testroute".to_string());
                }
                harness.route = Some(raw);
            }
            "--fhcc-test-ready-file" => {
                let raw = value()?;
                if raw.is_empty() {
                    return Err("Leerer Pfad für Bereitschaftsdatei".to_string());
                }
                harness.ready_file = Some(PathBuf::from(raw));
            }
            _ => {}
        }
        i += 1;
    }
    Ok(harness)
}

/// Navigation allowlist: only the bundled application origin (and the Vite dev
/// server in debug builds) may be navigated to. External, file, data and
/// script URLs are blocked; there is no shell or opener plugin.
pub fn is_allowed_navigation(url: &tauri::Url, dev_mode: bool) -> bool {
    let host = url.host_str().unwrap_or_default();
    match url.scheme() {
        "tauri" => host == "localhost",
        "http" => {
            if host == "tauri.localhost" && url.port().is_none() {
                true
            } else {
                dev_mode && host == "127.0.0.1" && url.port() == Some(1420)
            }
        }
        "https" => false,
        "about" => url.path() == "blank",
        _ => false,
    }
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub app_version: &'static str,
    pub protocol_version: u32,
    pub test_preview: bool,
    pub platform: &'static str,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowActivity {
    pub minimized: bool,
    pub visible: bool,
    pub focused: bool,
    pub hidden: bool,
}

/// Leitet den effektiven Hintergrundzustand ausschließlich aus dem nativen
/// Fensterzustand ab. Fokusverlust allein ist keine Minimierung und pausiert
/// dekorative Animationen nicht.
pub fn window_activity_from(minimized: bool, visible: bool, focused: bool) -> WindowActivity {
    WindowActivity {
        minimized,
        visible,
        focused,
        hidden: minimized || !visible,
    }
}

pub struct AppState {
    engine: EngineClient,
    window_state: WindowStateStore,
    harness: TestHarness,
    last_save: Mutex<Option<Instant>>,
    last_window_activity: Mutex<Option<WindowActivity>>,
}

fn monitor_rects(window: &WebviewWindow) -> (Vec<MonitorRect>, MonitorRect) {
    let convert = |p: PhysicalPosition<i32>, s: PhysicalSize<u32>| MonitorRect {
        x: p.x,
        y: p.y,
        width: s.width,
        height: s.height,
    };
    let monitors: Vec<MonitorRect> = window
        .available_monitors()
        .map(|list| list.into_iter().map(|m| convert(*m.position(), *m.size())).collect())
        .unwrap_or_default();
    let primary = window
        .primary_monitor()
        .ok()
        .flatten()
        .map(|m| convert(*m.position(), *m.size()))
        .or_else(|| monitors.first().copied())
        .unwrap_or(MonitorRect { x: 0, y: 0, width: 1920, height: 1080 });
    (if monitors.is_empty() { vec![primary] } else { monitors }, primary)
}

fn persist_window_state(window: &WebviewWindow, app: &AppHandle, force: bool) {
    let state = app.state::<AppState>();
    if !force {
        let mut last = match state.last_save.lock() {
            Ok(guard) => guard,
            Err(_) => return,
        };
        if let Some(previous) = *last {
            if previous.elapsed() < SAVE_THROTTLE {
                return;
            }
        }
        *last = Some(Instant::now());
    }
    let minimized = window.is_minimized().unwrap_or(false);
    let maximized = window.is_maximized().unwrap_or(false);
    let fullscreen = window.is_fullscreen().unwrap_or(false);
    if minimized && !maximized && !fullscreen {
        return;
    }
    let bounds = if !maximized && !fullscreen {
        match (window.outer_position(), window.outer_size().or_else(|_| window.inner_size())) {
            (Ok(position), Ok(size)) => WindowBounds {
                x: position.x,
                y: position.y,
                width: size.width.max(1),
                height: size.height.max(1),
                maximized: false,
                fullscreen: false,
            },
            _ => return,
        }
    } else {
        let mut previous = state.window_state.load().map(|s| s.bounds).unwrap_or_default();
        previous.maximized = maximized;
        previous.fullscreen = fullscreen;
        previous
    };
    if let Err(err) = state.window_state.save(&bounds) {
        eprintln!("[fhcc5-ui] Fensterzustand konnte nicht gespeichert werden: {err}");
    }
}

fn compute_window_activity(window: &WebviewWindow) -> WindowActivity {
    let minimized = window.is_minimized().unwrap_or(false);
    // Bei einem Abfragefehler wird konservativ von nicht sichtbar ausgegangen,
    // damit Hintergrundanimationen sicher pausiert bleiben.
    let visible = window.is_visible().unwrap_or(false);
    let focused = window.is_focused().unwrap_or(false);
    window_activity_from(minimized, visible, focused)
}

/// Zentrale, entprellte Veröffentlichung: identische Folgezustände werden nicht
/// erneut gesendet. Alle Fensterereignisse und -aktionen laufen hierüber.
fn publish_window_activity(window: &WebviewWindow) {
    let activity = compute_window_activity(window);
    let app = window.app_handle();
    let state = app.state::<AppState>();
    let mut last = match state.last_window_activity.lock() {
        Ok(guard) => guard,
        Err(_) => return,
    };
    if *last == Some(activity) {
        return;
    }
    *last = Some(activity);
    drop(last);
    let _ = app.emit(WINDOW_STATE_EVENT, activity);
}

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(WINDOW_LABEL) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        publish_window_activity(&window);
    }
}

fn hide_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(WINDOW_LABEL) {
        persist_window_state(&window, app, true);
        let _ = window.hide();
        publish_window_activity(&window);
    }
}

fn setup_tray(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let show_item = MenuItem::with_id(app, "tray-show", "FHCC 5.0 anzeigen", true, None::<&str>)?;
    let hide_item = MenuItem::with_id(app, "tray-hide", "In den System-Tray ausblenden", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let quit_item = MenuItem::with_id(app, "tray-quit", "Oberfläche beenden (Engine läuft weiter)", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show_item, &hide_item, &separator, &quit_item])?;
    let mut builder = TrayIconBuilder::with_id("fhcc5-tray")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .tooltip("FHCC 5.0 – Technische Vorschau (Phase 03)");
    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }
    builder
        .on_menu_event(|app, event| match event.id().as_ref() {
            "tray-show" => show_main_window(app),
            "tray-hide" => hide_main_window(app),
            "tray-quit" => {
                if let Some(window) = app.get_webview_window(WINDOW_LABEL) {
                    persist_window_state(&window, app, true);
                }
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main_window(tray.app_handle());
            }
        })
        .build(app)?;
    Ok(())
}

fn setup_app(app: &mut tauri::App, harness: TestHarness) -> Result<(), Box<dyn std::error::Error>> {
    let ui_data_dir = match std::env::var_os("FHCC5_UI_DATA_DIR") {
        Some(value) if !value.is_empty() => PathBuf::from(value),
        _ => app.path().app_config_dir()?,
    };
    app.manage(AppState {
        engine: EngineClient::new(default_engine_state_file(), default_timeout()),
        window_state: WindowStateStore::new(ui_data_dir.join("window-state.json")),
        harness: harness.clone(),
        last_save: Mutex::new(None),
        last_window_activity: Mutex::new(None),
    });

    let window_config = app
        .config()
        .app
        .windows
        .iter()
        .find(|w| w.label == WINDOW_LABEL)
        .cloned()
        .ok_or("Hauptfenster-Konfiguration fehlt")?;
    let window = WebviewWindowBuilder::from_config(app.handle(), &window_config)?
        .on_navigation(move |url| is_allowed_navigation(url, cfg!(debug_assertions)))
        .on_page_load(|window, payload| {
            if payload.event() != PageLoadEvent::Finished {
                return;
            }
            let state = window.app_handle().state::<AppState>();
            if let Some(route) = state.harness.route.clone() {
                if is_valid_test_route(&route) {
                    if let Ok(literal) = serde_json::to_string(&route) {
                        let _ = window.eval(format!("window.location.hash = '#' + {literal};"));
                    }
                }
            }
        })
        .build()?;

    // Restore the saved window position/size (or force a harness size).
    if let Some((width, height)) = harness.window_size {
        let _ = window.set_size(LogicalSize::new(width, height));
        let _ = window.center();
    } else {
        let state = app.state::<AppState>();
        if let Some(stored) = state.window_state.load() {
            let (monitors, primary) = monitor_rects(&window);
            let bounds = normalize_bounds(stored.bounds, &monitors, &primary);
            let (target_width, target_height) = match (window.outer_size(), window.inner_size()) {
                (Ok(outer), Ok(inner)) => inner_size_for_outer(
                    outer.width,
                    outer.height,
                    inner.width,
                    inner.height,
                    bounds.width,
                    bounds.height,
                ),
                _ => (bounds.width.max(1), bounds.height.max(1)),
            };
            let _ = window.set_size(PhysicalSize::new(target_width, target_height));
            let _ = window.set_position(PhysicalPosition::new(bounds.x, bounds.y));
            if bounds.maximized {
                let _ = window.maximize();
            }
            if bounds.fullscreen {
                let _ = window.set_fullscreen(true);
            }
        }
    }
    if let Some(scale) = harness.scale {
        window.set_zoom(scale)?;
    }
    window.show()?;
    let _ = window.set_focus();
    setup_tray(app)?;
    Ok(())
}

#[tauri::command]
fn app_info() -> AppInfo {
    AppInfo {
        app_version: env!("CARGO_PKG_VERSION"),
        protocol_version: PROTOCOL_VERSION,
        test_preview: true,
        platform: std::env::consts::OS,
    }
}

#[tauri::command]
fn engine_get_status(state: State<AppState>) -> Result<Value, CmdError> {
    state.engine.get_status()
}

#[tauri::command]
fn engine_get_overview(state: State<AppState>) -> Result<Value, CmdError> {
    state.engine.get_overview()
}

#[tauri::command]
fn engine_get_modules(state: State<AppState>) -> Result<Value, CmdError> {
    state.engine.get_modules()
}

#[tauri::command]
fn engine_get_diagnostics(state: State<AppState>) -> Result<Value, CmdError> {
    state.engine.get_diagnostics()
}

#[tauri::command]
fn engine_get_config(state: State<AppState>) -> Result<Value, CmdError> {
    state.engine.get_config()
}

#[tauri::command]
fn engine_save_config(expected_revision: u32, values: Value, state: State<AppState>) -> Result<Value, CmdError> {
    state.engine.save_config(expected_revision, values)
}

#[tauri::command]
fn engine_test_event(event_type: String, state: State<AppState>) -> Result<Value, CmdError> {
    state.engine.send_test_event(&event_type)
}

#[tauri::command]
fn engine_stop_test(confirm: String, state: State<AppState>) -> Result<Value, CmdError> {
    state.engine.stop_test_engine(&confirm)
}

fn window_error(_: tauri::Error) -> CmdError {
    CmdError::new("UI_WINDOW_ERROR", "Die Fensteraktion konnte nicht ausgeführt werden.")
}

#[tauri::command]
fn window_get_state(window: WebviewWindow) -> WindowActivity {
    compute_window_activity(&window)
}

#[tauri::command]
fn window_minimize(window: WebviewWindow) -> Result<(), CmdError> {
    window.minimize().map_err(window_error)?;
    publish_window_activity(&window);
    Ok(())
}

#[tauri::command]
fn window_toggle_maximize(window: WebviewWindow) -> Result<bool, CmdError> {
    let maximized = window.is_maximized().unwrap_or(false);
    if maximized {
        window.unmaximize().map_err(window_error)?;
            } else {
            window.maximize().map_err(window_error)?;
        }
    publish_window_activity(&window);
    Ok(!maximized)
}

#[tauri::command]
fn window_toggle_fullscreen(window: WebviewWindow) -> Result<bool, CmdError> {
    let fullscreen = window.is_fullscreen().unwrap_or(false);
    window.set_fullscreen(!fullscreen).map_err(window_error)?;
    publish_window_activity(&window);
    Ok(!fullscreen)
}

#[tauri::command]
fn window_close(app: AppHandle) -> Result<(), CmdError> {
    hide_main_window(&app);
    Ok(())
}

#[tauri::command]
fn window_show(app: AppHandle) -> Result<(), CmdError> {
    show_main_window(&app);
    Ok(())
}

#[tauri::command]
fn app_quit(app: AppHandle) -> Result<(), CmdError> {
    if let Some(window) = app.get_webview_window(WINDOW_LABEL) {
        persist_window_state(&window, &app, true);
    }
    // Beendet ausschließlich die Oberfläche. Die Engine bleibt unabhängig.
    app.exit(0);
    Ok(())
}

#[tauri::command]
fn test_mark_ready(route: String, state: State<AppState>) -> Result<(), CmdError> {
    if !is_valid_test_route(&route) {
        return Err(CmdError::new("INVALID_REQUEST", "Ungültige Route für die Bereitschaftsmeldung."));
    }
    if let Some(path) = state.harness.ready_file.as_ref() {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).map_err(|_| CmdError::new("UI_TEST_HARNESS_ERROR", "Bereitschaftsverzeichnis nicht anlegbar."))?;
        }
        let payload = json!({
            "pid": std::process::id(),
            "route": route,
            "atMs": SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
        });
        let tmp = path.with_extension("json.tmp");
        std::fs::write(&tmp, payload.to_string()).map_err(|_| CmdError::new("UI_TEST_HARNESS_ERROR", "Bereitschaftsdatei nicht schreibbar."))?;
        std::fs::rename(&tmp, path).map_err(|_| CmdError::new("UI_TEST_HARNESS_ERROR", "Bereitschaftsdatei nicht ersetzbar."))?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let harness = match parse_test_args(std::env::args().skip(1)) {
        Ok(harness) => harness,
        Err(message) => {
            eprintln!("[fhcc5-ui] Ungültige Testargumente: {message}");
            std::process::exit(2);
        }
    };
    let builder = tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            app_info,
            engine_get_status,
            engine_get_overview,
            engine_get_modules,
            engine_get_diagnostics,
            engine_get_config,
            engine_save_config,
            engine_test_event,
            engine_stop_test,
            window_get_state,
            window_minimize,
            window_toggle_maximize,
            window_toggle_fullscreen,
            window_close,
            window_show,
            app_quit,
            test_mark_ready
        ])
        .setup(move |app| {
            setup_app(app, harness.clone()).map_err(|err| -> Box<dyn std::error::Error> { err })?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if window.label() != WINDOW_LABEL {
                return;
            }
            let app = window.app_handle();
            match event {
                WindowEvent::CloseRequested { api, .. } => {
                    // Schließen blendet nur aus; die Oberfläche bleibt im Tray
                    // erreichbar und die Engine wird nie dadurch gestoppt.
                    api.prevent_close();
                    hide_main_window(app);
                }
                WindowEvent::Moved(_) | WindowEvent::Resized(_) | WindowEvent::Focused(_) => {
                    if let Some(webview) = app.get_webview_window(WINDOW_LABEL) {
                        if matches!(event, WindowEvent::Moved(_) | WindowEvent::Resized(_)) {
                            persist_window_state(&webview, app, false);
                        }
                        publish_window_activity(&webview);
                    }
                }
                _ => {}
            }
        });
    if let Err(err) = builder.run(tauri::generate_context!()) {
        eprintln!("[fhcc5-ui] Die Anwendung konnte nicht gestartet werden: {err}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use engine_client::MAX_CONFIG_BYTES;

    fn url(raw: &str) -> tauri::Url {
        tauri::Url::parse(raw).expect("URL")
    }

    #[test]
    fn navigation_allowlist_blocks_external_file_and_script_urls() {
        assert!(is_allowed_navigation(&url("http://tauri.localhost/index.html"), false));
        assert!(is_allowed_navigation(&url("tauri://localhost/index.html"), false));
        assert!(is_allowed_navigation(&url("http://127.0.0.1:1420/"), true));
        assert!(!is_allowed_navigation(&url("http://127.0.0.1:1420/"), false));
        assert!(!is_allowed_navigation(&url("https://tauri.localhost/"), false));
        assert!(!is_allowed_navigation(&url("http://127.0.0.1:9999/"), true));
        assert!(!is_allowed_navigation(&url("https://example.com/"), true));
        assert!(!is_allowed_navigation(&url("https://example.com/"), false));
        assert!(!is_allowed_navigation(&url("file:///C:/Windows/System32/calc.exe"), true));
        assert!(!is_allowed_navigation(&url("javascript:alert(1)"), false));
        assert!(!is_allowed_navigation(&url("data:text/html,<h1>x</h1>"), false));
        assert!(is_allowed_navigation(&url("about:blank"), false));
        assert!(!is_allowed_navigation(&url("about:srcdoc"), false));
    }

    #[test]
    fn test_harness_arguments_are_parsed_strictly() {
        let parsed = parse_test_args([
            "app.exe",
            "--fhcc-test-window-size",
            "1365x768",
            "--fhcc-test-scale",
            "1.25",
            "--fhcc-test-route",
            "/modules",
            "--fhcc-test-ready-file",
            "C:/temp/ready.json",
        ])
        .unwrap();
        assert_eq!(parsed.window_size, Some((1365.0, 768.0)));
        assert_eq!(parsed.scale, Some(1.25));
        assert_eq!(parsed.route.as_deref(), Some("/modules"));
        assert!(parse_test_args(["app.exe", "--fhcc-test-scale", "99"]).is_err());
        assert!(parse_test_args(["app.exe", "--fhcc-test-scale", "NaN"]).is_err());
        assert!(parse_test_args(["app.exe", "--fhcc-test-window-size", "100x100"]).is_err());
        assert!(parse_test_args(["app.exe", "--fhcc-test-route", "https://evil.example"]).is_err());
        assert!(parse_test_args(["app.exe", "--fhcc-test-route", "/modules/a'b"]).is_err());
        assert!(parse_test_args(["app.exe", "--fhcc-test-window-size"]).is_err());
        assert_eq!(parse_test_args(["app.exe", "--normal"]).unwrap(), TestHarness::default());
    }

    #[test]
    fn test_routes_are_restricted_to_known_views_and_module_ids() {
        for route in ["/", "/modules", "/modules/boostRoles", "/modules/tickets", "/diagnostics", "/settings", "/about"] {
            assert!(is_valid_test_route(route), "{route}");
        }
        for route in ["", "/../etc", "/modules/", "/modules/Boost", "/modules/../x", "/admin", "/modules/a b", "//evil"] {
            assert!(!is_valid_test_route(route), "{route}");
        }
    }

    #[test]
    fn window_activity_distinguishes_minimized_hidden_and_focus_loss() {
        let visible = window_activity_from(false, true, true);
        assert!(!visible.hidden && visible.visible && visible.focused);
        let unfocused = window_activity_from(false, true, false);
        assert!(!unfocused.hidden && unfocused.visible && !unfocused.focused);
        let minimized = window_activity_from(true, true, false);
        assert!(minimized.hidden && minimized.minimized);
        let hidden_to_tray = window_activity_from(false, false, false);
        assert!(hidden_to_tray.hidden && !hidden_to_tray.visible);
        let restored = window_activity_from(false, true, true);
        assert_eq!(restored, visible);
    }

    #[test]
    fn window_activity_serializes_to_camel_case_contract() {
        let payload = serde_json::to_value(window_activity_from(true, true, false)).unwrap();
        assert_eq!(payload, json!({"minimized": true, "visible": true, "focused": false, "hidden": true}));
    }

    #[test]
    fn config_payload_limit_matches_contract_constant() {
        assert_eq!(MAX_CONFIG_BYTES, 8 * 1024);
    }
}
