use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

pub const MIN_WIDTH: u32 = 880;
pub const MIN_HEIGHT: u32 = 640;
pub const STATE_SCHEMA_VERSION: u32 = 1;

/// Visible pixels that must remain on a monitor before a saved position is
/// accepted as usable.
const MIN_VISIBLE_X: i64 = 120;
const MIN_VISIBLE_Y: i64 = 48;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorRect {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowBounds {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub maximized: bool,
    pub fullscreen: bool,
}

impl Default for WindowBounds {
    fn default() -> Self {
        Self {
            x: 80,
            y: 60,
            width: 1365,
            height: 768,
            maximized: false,
            fullscreen: false,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredWindowState {
    pub schema_version: u32,
    pub bounds: WindowBounds,
}

impl StoredWindowState {
    pub fn new(bounds: WindowBounds) -> Self {
        Self {
            schema_version: STATE_SCHEMA_VERSION,
            bounds,
        }
    }
}

/// Clamps a saved window rectangle so that it is always reachable on the
/// current monitor layout (DPI and display changes included). Dimensions are
/// physical pixels as reported by the operating system.
/// Computes the inner (client) size that makes the outer window size match the
/// saved bounds. Tauri's `set_size` sets the inner size, while `outer_size`
/// includes title bar and borders.
pub fn inner_size_for_outer(
    outer_width: u32,
    outer_height: u32,
    inner_width: u32,
    inner_height: u32,
    target_width: u32,
    target_height: u32,
) -> (u32, u32) {
    let frame_width = outer_width.saturating_sub(inner_width);
    let frame_height = outer_height.saturating_sub(inner_height);
    (
        target_width.saturating_sub(frame_width).max(1),
        target_height.saturating_sub(frame_height).max(1),
    )
}

pub fn normalize_bounds(bounds: WindowBounds, monitors: &[MonitorRect], primary: &MonitorRect) -> WindowBounds {
    let max_width = primary.width.max(MIN_WIDTH);
    let max_height = primary.height.max(MIN_HEIGHT);
    let width = bounds.width.clamp(MIN_WIDTH, max_width);
    let height = bounds.height.clamp(MIN_HEIGHT, max_height);

    let rect_right = bounds.x as i64 + width as i64;
    let rect_bottom = bounds.y as i64 + height as i64;
    let usable = monitors.iter().any(|m| {
        let left = bounds.x as i64;
        let top = bounds.y as i64;
        let right = m.x as i64 + m.width as i64;
        let bottom = m.y as i64 + m.height as i64;
        let visible_x = rect_right.min(right) - left.max(m.x as i64);
        let visible_y = rect_bottom.min(bottom) - top.max(m.y as i64);
        visible_x >= MIN_VISIBLE_X && visible_y >= MIN_VISIBLE_Y
    });

    if usable {
        WindowBounds { width, height, ..bounds }
    } else {
        WindowBounds {
            x: primary.x + (primary.width as i32 - width as i32) / 2,
            y: primary.y + (primary.height as i32 - height as i32) / 2,
            width,
            height,
            maximized: bounds.maximized,
            fullscreen: bounds.fullscreen,
        }
    }
}

pub struct WindowStateStore {
    path: PathBuf,
    save_lock: Mutex<()>,
}

impl WindowStateStore {
    pub fn new(path: PathBuf) -> Self {
        Self {
            path,
            save_lock: Mutex::new(()),
        }
    }

    pub fn path(&self) -> &Path {
        &self.path
    }

    pub fn load(&self) -> Option<StoredWindowState> {
        let raw = fs::read_to_string(&self.path).ok()?;
        let state: StoredWindowState = serde_json::from_str(&raw).ok()?;
        if state.schema_version != STATE_SCHEMA_VERSION {
            return None;
        }
        Some(state)
    }

    /// Atomic write: temp file in the same directory, then rename.
    pub fn save(&self, bounds: &WindowBounds) -> Result<(), String> {
        let _guard = self.save_lock.lock().map_err(|_| "Zustandssperre vergiftet".to_string())?;
        if let Some(parent) = self.path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("Verzeichnis konnte nicht erstellt werden: {e}"))?;
        }
        let state = StoredWindowState::new(bounds.clone());
        let payload = serde_json::to_vec_pretty(&state).map_err(|e| e.to_string())?;
        let tmp = self.path.with_extension("json.tmp");
        fs::write(&tmp, &payload).map_err(|e| format!("Temporäre Datei konnte nicht geschrieben werden: {e}"))?;
        fs::rename(&tmp, &self.path).map_err(|e| {
            let _ = fs::remove_file(&tmp);
            format!("Fensterzustand konnte nicht ersetzt werden: {e}")
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn monitor(x: i32, y: i32, width: u32, height: u32) -> MonitorRect {
        MonitorRect { x, y, width, height }
    }

    #[test]
    fn keeps_valid_bounds_and_enforces_minimum_size() {
        let primary = monitor(0, 0, 2560, 1440);
        let valid = WindowBounds { x: 100, y: 80, width: 1365, height: 768, maximized: false, fullscreen: false };
        assert_eq!(normalize_bounds(valid.clone(), &[primary], &primary), valid);
        let tiny = WindowBounds { x: 100, y: 80, width: 300, height: 200, maximized: false, fullscreen: false };
        let normalized = normalize_bounds(tiny, &[primary], &primary);
        assert_eq!((normalized.width, normalized.height), (MIN_WIDTH, MIN_HEIGHT));
    }

    #[test]
    fn recenters_off_screen_bounds_but_keeps_flags() {
        let primary = monitor(0, 0, 1920, 1080);
        let gone = WindowBounds { x: 5000, y: 4000, width: 1000, height: 700, maximized: true, fullscreen: false };
        let normalized = normalize_bounds(gone, &[primary], &primary);
        assert_eq!((normalized.x, normalized.y), (460, 190));
        assert!(normalized.maximized);
        assert!(!normalized.fullscreen);
    }

    #[test]
    fn accepts_window_on_secondary_monitor_with_negative_coordinates() {
        let primary = monitor(0, 0, 2560, 1440);
        let left = monitor(-1920, 0, 1920, 1080);
        let b = WindowBounds { x: -1800, y: 100, width: 1200, height: 800, maximized: false, fullscreen: false };
        assert_eq!(normalize_bounds(b.clone(), &[primary, left], &primary), b);
    }

    #[test]
    fn roundtrips_through_atomic_file_and_rejects_other_schema_versions() {
        let dir = std::env::temp_dir().join(format!("fhcc5-window-state-test-{}", uuid::Uuid::new_v4()));
        let path = dir.join("window-state.json");
        let store = WindowStateStore::new(path.clone());
        assert!(store.load().is_none());
        let bounds = WindowBounds { x: 12, y: 34, width: 1400, height: 900, maximized: false, fullscreen: true };
        store.save(&bounds).expect("save");
        let loaded = store.load().expect("load");
        assert_eq!(loaded.bounds, bounds);
        assert!(!path.with_extension("json.tmp").exists());
        fs::write(&path, r#"{"schemaVersion":99,"bounds":{"x":0,"y":0,"width":900,"height":700,"maximized":false,"fullscreen":false}}"#).unwrap();
        assert!(store.load().is_none());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn corrupt_state_file_is_treated_as_missing() {
        let dir = std::env::temp_dir().join(format!("fhcc5-window-state-test-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&dir).unwrap();
        let path = dir.join("window-state.json");
        fs::write(&path, "{not json").unwrap();
        assert!(WindowStateStore::new(path).load().is_none());
        let _ = fs::remove_dir_all(&dir);
    }
    #[test]
    fn inner_size_compensates_window_frame() {
        assert_eq!(inner_size_for_outer(1381, 807, 1365, 768, 1200, 760), (1184, 721));
        assert_eq!(inner_size_for_outer(1200, 760, 1200, 760, 1200, 760), (1200, 760));
        assert_eq!(inner_size_for_outer(100, 100, 100, 100, 0, 0), (1, 1));
    }
}
