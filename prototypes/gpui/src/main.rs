//! FHCC 5.0 – GPUI-Technologieprototyp (Phase 02).
//!
//! Native Rust-Oberfläche mit GPUI 0.3.0. Ausschließlich synthetische Daten aus
//! `prototypes/shared/data.json` (eingebettet und per SHA-256 geprüft).
//! Kein Netzwerk, keine Telemetrie, keine produktiven Inhalte.
//!
//! Teile des Text-Eingabefelds sind aus dem offiziellen GPUI-Beispiel
//! `input.rs` (zed-industries/gpui, Apache-2.0) übernommen und gekürzt.

mod data;
mod input;

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use gpui::prelude::*;
use gpui::{
    Anchor, App, AppContext, Bounds, ClickEvent, Context, CursorStyle, ElementId, FocusHandle,
    FontWeight, Hsla, IntoElement, KeyBinding, MouseButton, ParentElement, Pixels, QuitMode, Render, Rgba,
    SharedString, Stateful, Styled, TaskExt, TitlebarOptions, Window, WindowBounds,
    WindowControlArea, WindowOptions, actions, anchored, canvas, deferred, div, fill, point,
    px, rgb, size, uniform_list,
};
use gpui_platform::application;
use serde_json::json;

use crate::data::{Data, Member};
use crate::input::{TextInput, bind_text_input_keys};

actions!(
    fhcc5,
    [
        NavDashboard,
        NavModules,
        NavBoosters,
        NavBranding,
        NavMembers,
        FocusSearch,
        CloseDialog,
        Tab,
        TabPrev,
    ]
);

const SIDEBAR_W: f32 = 226.0;
const TITLEBAR_H: f32 = 38.0;

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

#[derive(Clone)]
struct Args {
    window_w: f32,
    window_h: f32,
    view: String,
    theme: String,
    accent: String,
    animations: bool,
    error_state: bool,
    scale: f32,
    ready_file: Option<PathBuf>,
    bench: Option<PathBuf>,
    hold_ms: Option<u64>,
    dialog: Option<String>,
}

impl Default for Args {
    fn default() -> Self {
        Self {
            window_w: 1365.0,
            window_h: 768.0,
            view: "dashboard".into(),
            theme: "dark".into(),
            accent: "aurora".into(),
            animations: true,
            error_state: false,
            scale: 1.0,
            ready_file: None,
            bench: None,
            hold_ms: None,
            dialog: None,
        }
    }
}

impl Args {
    fn parse() -> Self {
        let mut args = Args::default();
        let raw: Vec<String> = std::env::args().skip(1).collect();
        let mut i = 0;
        while i < raw.len() {
            let item = raw[i].clone();
            let (key, inline) = match item.split_once('=') {
                Some((k, v)) => (k.to_string(), Some(v.to_string())),
                None => (item.clone(), None),
            };
            let mut take_value = |i: &mut usize| -> Option<String> {
                if let Some(v) = inline.clone() {
                    return Some(v);
                }
                if *i + 1 < raw.len() {
                    *i += 1;
                    return Some(raw[*i].clone());
                }
                None
            };
            match key.as_str() {
                "--window-size" => {
                    if let Some(v) = take_value(&mut i) {
                        if let Some((w, h)) = v.split_once('x') {
                            if let (Ok(w), Ok(h)) = (w.parse::<f32>(), h.parse::<f32>()) {
                                args.window_w = w;
                                args.window_h = h;
                            }
                        }
                    }
                }
                "--view" => {
                    if let Some(v) = take_value(&mut i) {
                        args.view = v;
                    }
                }
                "--theme" => {
                    if let Some(v) = take_value(&mut i) {
                        args.theme = v;
                    }
                }
                "--accent" => {
                    if let Some(v) = take_value(&mut i) {
                        args.accent = v;
                    }
                }
                "--animations" => {
                    if let Some(v) = take_value(&mut i) {
                        args.animations = v != "off" && v != "false" && v != "0";
                    }
                }
                "--error-state" => {
                    if let Some(v) = take_value(&mut i) {
                        args.error_state = v == "on" || v == "true" || v == "1";
                    }
                }
                "--scale" => {
                    if let Some(v) = take_value(&mut i) {
                        if let Ok(s) = v.parse::<f32>() {
                            args.scale = s.clamp(0.75, 2.0);
                        }
                    }
                }
                "--ready-file" => {
                    if let Some(v) = take_value(&mut i) {
                        args.ready_file = Some(PathBuf::from(v));
                    }
                }
                "--bench" => {
                    if let Some(v) = take_value(&mut i) {
                        args.bench = Some(PathBuf::from(v));
                    }
                }
                "--hold" => {
                    if let Some(v) = take_value(&mut i) {
                        args.hold_ms = v.parse::<u64>().ok();
                    }
                }
                "--dialog" => {
                    if let Some(v) = take_value(&mut i) {
                        args.dialog = Some(v);
                    }
                }
                _ => {}
            }
            i += 1;
        }
        args
    }
}

// ---------------------------------------------------------------------------
// Zustandstypen
// ---------------------------------------------------------------------------

#[derive(Clone, Copy, PartialEq, Eq)]
enum View {
    Dashboard,
    Modules,
    Boosters,
    Branding,
    Members,
}

impl View {
    fn from_id(id: &str) -> Self {
        match id {
            "modules" => View::Modules,
            "boosters" => View::Boosters,
            "branding" => View::Branding,
            "members" => View::Members,
            _ => View::Dashboard,
        }
    }
    fn index(self) -> usize {
        match self {
            View::Dashboard => 0,
            View::Modules => 1,
            View::Boosters => 2,
            View::Branding => 3,
            View::Members => 4,
        }
    }
    fn title(self) -> &'static str {
        match self {
            View::Dashboard => "Dashboard",
            View::Modules => "Modulkatalog",
            View::Boosters => "Booster-Rollen",
            View::Branding => "Bot & Branding",
            View::Members => "Mitgliederverwaltung",
        }
    }
    fn subtitle(self) -> &'static str {
        match self {
            View::Dashboard => "Synthetische Übersicht · 18.12.2026",
            View::Modules => "33 fachliche Module · Filter, Suche, Schalter, Detaildialog",
            View::Boosters => "Staffelrollen, Farbrollen und Rollentrenner · 16 Einträge",
            View::Branding => "Vorschau und Formular · Profilfelder mit Tooltips",
            View::Members => "500 Tabellenzeilen · Suche, Filter, Sortierung, Mehrfachauswahl",
        }
    }
    fn all() -> [View; 5] {
        [
            View::Dashboard,
            View::Modules,
            View::Boosters,
            View::Branding,
            View::Members,
        ]
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Tone {
    Success,
    Warning,
    Danger,
    Info,
    Neutral,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum BtnKind {
    Primary,
    Secondary,
    Danger,
    Ghost,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum DropdownKind {
    ModuleCategory,
    ModuleStatus,
    MemberRole,
    MemberStatus,
    MemberSort,
    BoosterKind,
    Presence,
    RoleKind,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Dialog {
    ModuleDetail(usize),
    EditRole(usize),
    QuickAction,
    MemberAction(usize),
    BulkConfirm,
}

#[derive(Clone)]
struct Toast {
    id: u64,
    text: String,
    tone: Tone,
}

#[derive(Clone)]
struct EditRoleForm {
    name: String,
    active: bool,
    kind_idx: usize,
}

#[derive(Clone)]
struct BrandingForm {
    name: String,
    activity: String,
    banner: String,
    presence_idx: usize,
    tags: Vec<bool>,
}

#[derive(Clone)]
struct MemberRow {
    index: usize,
    id: String,
    username: String,
    display_name: String,
    roles: Vec<String>,
    boosts: u32,
    coins: u32,
    level: u32,
    verified: bool,
    online: bool,
    joined_days_ago: u32,
    avatar_hue: u32,
}

#[derive(Clone, Copy)]
struct Palette {
    dark: bool,
    accent_hex: u32,
    glow_hex: u32,
}

impl Palette {
    fn pick(&self, dark: u32, light: u32) -> Rgba {
        rgb(if self.dark { dark } else { light })
    }
    fn bg(&self) -> Rgba {
        self.pick(0x070b16, 0xf1f4fb)
    }
    fn panel(&self) -> Rgba {
        self.pick(0x111a30, 0xffffff)
    }
    fn panel_soft(&self) -> Rgba {
        self.pick(0x16213c, 0xf3f6fc)
    }
    fn border(&self) -> Rgba {
        self.pick(0x263554, 0xd6ddea)
    }
    fn text(&self) -> Rgba {
        self.pick(0xe9eefb, 0x121a2b)
    }
    fn muted(&self) -> Rgba {
        self.pick(0x93a3c4, 0x56627a)
    }
    fn success(&self) -> Rgba {
        self.pick(0x34d399, 0x047857)
    }
    fn warning(&self) -> Rgba {
        self.pick(0xfbbf24, 0xb45309)
    }
    fn danger(&self) -> Rgba {
        self.pick(0xf87171, 0xdc2626)
    }
    fn info(&self) -> Rgba {
        self.pick(0x60a5fa, 0x1d4ed8)
    }
    fn accent(&self) -> Rgba {
        rgb(self.accent_hex)
    }
    fn glow(&self) -> Rgba {
        rgb(self.glow_hex)
    }
    fn accent_soft(&self, a: f32) -> Rgba {
        rgb(self.accent_hex).opacity(a)
    }
    fn input_bg(&self) -> Rgba {
        self.pick(0x0a1224, 0xffffff)
    }
    fn table_head(&self) -> Rgba {
        self.pick(0x0c1426, 0xeef2fa)
    }
    fn row_alt(&self) -> Rgba {
        self.pick(0x0c1426, 0xf8fafe)
    }
    fn track(&self) -> Rgba {
        self.pick(0x24324f, 0xcfd7e6)
    }
    fn star_base(&self) -> u32 {
        if self.dark { 0xffffff } else { 0x40507a }
    }
}

fn parse_hex(hex: &str) -> u32 {
    u32::from_str_radix(hex.trim_start_matches('#'), 16).unwrap_or(0x7c5cff)
}

fn tone_of(value: &str) -> Tone {
    match value {
        "ready" | "success" | "up" => Tone::Success,
        "running" | "info" => Tone::Info,
        "attention" | "warning" => Tone::Warning,
        "blocked" | "danger" | "error" => Tone::Danger,
        _ => Tone::Neutral,
    }
}

fn tone_color(p: &Palette, tone: Tone) -> Rgba {
    match tone {
        Tone::Success => p.success(),
        Tone::Warning => p.warning(),
        Tone::Danger => p.danger(),
        Tone::Info => p.info(),
        Tone::Neutral => p.muted(),
    }
}


fn chip_at(scale: f32, label: &str, color: Rgba) -> gpui::Div {
    div()
        .flex()
        .items_center()
        .px(px(8.0 * scale))
        .py(px(2.0 * scale))
        .rounded_full()
        .bg(color.opacity(0.15))
        .border_1()
        .border_color(color.opacity(0.45))
        .text_size(px(10.5 * scale))
        .font_weight(FontWeight::SEMIBOLD)
        .text_color(color)
        .child(label.to_string())
}

fn status_label(status: &str) -> &'static str {
    match status {
        "ready" => "Bereit",
        "running" => "Läuft",
        "attention" => "Hinweis",
        "blocked" => "Blockiert",
        "disabled" => "Inaktiv",
        _ => "Unbekannt",
    }
}

// ---------------------------------------------------------------------------
// Root-View
// ---------------------------------------------------------------------------

struct Root {
    data: Data,
    start: Instant,
    args: Args,

    view: View,
    dark: bool,
    accent_idx: usize,
    animations: bool,
    error_mode: bool,
    scale: f32,

    focus_handle: FocusHandle,
    dialog_focus: FocusHandle,

    // Module
    module_enabled: Vec<bool>,
    module_search: String,
    module_category: usize,
    module_status: usize,
    modules_loading: bool,
    modules_loaded: bool,

    // Booster
    booster_roles: Vec<data::BoosterRole>,
    booster_search: String,
    booster_active_only: bool,
    booster_kind: usize,

    // Branding
    branding: BrandingForm,
    hover_tip: Option<&'static str>,

    // Members
    role_options: Vec<String>,
    member_search: String,
    member_role: usize,
    member_status: usize,
    member_sort: usize,
    member_selected: Vec<bool>,

    // Dialoge & Dropdowns
    dialog: Option<Dialog>,
    editing_role: Option<EditRoleForm>,
    dropdown: Option<DropdownKind>,

    // Toasts
    toasts: Vec<Toast>,
    toast_seq: u64,

    // Eingabefelder
    module_search_input: gpui::Entity<TextInput>,
    member_search_input: gpui::Entity<TextInput>,
    booster_search_input: gpui::Entity<TextInput>,
    edit_role_input: gpui::Entity<TextInput>,
    branding_name_input: gpui::Entity<TextInput>,
    branding_activity_input: gpui::Entity<TextInput>,
    last_theme_applied: Option<bool>,

    // Animation
    anim_phase: f32,
    last_tick: Instant,
    frame_log: Arc<Mutex<Vec<Instant>>>,

    // Ready / Bench
    rendered_once: bool,
    ready_scheduled: bool,
    ready_flag: Arc<AtomicBool>,
    first_render_ms: Arc<Mutex<Option<f64>>>,
    bench_running: bool,
}

impl Root {
    fn new(window: &mut Window, cx: &mut Context<Self>, args: Args, start: Instant) -> Self {
        let data = data::load_verified();
        let dark = args.theme != "light";
        let accent_idx = data
            .accents
            .iter()
            .position(|a| a.id == args.accent)
            .unwrap_or(0);
        let view = View::from_id(&args.view);
        let scale = args.scale;
        let weak = cx.entity().downgrade();

        let module_search_input = {
            let w = weak.clone();
            cx.new(|cx| {
                TextInput::new(
                    cx,
                    "Module suchen …",
                    "",
                    scale,
                    Some(Box::new(move |text, _window, cx| {
                        w.update(cx, |root, cx| {
                            root.module_search = text.to_string();
                            cx.notify();
                        })
                        .ok();
                    })),
                )
            })
        };
        let member_search_input = {
            let w = weak.clone();
            cx.new(|cx| {
                TextInput::new(
                    cx,
                    "Mitglieder suchen …",
                    "",
                    scale,
                    Some(Box::new(move |text, _window, cx| {
                        w.update(cx, |root, cx| {
                            root.member_search = text.to_string();
                            cx.notify();
                        })
                        .ok();
                    })),
                )
            })
        };
        let booster_search_input = {
            let w = weak.clone();
            cx.new(|cx| {
                TextInput::new(
                    cx,
                    "Rollen suchen …",
                    "",
                    scale,
                    Some(Box::new(move |text, _window, cx| {
                        w.update(cx, |root, cx| {
                            root.booster_search = text.to_string();
                            cx.notify();
                        })
                        .ok();
                    })),
                )
            })
        };
        let edit_role_input = {
            let w = weak.clone();
            cx.new(|cx| {
                TextInput::new(
                    cx,
                    "Rollenname",
                    "",
                    scale,
                    Some(Box::new(move |text, _window, cx| {
                        w.update(cx, |root, cx| {
                            if let Some(form) = root.editing_role.as_mut() {
                                form.name = text.to_string();
                            }
                            cx.notify();
                        })
                        .ok();
                    })),
                )
            })
        };
        let branding_name_input = {
            let w = weak.clone();
            let initial = data.bot_profile.name.clone();
            cx.new(|cx| {
                TextInput::new(
                    cx,
                    "Anzeigename",
                    initial,
                    scale,
                    Some(Box::new(move |text, _window, cx| {
                        w.update(cx, |root, cx| {
                            root.branding.name = text.to_string();
                            cx.notify();
                        })
                        .ok();
                    })),
                )
            })
        };
        let branding_activity_input = {
            let w = weak.clone();
            let initial = data.bot_profile.activity.clone();
            cx.new(|cx| {
                TextInput::new(
                    cx,
                    "Aktivitätstext",
                    initial,
                    scale,
                    Some(Box::new(move |text, _window, cx| {
                        w.update(cx, |root, cx| {
                            root.branding.activity = text.to_string();
                            cx.notify();
                        })
                        .ok();
                    })),
                )
            })
        };

        let mut role_set = std::collections::BTreeSet::new();
        for m in &data.members {
            for r in &m.roles {
                role_set.insert(r.clone());
            }
        }
        let mut role_options = vec!["Alle Rollen".to_string()];
        role_options.extend(role_set);

        let presence_idx = match data.bot_profile.presence.as_str() {
            "idle" => 1,
            "dnd" => 2,
            "invisible" => 3,
            _ => 0,
        };

        let frame_log = Arc::new(Mutex::new(Vec::<Instant>::new()));
        let ready_flag = Arc::new(AtomicBool::new(false));
        let first_render_ms = Arc::new(Mutex::new(None::<f64>));

        let focus_handle = cx.focus_handle();
        let dialog_focus = cx.focus_handle();
        window.focus(&focus_handle, cx);

        let mut root = Self {
            module_enabled: data.modules.iter().map(|m| m.enabled).collect(),
            booster_roles: data.booster_roles.clone(),
            branding: BrandingForm {
                name: data.bot_profile.name.clone(),
                activity: data.bot_profile.activity.clone(),
                banner: data.bot_profile.banner_subtitle.clone(),
                presence_idx,
                tags: vec![true; data.bot_profile.tags.len()],
            },
            role_options,
            member_selected: vec![false; data.table_rows],
            data,
            start,
            view,
            dark,
            accent_idx,
            animations: args.animations,
            error_mode: args.error_state,
            scale,
            focus_handle,
            dialog_focus,
            module_search: String::new(),
            module_category: 0,
            module_status: 0,
            modules_loading: false,
            modules_loaded: false,
            booster_search: String::new(),
            booster_active_only: false,
            booster_kind: 0,
            hover_tip: None,
            member_search: String::new(),
            member_role: 0,
            member_status: 0,
            member_sort: 0,
            dialog: None,
            editing_role: None,
            dropdown: None,
            toasts: Vec::new(),
            toast_seq: 0,
            module_search_input,
            member_search_input,
            booster_search_input,
            edit_role_input,
            branding_name_input,
            branding_activity_input,
            last_theme_applied: None,
            anim_phase: 0.0,
            last_tick: Instant::now(),
            frame_log: frame_log.clone(),
            rendered_once: false,
            ready_scheduled: false,
            ready_flag: ready_flag.clone(),
            first_render_ms: first_render_ms.clone(),
            bench_running: false,
            args,
        };

        // Eingabefarben an das Start-Theme anpassen.
        root.apply_input_theme(cx);
        root.last_theme_applied = Some(root.dark);

        if root.view == View::Modules && !root.error_mode {
            root.begin_modules_loading(window, cx);
        }
        if root.args.dialog.is_some() {
            root.modules_loaded = true;
            root.modules_loading = false;
        }
        if let Some(d) = root.args.dialog.clone() {
            match d.as_str() {
                "module" => root.dialog = Some(Dialog::ModuleDetail(2)),
                "role" => {
                    let name = root.booster_roles[0].name.clone();
                    root.editing_role = Some(EditRoleForm { name: name.clone(), active: true, kind_idx: 0 });
                    root.edit_role_input.update(cx, |i, cx| i.set_content_silent(cx, name));
                    root.dialog = Some(Dialog::EditRole(0));
                }
                "member" => root.dialog = Some(Dialog::MemberAction(0)),
                "quick" => root.dialog = Some(Dialog::QuickAction),
                "bulk" => root.dialog = Some(Dialog::BulkConfirm),
                _ => {}
            }
        }

        // Animationstakt (~60 Hz). Bei ausgeschalteter Animation werden keine Frames angefordert.
        let anim_weak = cx.entity().downgrade();
        let log_for_loop = frame_log;
        cx.spawn_in(window, async move |_this, cx| {
            loop {
                cx.background_executor().timer(Duration::from_millis(16)).await;
                let keep = anim_weak.update_in(cx, |root, _window, cx| {
                    if root.animations {
                        let now = Instant::now();
                        let dt = (now - root.last_tick).as_secs_f32().min(0.1);
                        root.last_tick = now;
                        root.anim_phase += dt;
                        if root.anim_phase > 100_000.0 {
                            root.anim_phase = 0.0;
                        }
                        cx.notify();
                        true
                    } else {
                        root.last_tick = Instant::now();
                        false
                    }
                });
                match keep {
                    Ok(true) => {
                        let log = log_for_loop.clone();
                        cx.on_next_frame(move |_, _| {
                            if let Ok(mut guard) = log.lock() {
                                guard.push(Instant::now());
                                if guard.len() > 6000 {
                                    guard.drain(0..3000);
                                }
                            }
                        });
                    }
                    Ok(false) => {}
                    Err(_) => break,
                }
            }
        })
        .detach();

        root.spawn_ready_and_bench(window, cx);
        root
    }

    fn palette(&self) -> Palette {
        let accent = self.data.accents[self.accent_idx.min(self.data.accents.len() - 1)].clone();
        Palette {
            dark: self.dark,
            accent_hex: parse_hex(&accent.color),
            glow_hex: parse_hex(&accent.glow),
        }
    }

    fn apply_input_theme(&mut self, cx: &mut Context<Self>) {
        let p = self.palette();
        let text = p.text();
        let placeholder = p.muted().opacity(0.85);
        let cursor = p.accent();
        let selection = p.accent().opacity(0.32);
        for input in [
            &self.module_search_input,
            &self.member_search_input,
            &self.booster_search_input,
            &self.edit_role_input,
            &self.branding_name_input,
            &self.branding_activity_input,
        ] {
            input.update(cx, |input, _| {
                input.set_theme_colors(text, placeholder, cursor, selection);
            });
        }
    }

    fn push_toast(&mut self, text: impl Into<String>, tone: Tone, window: &Window, cx: &mut Context<Self>) {
        self.toast_seq += 1;
        let id = self.toast_seq;
        self.toasts.push(Toast {
            id,
            text: text.into(),
            tone,
        });
        if self.toasts.len() > 4 {
            self.toasts.remove(0);
        }
        let weak = cx.entity().downgrade();
        cx.spawn_in(window, async move |_this, cx| {
            cx.background_executor().timer(Duration::from_millis(3200)).await;
            weak.update_in(cx, |root, _window, cx| {
                root.toasts.retain(|t| t.id != id);
                cx.notify();
            })
            .ok();
        })
        .detach();
        cx.notify();
    }

    fn set_view(&mut self, view: View, window: &mut Window, cx: &mut Context<Self>) {
        self.view = view;
        self.dropdown = None;
        if view == View::Modules && !self.modules_loaded && !self.modules_loading && !self.error_mode {
            self.begin_modules_loading(window, cx);
        }
        cx.notify();
    }

    fn begin_modules_loading(&mut self, window: &Window, cx: &mut Context<Self>) {
        self.modules_loading = true;
        self.modules_loaded = false;
        let weak = cx.entity().downgrade();
        cx.spawn_in(window, async move |_this, cx| {
            cx.background_executor().timer(Duration::from_millis(450)).await;
            weak.update_in(cx, |root, _window, cx| {
                if root.modules_loading && !root.error_mode {
                    root.modules_loading = false;
                    root.modules_loaded = true;
                    cx.notify();
                }
            })
            .ok();
        })
        .detach();
    }

    fn toggle_error_mode(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.error_mode = !self.error_mode;
        if self.error_mode {
            self.modules_loading = false;
            self.toasts.retain(|t| true);
        } else {
            self.begin_modules_loading(window, cx);
        }
        cx.notify();
    }

    fn focus_search(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        let input = match self.view {
            View::Modules => self.module_search_input.clone(),
            View::Members => self.member_search_input.clone(),
            View::Boosters => self.booster_search_input.clone(),
            _ => {
                self.view = View::Modules;
                if !self.modules_loaded && !self.modules_loading && !self.error_mode {
                    self.begin_modules_loading(window, cx);
                }
                self.module_search_input.clone()
            }
        };
        let handle = input.read(cx).handle();
        window.focus(&handle, cx);
        cx.notify();
    }

    fn open_dialog(&mut self, dialog: Dialog, window: &mut Window, cx: &mut Context<Self>) {
        self.dropdown = None;
        self.dialog = Some(dialog);
        let focus = self.dialog_focus.clone();
        window.focus(&focus, cx);
        cx.notify();
    }

    fn close_dialog(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        self.dialog = None;
        self.editing_role = None;
        let focus = self.focus_handle.clone();
        window.focus(&focus, cx);
        cx.notify();
    }

    fn open_role_dialog(&mut self, idx: usize, window: &mut Window, cx: &mut Context<Self>) {
        let role = &self.booster_roles[idx];
        let kind_idx = if role.kind == "color" { 1 } else { 0 };
        let name = role.name.clone();
        self.editing_role = Some(EditRoleForm {
            name: name.clone(),
            active: role.active,
            kind_idx,
        });
        self.edit_role_input.update(cx, |input, cx| {
            input.set_content_silent(cx, name);
        });
        self.open_dialog(Dialog::EditRole(idx), window, cx);
    }

    fn save_editing_role(&mut self, window: &mut Window, cx: &mut Context<Self>) {
        if let (Some(Dialog::EditRole(idx)), Some(form)) = (self.dialog, self.editing_role.clone()) {
            if let Some(role) = self.booster_roles.get_mut(idx) {
                role.name = form.name.clone();
                role.active = form.active;
                role.kind = if form.kind_idx == 1 { "color".into() } else { "tier".into() };
                role.note = if role.kind == "color" {
                    "Farbrolle für aktive Booster".into()
                } else {
                    format!("{} aktive Boosts benötigt", role.requirement)
                };
                let msg = format!("Rolle „{}“ gespeichert (synthetisch)", role.name);
                self.close_dialog(window, cx);
                self.push_toast(msg, Tone::Success, window, cx);
            }
        }
    }

    fn filtered_module_indices(&self) -> Vec<usize> {
        let q = self.module_search.trim().to_lowercase();
        let category = self.data.categories.get(self.module_category).cloned().unwrap_or_else(|| "Alle".into());
        let status_filter = match self.module_status {
            1 => Some("ready"),
            2 => Some("running"),
            3 => Some("attention"),
            4 => Some("blocked"),
            5 => Some("disabled"),
            _ => None,
        };
        self.data
            .modules
            .iter()
            .enumerate()
            .filter(|(i, m)| {
                if category != "Alle" && m.category != category {
                    return false;
                }
                if let Some(status) = status_filter {
                    if m.status != status {
                        return false;
                    }
                }
                if !q.is_empty() {
                    let hay = format!("{} {} {} {}", m.title, m.id, m.category, m.description).to_lowercase();
                    if !hay.contains(&q) {
                        return false;
                    }
                }
                let _ = i;
                true
            })
            .map(|(i, _)| i)
            .collect()
    }

    fn filtered_booster_indices(&self) -> Vec<usize> {
        let q = self.booster_search.trim().to_lowercase();
        let kind = match self.booster_kind {
            1 => Some("tier"),
            2 => Some("color"),
            3 => Some("separator"),
            _ => None,
        };
        let mut indices: Vec<usize> = self
            .booster_roles
            .iter()
            .enumerate()
            .filter(|(_, r)| {
                if self.booster_active_only && !r.active {
                    return false;
                }
                if let Some(k) = kind {
                    if r.kind != k {
                        return false;
                    }
                }
                if !q.is_empty() {
                    let hay = format!("{} {} {}", r.name, r.kind, r.note).to_lowercase();
                    if !hay.contains(&q) {
                        return false;
                    }
                }
                true
            })
            .map(|(i, _)| i)
            .collect();
        indices.sort_by(|a, b| self.booster_roles[*b].position.cmp(&self.booster_roles[*a].position));
        indices
    }

    fn build_member_rows(&self) -> Vec<MemberRow> {
        let members = &self.data.members;
        let total = self.data.table_rows.max(members.len());
        let q = self.member_search.trim().to_lowercase();
        let role_filter = self.role_options.get(self.member_role).cloned().unwrap_or_else(|| "Alle Rollen".into());
        let mut rows: Vec<MemberRow> = Vec::with_capacity(total);
        for i in 0..total {
            let base: &Member = &members[i % members.len()];
            let cycle = i / members.len();
            let display_name = if cycle == 0 {
                base.display_name.clone()
            } else {
                format!("{} · Nachschub {}", base.display_name, cycle + 1)
            };
            let username = format!("synth_{:03}", i + 1);
            let level = ((base.level as usize + i * 3) % 99 + 1) as u32;
            let coins = ((base.coins as usize + i * 37) % 50_000) as u32;
            let joined_days_ago = base.joined_days_ago.saturating_add((i % 11) as u32);
            let row = MemberRow {
                index: i,
                id: base.id.clone(),
                username,
                display_name,
                roles: base.roles.clone(),
                boosts: base.boosts,
                coins,
                level,
                verified: base.verified,
                online: base.online,
                joined_days_ago,
                avatar_hue: base.avatar_hue,
            };
            if role_filter != "Alle Rollen" && !row.roles.iter().any(|r| r == &role_filter) {
                continue;
            }
            match self.member_status {
                1 if !row.online => continue,
                2 if row.online => continue,
                3 if !row.verified => continue,
                4 if row.boosts == 0 => continue,
                _ => {}
            }
            if !q.is_empty() {
                let hay = format!("{} {} {} {}", row.display_name, row.username, row.id, row.roles.join(" ")).to_lowercase();
                if !hay.contains(&q) {
                    continue;
                }
            }
            rows.push(row);
        }
        match self.member_sort {
            1 => rows.sort_by(|a, b| b.level.cmp(&a.level).then(a.index.cmp(&b.index))),
            2 => rows.sort_by(|a, b| b.coins.cmp(&a.coins).then(a.index.cmp(&b.index))),
            3 => rows.sort_by(|a, b| a.joined_days_ago.cmp(&b.joined_days_ago).then(a.index.cmp(&b.index))),
            _ => rows.sort_by(|a, b| a.display_name.to_lowercase().cmp(&b.display_name.to_lowercase())),
        }
        rows
    }

    fn selected_count(&self) -> usize {
        self.member_selected.iter().filter(|s| **s).count()
    }

    // -----------------------------------------------------------------------
    // Kleine Bausteine
    // -----------------------------------------------------------------------

    fn chip(&self, p: &Palette, label: &str, color: Rgba) -> gpui::Div {
        div()
            .flex()
            .items_center()
            .px(px(8.0 * self.scale))
            .py(px(2.0 * self.scale))
            .rounded_full()
            .bg(color.opacity(0.15))
            .border_1()
            .border_color(color.opacity(0.45))
            .text_size(px(10.5 * self.scale))
            .font_weight(FontWeight::SEMIBOLD)
            .text_color(color)
            .child(label.to_string())
    }

    fn button<F>(&self, p: &Palette, id: impl Into<ElementId>, label: impl Into<String>, kind: BtnKind, on_click: F) -> Stateful<gpui::Div>
    where
        F: Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    {
        let (bg, fg, border) = match kind {
            BtnKind::Primary => (p.accent(), rgb(0x07101f), p.accent()),
            BtnKind::Secondary => (p.panel_soft(), p.text(), p.border()),
            BtnKind::Danger => (p.danger(), rgb(0x1a0505), p.danger()),
            BtnKind::Ghost => (p.panel_soft().opacity(0.0), p.muted(), p.panel_soft().opacity(0.0)),
        };
        div()
            .id(id)
            .flex()
            .items_center()
            .justify_center()
            .gap(px(6.0 * self.scale))
            .px(px(12.0 * self.scale))
            .h(px(32.0 * self.scale))
            .rounded(px(8.0 * self.scale))
            .bg(bg)
            .text_color(fg)
            .border_1()
            .border_color(border)
            .text_size(px(12.5 * self.scale))
            .font_weight(FontWeight::SEMIBOLD)
            .cursor_pointer()
            .focusable()
            .tab_stop(true)
            .on_click(on_click)
            .child(label.into())
    }

    fn switch<F>(&self, p: &Palette, id: impl Into<ElementId>, on: bool, on_click: F) -> Stateful<gpui::Div>
    where
        F: Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    {
        let knob = 14.0 * self.scale;
        let width = 34.0 * self.scale;
        let height = 18.0 * self.scale;
        div()
            .id(id)
            .flex()
            .items_center()
            .w(px(width))
            .h(px(height))
            .rounded_full()
            .bg(if on { p.accent() } else { p.track() })
            .cursor_pointer()
            .focusable()
            .tab_stop(true)
            .on_click(on_click)
            .child(
                div()
                    .size(px(knob))
                    .rounded_full()
                    .bg(rgb(0xffffff))
                    .ml(px(if on { width - knob - 2.0 * self.scale } else { 2.0 * self.scale }))
                    .shadow_sm(),
            )
    }

    fn info_label(&self, p: &Palette, text: &str, tip: Option<&'static str>, key: &'static str, cx: &mut Context<Self>) -> gpui::Div {
        let mut row = div()
            .flex()
            .items_center()
            .gap(px(6.0 * self.scale))
            .text_size(px(12.0 * self.scale))
            .font_weight(FontWeight::SEMIBOLD)
            .text_color(p.muted())
            .child(text.to_string());
        if let Some(tip_text) = tip {
            let active = self.hover_tip == Some(key);
            row = row.child(
                div()
                    .id(format!("tip-trigger-{}", key))
                    .flex()
                    .items_center()
                    .justify_center()
                    .size(px(16.0 * self.scale))
                    .rounded_full()
                    .bg(if active { p.accent_soft(0.35) } else { p.panel_soft() })
                    .text_color(if active { p.accent() } else { p.muted() })
                    .text_size(px(10.0 * self.scale))
                    .cursor_pointer()
                    .child("i")
                    .on_hover(cx.listener(move |this, hovered, _window, cx| {
                        if *hovered {
                            this.hover_tip = Some(key);
                        } else if this.hover_tip == Some(key) {
                            this.hover_tip = None;
                        }
                        cx.notify();
                    })),
            );
        }
        row
    }

    fn tooltip_box(&self, p: &Palette, key: &'static str) -> gpui::Div {
        let text = match key {
            "brand_name" => "Der Anzeigename des Bots, wie er in Discord erscheint (maximal 32 Zeichen in Discord).",
            "brand_activity" => "Aktivitätstext unter dem Bot-Namen. Wird nur in dieser synthetischen Vorschau verwendet.",
            "brand_banner" => "Banner-Untertitel der Vorschau. Kein Upload, nur lokale Darstellung.",
            "brand_presence" => "Präsenzstatus: online, abwesend, nicht stören oder unsichtbar.",
            "brand_tags" => "Sichtbare Interessen-Tags im Profil. Mehrfachauswahl möglich.",
            _ => "",
        };
        div()
            .mt(px(4.0 * self.scale))
            .px(px(10.0 * self.scale))
            .py(px(6.0 * self.scale))
            .rounded(px(6.0 * self.scale))
            .bg(p.accent_soft(0.14))
            .border_1()
            .border_color(p.accent_soft(0.45))
            .text_size(px(11.0 * self.scale))
            .text_color(p.text())
            .child(text.to_string())
    }

    fn dropdown_control(
        &self,
        p: &Palette,
        id: &'static str,
        kind: DropdownKind,
        label: &str,
        value: &str,
        width: f32,
        options: Vec<(String, bool)>,
        on_select: impl Fn(&mut Self, usize, &mut Window, &mut Context<Self>) + 'static,
        cx: &mut Context<Self>,
    ) -> gpui::Div {
        let open = self.dropdown == Some(kind);
        let scale = self.scale;
        let on_select = std::rc::Rc::new(on_select);
        let menu = if open {
            let p2 = *p;
            let items: Vec<_> = options
                .into_iter()
                .enumerate()
                .map(|(i, (opt_label, selected))| {
                    let on_select = on_select.clone();
                    div()
                        .id(format!("dd-opt-{}-{}", id, i))
                        .flex()
                        .items_center()
                        .justify_between()
                        .px(px(10.0 * scale))
                        .py(px(7.0 * scale))
                        .rounded(px(6.0 * scale))
                        .bg(if selected { p2.accent_soft(0.22) } else { p2.panel().opacity(0.0) })
                        .text_color(if selected { p2.accent() } else { p2.text() })
                        .text_size(px(12.0 * scale))
                        .cursor_pointer()
                        .hover(|s| s.bg(p2.accent_soft(0.14)))
                        .child(opt_label)
                        .when(selected, |el| el.child("✓"))
                        .on_click(cx.listener(move |this, _, window, cx| {
                            on_select(this, i, window, cx);
                            this.dropdown = None;
                            cx.notify();
                        }))
                })
                .collect();
            Some(
                deferred(
                    anchored()
                        .anchor(Anchor::TopLeft)
                        .offset(point(px(0.0), px(38.0 * scale)))
                        .snap_to_window_with_margin(px(8.0))
                        .child(
                            div()
                                .id(format!("dd-menu-{}", id))
                                .occlude()
                                .flex()
                                .flex_col()
                                .gap(px(2.0 * scale))
                                .p(px(4.0 * scale))
                                .w(px(width.max(200.0)))
                                .rounded(px(10.0 * scale))
                                .bg(p.panel())
                                .border_1()
                                .border_color(p.border())
                                .shadow_lg()
                                .children(items)
                                .on_mouse_down_out(cx.listener(|this, _, _, cx| {
                                    this.dropdown = None;
                                    cx.notify();
                                })),
                        ),
                )
                .priority(5),
            )
        } else {
            None
        };

        div()
            .flex()
            .flex_col()
            .w(px(width))
            .child(
                div()
                    .text_size(px(10.5 * scale))
                    .font_weight(FontWeight::SEMIBOLD)
                    .text_color(p.muted())
                    .mb(px(4.0 * scale))
                    .child(label.to_string()),
            )
            .child(
                div()
                    .id(format!("dd-btn-{}", id))
                    .flex()
                    .items_center()
                    .justify_between()
                    .h(px(34.0 * scale))
                    .px(px(10.0 * scale))
                    .rounded(px(8.0 * scale))
                    .bg(p.input_bg())
                    .border_1()
                    .border_color(if open { p.accent() } else { p.border() })
                    .text_size(px(12.0 * scale))
                    .text_color(p.text())
                    .cursor_pointer()
                    .focusable()
                    .tab_stop(true)
                    .on_click(cx.listener(move |this, _, _, cx| {
                        this.dropdown = if this.dropdown == Some(kind) { None } else { Some(kind) };
                        cx.notify();
                    }))
                    .child(div().flex().items_center().gap(px(6.0 * scale)).child("▾").child(value.to_string()))
                    .children(menu),
            )
    }

    fn search_box(&self, p: &Palette, input: gpui::Entity<TextInput>, width: f32) -> gpui::Div {
        div()
            .flex()
            .items_center()
            .w(px(width))
            .h(px(34.0 * self.scale))
            .rounded(px(8.0 * self.scale))
            .bg(p.input_bg())
            .border_1()
            .border_color(p.border())
            .overflow_hidden()
            .child(div().pl(px(10.0 * self.scale)).text_color(p.muted()).child("⌕"))
            .child(div().flex_1().min_w(px(0.0)).child(input))
    }

    // -----------------------------------------------------------------------
    // Starfield
    // -----------------------------------------------------------------------

    fn render_starfield(&self, p: &Palette) -> gpui::Div {
        let phase = self.anim_phase;
        let animations = self.animations;
        let scale = self.scale;
        let base = p.star_base();
        let accent = p.accent_hex;
        let star_alpha = if p.dark { 1.0 } else { 0.5 };
        div()
            .absolute()
            .top(px(0.0))
            .left(px(0.0))
            .size_full()
            .overflow_hidden()
            .child(canvas(
                |_, _, _| {},
                move |bounds, _, window, _| {
                    let w = bounds.size.width.as_f32();
                    let h = bounds.size.height.as_f32();
                    let ox = bounds.origin.x.as_f32();
                    let oy = bounds.origin.y.as_f32();
                    if w <= 0.0 || h <= 0.0 {
                        return;
                    }
                    let mut seed: u64 = 0x9e37_79b9_7f4a_7c15;
                    let mut next = move || {
                        seed ^= seed << 13;
                        seed ^= seed >> 7;
                        seed ^= seed << 17;
                        ((seed >> 11) as f64) / ((1u64 << 53) as f64)
                    };
                    let t = phase.max(0.0);
                    for i in 0..120 {
                        let bx = next() as f32;
                        let by = next() as f32;
                        let s0 = 0.7 + next() as f32 * 2.0;
                        let speed = 0.35 + next() as f32 * 1.5;
                        let base_alpha = 0.18 + next() as f32 * 0.55;
                        let drift = 1.5 + next() as f32 * 9.0;
                        let x = ((bx + (t * drift / w.max(1.0))) % 1.0) * w;
                        let y = by * h;
                        let twinkle = if animations {
                            0.55 + 0.45 * (t * speed + i as f32 * 1.7).sin()
                        } else {
                            0.72
                        };
                        let alpha = (base_alpha * twinkle).clamp(0.06, 0.9) * star_alpha;
                        let s = (s0 * scale).max(1.0);
                        window.paint_quad(fill(
                            Bounds::new(point(px(ox + x), px(oy + y)), size(px(s), px(s))),
                            rgb(base).opacity(alpha),
                        ));
                    }
                    if animations {
                        let cyc = (t % 7.0) / 7.0;
                        if cyc < 0.16 {
                            let k = cyc / 0.16;
                            let sx = w * (0.18 + 0.68 * k);
                            let sy = h * (0.06 + 0.30 * k);
                            for j in 0..8 {
                                let off = j as f32 * 2.4 * scale;
                                let a = ((1.0 - j as f32 / 8.0) * 0.5 * (1.0 - k)).max(0.0);
                                window.paint_quad(fill(
                                    Bounds::new(
                                        point(px(ox + sx - off), px(oy + sy - off * 0.45)),
                                        size(px(2.4 * scale), px(2.4 * scale)),
                                    ),
                                    rgb(accent).opacity(a),
                                ));
                            }
                        }
                    }
                },
            ).size_full())
    }

    // -----------------------------------------------------------------------
    // Rahmen: Titelleiste, Seitenleiste, Kopfzeile
    // -----------------------------------------------------------------------

    fn render_titlebar(&self, p: &Palette, cx: &mut Context<Self>) -> gpui::Div {
        let s = self.scale;
        let theme_label = if self.dark { "Hell" } else { "Dunkel" };
        div()
            .flex()
            .items_center()
            .h(px(TITLEBAR_H * s))
            .w_full()
            .flex_shrink_0()
            .bg(p.panel().opacity(if p.dark { 0.92 } else { 1.0 }))
            .border_b_1()
            .border_color(p.border())
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap(px(10.0 * s))
                    .pl(px(12.0 * s))
                    .h_full()
                    .flex_1()
                    .min_w(px(0.0))
                    .window_control_area(WindowControlArea::Drag)
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_center()
                            .size(px(22.0 * s))
                            .rounded(px(6.0 * s))
                            .bg(p.accent())
                            .text_color(rgb(0x07101f))
                            .text_size(px(11.0 * s))
                            .font_weight(FontWeight::BOLD)
                            .child("FH"),
                    )
                    .child(
                        div()
                            .text_size(px(12.0 * s))
                            .font_weight(FontWeight::BOLD)
                            .text_color(p.text())
                            .child("FALLEN HEAVEN CONTROL CENTER 5.0"),
                    )
                    .child(self.chip(p, "GPUI 0.3.0 · Prototyp", p.muted()))
                    .child(self.chip(p, "Synthetische Daten", p.info())),
            )
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap(px(8.0 * s))
                    .pr(px(8.0 * s))
                    .child(
                        self.button(
                            p,
                            "title-theme",
                            format!("Theme: {}", theme_label),
                            BtnKind::Secondary,
                            cx.listener(|this, _, _window, cx| {
                                this.dark = !this.dark;
                                cx.notify();
                            }),
                        )
                        .h(px(26.0 * s)),
                    )
                    .child(
                        div()
                            .id("win-min")
                            .flex()
                            .items_center()
                            .justify_center()
                            .w(px(38.0 * s))
                            .h(px(28.0 * s))
                            .rounded(px(6.0 * s))
                            .text_color(p.muted())
                            .cursor_pointer()
                            .window_control_area(WindowControlArea::Min)
                            .on_click(cx.listener(|_this, _, window, _cx| window.minimize_window()))
                            .child("—"),
                    )
                    .child(
                        div()
                            .id("win-max")
                            .flex()
                            .items_center()
                            .justify_center()
                            .w(px(38.0 * s))
                            .h(px(28.0 * s))
                            .rounded(px(6.0 * s))
                            .text_color(p.muted())
                            .cursor_pointer()
                            .window_control_area(WindowControlArea::Max)
                            .on_click(cx.listener(|_this, _, window, _cx| window.zoom_window()))
                            .child("□"),
                    )
                    .child(
                        div()
                            .id("win-close")
                            .flex()
                            .items_center()
                            .justify_center()
                            .w(px(38.0 * s))
                            .h(px(28.0 * s))
                            .rounded(px(6.0 * s))
                            .text_color(p.muted())
                            .cursor_pointer()
                            .window_control_area(WindowControlArea::Close)
                            .on_click(cx.listener(|_this, _, window, _cx| window.remove_window()))
                            .child("✕"),
                    ),
            )
    }

    fn render_sidebar(&self, p: &Palette, cx: &mut Context<Self>) -> gpui::Div {
        let s = self.scale;
        let nav_items = self
            .data
            .navigation
            .iter()
            .enumerate()
            .map(|(i, item)| {
                let active = self.view.index() == i;
                let view = View::all()[i];
                let label = item.label.clone();
                let icon = item.icon.clone();
                let shortcut = format!("Strg+{}", i + 1);
                div()
                    .id(("nav", i))
                    .flex()
                    .items_center()
                    .gap(px(10.0 * s))
                    .h(px(38.0 * s))
                    .px(px(10.0 * s))
                    .rounded(px(9.0 * s))
                    .bg(if active { p.accent_soft(0.18) } else { p.panel().opacity(0.0) })
                    .border_1()
                    .border_color(if active { p.accent_soft(0.5) } else { p.border().opacity(0.0) })
                    .text_color(if active { p.text() } else { p.muted() })
                    .text_size(px(12.5 * s))
                    .font_weight(if active { FontWeight::SEMIBOLD } else { FontWeight::NORMAL })
                    .cursor_pointer()
                    .focusable()
                    .tab_stop(true)
                    .hover(|st| st.bg(p.accent_soft(0.10)))
                    .on_click(cx.listener(move |this, _, window, cx| {
                        this.set_view(view, window, cx);
                    }))
                    .on_key_down(cx.listener(move |this, ev: &gpui::KeyDownEvent, window, cx| {
                        match ev.keystroke.key.as_str() {
                            "enter" | "space" => this.set_view(view, window, cx),
                            "down" => {
                                let next = View::all()[(this.view.index() + 1) % 5];
                                this.set_view(next, window, cx);
                            }
                            "up" => {
                                let next = View::all()[(this.view.index() + 4) % 5];
                                this.set_view(next, window, cx);
                            }
                            _ => {}
                        }
                    }))
                    .child(
                        div()
                            .font_family("Segoe UI Symbol")
                            .text_color(if active { p.accent() } else { p.muted() })
                            .text_size(px(13.0 * s))
                            .child(icon),
                    )
                    .child(div().flex_1().child(label))
                    .child(
                        div()
                            .text_size(px(9.5 * s))
                            .text_color(p.muted().opacity(0.7))
                            .child(shortcut),
                    )
            })
            .collect::<Vec<_>>();

        let accents = self
            .data
            .accents
            .iter()
            .enumerate()
            .map(|(i, a)| {
                let selected = self.accent_idx == i;
                let color = rgb(parse_hex(&a.color));
                div()
                    .id(("accent", i))
                    .flex()
                    .items_center()
                    .justify_center()
                    .size(px(22.0 * s))
                    .rounded_full()
                    .bg(color)
                    .border_2()
                    .border_color(if selected { p.text() } else { p.border().opacity(0.0) })
                    .cursor_pointer()
                    .focusable()
                    .tab_stop(true)
                    .on_hover(cx.listener(move |this, hovered, _window, cx| {
                        if *hovered {
                            this.hover_tip = Some(match i {
                                0 => "Akzentfarbe: Aurora",
                                1 => "Akzentfarbe: Ember",
                                2 => "Akzentfarbe: Abyss",
                                3 => "Akzentfarbe: Rose",
                                _ => "Akzentfarbe: Gold",
                            });
                            cx.notify();
                        } else if this.hover_tip.map(|t| t.starts_with("Akzentfarbe")).unwrap_or(false) {
                            this.hover_tip = None;
                            cx.notify();
                        }
                    }))
                    .on_click(cx.listener(move |this, _, _window, cx| {
                        this.accent_idx = i;
                        cx.notify();
                    }))
            })
            .collect::<Vec<_>>();

        let active_accent_name = &self.data.accents[self.accent_idx.min(self.data.accents.len() - 1)].name;

        div()
            .flex()
            .flex_col()
            .w(px(SIDEBAR_W * s))
            .h_full()
            .flex_shrink_0()
            .bg(p.panel().opacity(if p.dark { 0.78 } else { 1.0 }))
            .border_r_1()
            .border_color(p.border())
            .p(px(12.0 * s))
            .gap(px(6.0 * s))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(2.0 * s))
                    .px(px(4.0 * s))
                    .pb(px(8.0 * s))
                    .child(
                        div()
                            .text_size(px(10.0 * s))
                            .font_weight(FontWeight::BOLD)
                            .text_color(p.accent())
                            .child("NAVIGATION"),
                    )
                    .child(
                        div()
                            .text_size(px(11.0 * s))
                            .text_color(p.muted())
                            .child("Synthetischer Vergleichsprototyp"),
                    ),
            )
            .children(nav_items)
            .child(div().flex_1().min_h(px(6.0)))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(8.0 * s))
                    .p(px(10.0 * s))
                    .rounded(px(10.0 * s))
                    .bg(p.panel_soft().opacity(if p.dark { 0.7 } else { 1.0 }))
                    .border_1()
                    .border_color(p.border())
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .child(
                                div()
                                    .text_size(px(10.5 * s))
                                    .font_weight(FontWeight::SEMIBOLD)
                                    .text_color(p.muted())
                                    .child("DARSTELLUNG"),
                            )
                            .child(
                                div()
                                    .text_size(px(10.0 * s))
                                    .text_color(p.muted())
                                    .child(format!("{} %", (self.scale * 100.0).round() as i32)),
                            ),
                    )
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .child(
                                div()
                                    .text_size(px(12.0 * s))
                                    .text_color(p.text())
                                    .child(if self.dark { "Dunkel" } else { "Hell" }),
                            )
                            .child(
                                self.button(
                                    p,
                                    "side-theme",
                                    if self.dark { "→ Hell" } else { "→ Dunkel" },
                                    BtnKind::Secondary,
                                    cx.listener(|this, _, _window, cx| {
                                        this.dark = !this.dark;
                                        cx.notify();
                                    }),
                                )
                                .h(px(26.0 * s)),
                            ),
                    )
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .gap(px(4.0 * s))
                            .child(
                                div()
                                    .text_size(px(10.5 * s))
                                    .font_weight(FontWeight::SEMIBOLD)
                                    .text_color(p.muted())
                                    .child(format!("AKZENTFARBE · {}", active_accent_name.to_uppercase())),
                            )
                            .child(div().flex().items_center().gap(px(8.0 * s)).children(accents))
                            .child(
                                div()
                                    .text_size(px(10.5 * s))
                                    .text_color(p.accent())
                                    .child(
                                        self.hover_tip
                                            .filter(|t| t.starts_with("Akzentfarbe"))
                                            .unwrap_or(if self.hover_tip.is_some() { "" } else { "Farbe wählen" }),
                                    ),
                            ),
                    )
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child("Animationen"))
                            .child(self.switch(
                                p,
                                "sw-animations",
                                self.animations,
                                cx.listener(|this, _, _window, cx| {
                                    this.animations = !this.animations;
                                    cx.notify();
                                }),
                            )),
                    )
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child("Fehler simulieren"))
                            .child(self.switch(
                                p,
                                "sw-error",
                                self.error_mode,
                                cx.listener(|this, _, window, cx| {
                                    this.toggle_error_mode(window, cx);
                                }),
                            )),
                    ),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(1.0 * s))
                    .px(px(4.0 * s))
                    .text_size(px(10.0 * s))
                    .text_color(p.muted().opacity(0.8))
                    .child("Prototyp v0.1.0 · GPUI 0.3.0")
                    .child(format!("Daten: {} · synthetisch", self.data.meta.version))
                    .child("Kein Netzwerk · keine Telemetrie"),
            )
    }

    fn render_header(&self, p: &Palette, cx: &mut Context<Self>) -> gpui::Div {
        let s = self.scale;
        let viewport_w = 1365.0;
        let _ = viewport_w;
        let mut right = div().flex().items_center().gap(px(8.0 * s));
        match self.view {
            View::Modules => {
                right = right
                    .child(self.search_box(p, self.module_search_input.clone(), 250.0 * s))
                    .child(self.dropdown_control(
                        p,
                        "dd-mcat",
                        DropdownKind::ModuleCategory,
                        "Kategorie",
                        &self.data.categories[self.module_category.min(self.data.categories.len() - 1)],
                        150.0 * s,
                        self.data
                            .categories
                            .iter()
                            .enumerate()
                            .map(|(i, c)| (c.clone(), i == self.module_category))
                            .collect(),
                        |this, i, _window, cx| {
                            this.module_category = i;
                            cx.notify();
                        },
                        cx,
                    ))
                    .child(self.dropdown_control(
                        p,
                        "dd-mstat",
                        DropdownKind::ModuleStatus,
                        "Status",
                        ["Alle", "Bereit", "Läuft", "Hinweis", "Blockiert", "Inaktiv"]
                            .get(self.module_status)
                            .unwrap_or(&"Alle"),
                        130.0 * s,
                        ["Alle", "Bereit", "Läuft", "Hinweis", "Blockiert", "Inaktiv"]
                            .iter()
                            .enumerate()
                            .map(|(i, c)| (c.to_string(), i == self.module_status))
                            .collect(),
                        |this, i, _window, cx| {
                            this.module_status = i;
                            cx.notify();
                        },
                        cx,
                    ));
            }
            View::Members => {
                right = right
                    .child(self.search_box(p, self.member_search_input.clone(), 230.0 * s))
                    .child(self.dropdown_control(
                        p,
                        "dd-mrole",
                        DropdownKind::MemberRole,
                        "Rolle",
                        self.role_options.get(self.member_role).map(|v| v.as_str()).unwrap_or("Alle Rollen"),
                        150.0 * s,
                        self.role_options
                            .iter()
                            .enumerate()
                            .map(|(i, r)| (r.clone(), i == self.member_role))
                            .collect(),
                        |this, i, _window, cx| {
                            this.member_role = i;
                            cx.notify();
                        },
                        cx,
                    ))
                    .child(self.dropdown_control(
                        p,
                        "dd-mstat",
                        DropdownKind::MemberStatus,
                        "Status",
                        ["Alle", "Online", "Offline", "Verifiziert", "Booster"]
                            .get(self.member_status)
                            .unwrap_or(&"Alle"),
                        130.0 * s,
                        ["Alle", "Online", "Offline", "Verifiziert", "Booster"]
                            .iter()
                            .enumerate()
                            .map(|(i, c)| (c.to_string(), i == self.member_status))
                            .collect(),
                        |this, i, _window, cx| {
                            this.member_status = i;
                            cx.notify();
                        },
                        cx,
                    ))
                    .child(self.dropdown_control(
                        p,
                        "dd-msort",
                        DropdownKind::MemberSort,
                        "Sortierung",
                        ["Name A–Z", "Level", "Coins", "Beitritt"]
                            .get(self.member_sort)
                            .unwrap_or(&"Name A–Z"),
                        130.0 * s,
                        ["Name A–Z", "Level", "Coins", "Beitritt"]
                            .iter()
                            .enumerate()
                            .map(|(i, c)| (c.to_string(), i == self.member_sort))
                            .collect(),
                        |this, i, _window, cx| {
                            this.member_sort = i;
                            cx.notify();
                        },
                        cx,
                    ));
            }
            View::Boosters => {
                right = right
                    .child(self.search_box(p, self.booster_search_input.clone(), 220.0 * s))
                    .child(self.dropdown_control(
                        p,
                        "dd-bkind",
                        DropdownKind::BoosterKind,
                        "Art",
                        ["Alle", "Staffelrollen", "Farbrollen", "Rollentrenner"]
                            .get(self.booster_kind)
                            .unwrap_or(&"Alle"),
                        160.0 * s,
                        ["Alle", "Staffelrollen", "Farbrollen", "Rollentrenner"]
                            .iter()
                            .enumerate()
                            .map(|(i, c)| (c.to_string(), i == self.booster_kind))
                            .collect(),
                        |this, i, _window, cx| {
                            this.booster_kind = i;
                            cx.notify();
                        },
                        cx,
                    ))
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap(px(8.0 * s))
                            .pt(px(14.0 * s))
                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child("Nur aktive"))
                            .child(self.switch(
                                p,
                                "sw-bactive",
                                self.booster_active_only,
                                cx.listener(|this, _, _window, cx| {
                                    this.booster_active_only = !this.booster_active_only;
                                    cx.notify();
                                }),
                            )),
                    );
            }
            View::Dashboard => {
                right = right.child(self.button(
                    p,
                    "hdr-quick",
                    "Schnellaktion",
                    BtnKind::Primary,
                    cx.listener(|this, _, window, cx| {
                        this.open_dialog(Dialog::QuickAction, window, cx);
                    }),
                ));
                right = right.child(self.button(
                    p,
                    "hdr-refresh",
                    "Aktualisieren",
                    BtnKind::Secondary,
                    cx.listener(|this, _, window, cx| {
                        this.push_toast("Synthetische Daten aktualisiert", Tone::Info, window, cx);
                    }),
                ));
            }
            View::Branding => {
                right = right.child(self.button(
                    p,
                    "hdr-reset",
                    "Zurücksetzen",
                    BtnKind::Secondary,
                    cx.listener(|this, _, window, cx| {
                        this.branding.name = this.data.bot_profile.name.clone();
                        this.branding.activity = this.data.bot_profile.activity.clone();
                        this.branding.presence_idx = 0;
                        this.branding.tags = vec![true; this.data.bot_profile.tags.len()];
                        this.branding_name_input.update(cx, |i, cx| i.set_content_silent(cx, this.data.bot_profile.name.clone()));
                        this.branding_activity_input.update(cx, |i, cx| i.set_content_silent(cx, this.data.bot_profile.activity.clone()));
                        this.push_toast("Formular zurückgesetzt", Tone::Info, window, cx);
                    }),
                ));
            }
        }

        div()
            .flex()
            .flex_wrap()
            .items_end()
            .justify_between()
            .gap(px(12.0 * s))
            .px(px(20.0 * s))
            .pt(px(16.0 * s))
            .pb(px(10.0 * s))
            .w_full()
            .flex_shrink_0()
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(2.0 * s))
                    .min_w(px(220.0 * s))
                    .child(
                        div()
                            .text_size(px(20.0 * s))
                            .font_weight(FontWeight::BOLD)
                            .text_color(p.text())
                            .child(self.view.title()),
                    )
                    .child(
                        div()
                            .text_size(px(11.0 * s))
                            .text_color(p.muted())
                            .child(self.view.subtitle()),
                    ),
            )
            .child(right.flex_wrap().justify_end())
    }

    // -----------------------------------------------------------------------
    // Ansichten
    // -----------------------------------------------------------------------

    fn render_dashboard(&self, p: &Palette, window: &mut Window, cx: &mut Context<Self>) -> gpui::AnyElement {
        let s = self.scale;
        let viewport_w = window.viewport_size().width.as_f32();
        let content_w = (viewport_w - SIDEBAR_W * s - 44.0 * s).max(320.0);
        let stats_cols = if content_w > 980.0 * s { 3 } else if content_w > 640.0 * s { 2 } else { 1 };
        let gap = 12.0 * s;
        let card_w = ((content_w - gap * (stats_cols as f32 - 1.0)) / stats_cols as f32).max(180.0);
        let mut stat_rows: Vec<gpui::Div> = Vec::new();
        for chunk in self.data.dashboard.stats.chunks(stats_cols) {
            let mut row = div().flex().gap(px(gap)).w_full();
            for stat in chunk {
                let tone = tone_of(&stat.tone);
                let color = tone_color(p, tone);
                row = row.child(
                    div()
                        .flex()
                        .flex_col()
                        .gap(px(4.0 * s))
                        .w(px(card_w))
                        .p(px(14.0 * s))
                        .rounded(px(12.0 * s))
                        .bg(p.panel().opacity(if p.dark { 0.86 } else { 1.0 }))
                        .border_1()
                        .border_color(p.border())
                        .overflow_hidden()
                        .child(
                            div()
                                .flex()
                                .items_center()
                                .justify_between()
                                .child(div().text_size(px(11.0 * s)).text_color(p.muted()).child(stat.label.clone()))
                                .child(div().w(px(26.0 * s)).h(px(3.0 * s)).rounded_full().bg(color)),
                        )
                        .child(
                            div()
                                .text_size(px(26.0 * s))
                                .font_weight(FontWeight::BOLD)
                                .text_color(p.text())
                                .child(stat.value.clone()),
                        )
                        .child(
                            div()
                                .text_size(px(10.5 * s))
                                .text_color(color)
                                .child(stat.delta.clone()),
                        ),
                );
            }
            stat_rows.push(row);
        }

        let health_rows = self
            .data
            .dashboard
            .health
            .iter()
            .map(|h| {
                let color = tone_color(p, tone_of(&h.tone));
                div()
                    .flex()
                    .items_center()
                    .justify_between()
                    .gap(px(10.0 * s))
                    .py(px(7.0 * s))
                    .border_b_1()
                    .border_color(p.border().opacity(0.6))
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap(px(8.0 * s))
                            .child(div().size(px(8.0 * s)).rounded_full().bg(color))
                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child(h.label.clone())),
                    )
                    .child(
                        div()
                            .text_size(px(11.0 * s))
                            .text_color(color)
                            .child(h.value.clone()),
                    )
            })
            .collect::<Vec<_>>();

        let max_messages = self.data.activity.iter().map(|a| a.messages).max().unwrap_or(1).max(1);
        let bar_w = ((content_w * 0.48 - 24.0 * s) / 24.0).clamp(5.0, 18.0 * s);
        let bars = self
            .data
            .activity
            .iter()
            .enumerate()
            .map(|(i, a)| {
                let h = 8.0 * s + (a.messages as f32 / max_messages as f32) * 108.0 * s;
                let is_now = i == self.data.activity.len().saturating_sub(1);
                div()
                    .flex()
                    .flex_col()
                    .items_center()
                    .gap(px(4.0 * s))
                    .child(
                        div()
                            .w(px(bar_w))
                            .h(px(h))
                            .rounded(px(3.0 * s))
                            .bg(if is_now { p.accent() } else { p.accent().opacity(0.62) }),
                    )
                    .child(
                        div()
                            .text_size(px(9.0 * s))
                            .text_color(p.muted().opacity(0.8))
                            .child(if i % 6 == 0 || is_now { format!("{}", a.hour) } else { String::new() }),
                    )
            })
            .collect::<Vec<_>>();

        let events = self
            .data
            .events
            .iter()
            .map(|e| {
                let color = tone_color(p, tone_of(&e.tone));
                div()
                    .flex()
                    .items_start()
                    .gap(px(8.0 * s))
                    .py(px(6.0 * s))
                    .border_b_1()
                    .border_color(p.border().opacity(0.55))
                    .child(
                        div()
                            .mt(px(4.0 * s))
                            .size(px(7.0 * s))
                            .rounded_full()
                            .bg(color),
                    )
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .gap(px(1.0 * s))
                            .min_w(px(0.0))
                            .child(
                                div()
                                    .flex()
                                    .items_center()
                                    .gap(px(6.0 * s))
                                    .child(div().text_size(px(10.0 * s)).text_color(p.muted()).child(e.time.clone()))
                                    .child(self.chip(p, &e.kind.to_uppercase(), color)),
                            )
                            .child(div().text_size(px(11.5 * s)).text_color(p.text()).child(e.text.clone())),
                    )
            })
            .collect::<Vec<_>>();

        div()
            .id("dashboard-scroll")
            .flex()
            .flex_col()
            .flex_1()
            .min_h(px(0.0))
            .overflow_y_scroll()
            .px(px(20.0 * s))
            .pb(px(20.0 * s))
            .gap(px(12.0 * s))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(2.0 * s))
                    .child(
                        div()
                            .text_size(px(14.0 * s))
                            .font_weight(FontWeight::SEMIBOLD)
                            .text_color(p.text())
                            .child(self.data.dashboard.greeting.clone()),
                    )
                    .child(
                        div()
                            .text_size(px(11.0 * s))
                            .text_color(p.muted())
                            .child(self.data.dashboard.subtitle.clone()),
                    ),
            )
            .children(stat_rows)
            .child(
                div()
                    .flex()
                    .flex_wrap()
                    .gap(px(gap))
                    .items_start()
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .gap(px(10.0 * s))
                            .flex_1()
                            .min_w(px(320.0 * s))
                            .p(px(14.0 * s))
                            .rounded(px(12.0 * s))
                            .bg(p.panel().opacity(if p.dark { 0.86 } else { 1.0 }))
                            .border_1()
                            .border_color(p.border())
                            .child(
                                div()
                                    .flex()
                                    .items_center()
                                    .justify_between()
                                    .child(
                                        div()
                                            .text_size(px(12.0 * s))
                                            .font_weight(FontWeight::SEMIBOLD)
                                            .text_color(p.text())
                                            .child("Aktivität · letzte 24 Stunden"),
                                    )
                                    .child(self.chip(p, "Nachrichten pro Stunde", p.accent())),
                            )
                            .child(
                                div()
                                    .flex()
                                    .items_end()
                                    .gap(px(4.0 * s))
                                    .h(px(140.0 * s))
                                    .children(bars),
                            ),
                    )
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .gap(px(6.0 * s))
                            .flex_1()
                            .min_w(px(260.0 * s))
                            .p(px(14.0 * s))
                            .rounded(px(12.0 * s))
                            .bg(p.panel().opacity(if p.dark { 0.86 } else { 1.0 }))
                            .border_1()
                            .border_color(p.border())
                            .child(
                                div()
                                    .text_size(px(12.0 * s))
                                    .font_weight(FontWeight::SEMIBOLD)
                                    .text_color(p.text())
                                    .child("Gesundheit & Status"),
                            )
                            .children(health_rows)
                            .child(
                                div()
                                    .pt(px(6.0 * s))
                                    .text_size(px(12.0 * s))
                                    .font_weight(FontWeight::SEMIBOLD)
                                    .text_color(p.text())
                                    .child("Letzte Ereignisse"),
                            )
                            .children(events),
                    ),
            )
            .into_any_element()
    }

    fn render_modules(&self, p: &Palette, window: &mut Window, cx: &mut Context<Self>) -> gpui::AnyElement {
        let s = self.scale;
        if self.error_mode {
            return div()
                .flex()
                .flex_col()
                .flex_1()
                .min_h(px(0.0))
                .items_center()
                .justify_center()
                .gap(px(10.0 * s))
                .px(px(20.0 * s))
                .child(
                    div()
                        .flex()
                        .flex_col()
                        .gap(px(8.0 * s))
                        .items_center()
                        .p(px(26.0 * s))
                        .rounded(px(14.0 * s))
                        .bg(p.panel())
                        .border_1()
                        .border_color(p.danger().opacity(0.6))
                        .child(div().text_size(px(28.0 * s)).text_color(p.danger()).child("!"))
                        .child(
                            div()
                                .text_size(px(15.0 * s))
                                .font_weight(FontWeight::SEMIBOLD)
                                .text_color(p.text())
                                .child("Der Modulkatalog konnte nicht geladen werden."),
                        )
                        .child(
                            div()
                                .text_size(px(11.5 * s))
                                .text_color(p.muted())
                                .child("Simulierter Fehlerzustand (Testdaten). Die Oberfläche bleibt bedienbar."),
                        )
                        .child(
                            self.button(
                                p,
                                "mod-retry",
                                "Erneut versuchen",
                                BtnKind::Primary,
                                cx.listener(|this, _, window, cx| {
                                    this.error_mode = false;
                                    this.begin_modules_loading(window, cx);
                                    cx.notify();
                                }),
                            )
                            .mt(px(6.0 * s)),
                        ),
                )
                .into_any_element();
        }
        if self.modules_loading || !self.modules_loaded {
            let skeletons = (0..6).map(|i| {
                let pulse = if self.animations { 0.55 + 0.35 * ((self.anim_phase * 3.0 + i as f32 * 0.6).sin()) } else { 0.7 };
                div()
                    .flex()
                    .flex_col()
                    .gap(px(8.0 * s))
                    .w(px(300.0 * s))
                    .h(px(120.0 * s))
                    .p(px(14.0 * s))
                    .rounded(px(12.0 * s))
                    .bg(p.panel().opacity(pulse))
                    .border_1()
                    .border_color(p.border())
                    .child(div().w(px(120.0 * s)).h(px(10.0 * s)).rounded(px(4.0 * s)).bg(p.track()))
                    .child(div().w_full().h(px(10.0 * s)).rounded(px(4.0 * s)).bg(p.track()))
                    .child(div().w(px(180.0 * s)).h(px(10.0 * s)).rounded(px(4.0 * s)).bg(p.track()))
            });
            return div()
                .flex()
                .flex_col()
                .flex_1()
                .gap(px(12.0 * s))
                .px(px(20.0 * s))
                .child(
                    div()
                        .text_size(px(12.0 * s))
                        .text_color(p.muted())
                        .child("Modulkatalog wird geladen …"),
                )
                .child(div().flex().flex_wrap().gap(px(12.0 * s)).children(skeletons))
                .into_any_element();
        }

        let indices = self.filtered_module_indices();
        let viewport_w = window.viewport_size().width.as_f32();
        let content_w = (viewport_w - SIDEBAR_W * s - 44.0 * s).max(300.0);
        let gap = 12.0 * s;
        let cols = if content_w > 1080.0 * s { 3 } else if content_w > 700.0 * s { 2 } else { 1 };
        let card_w = ((content_w - gap * (cols as f32 - 1.0)) / cols as f32).max(240.0);

        let mut rows: Vec<gpui::Div> = Vec::new();
        for chunk in indices.chunks(cols) {
            let mut row = div().flex().gap(px(gap)).w_full();
            for idx in chunk {
                let m = &self.data.modules[*idx];
                let enabled = self.module_enabled.get(*idx).copied().unwrap_or(false);
                let tone = tone_of(&m.status);
                let color = tone_color(p, tone);
                let title = m.title.clone();
                let desc = m.description.clone();
                let category = m.category.clone();
                let icon = m.icon.clone();
                let fields = m.fields;
                let idx2 = *idx;
                row = row.child(
                    div()
                        .id(("module-card", *idx))
                        .flex()
                        .flex_col()
                        .gap(px(7.0 * s))
                        .w(px(card_w))
                        .min_h(px(134.0 * s))
                        .p(px(14.0 * s))
                        .rounded(px(12.0 * s))
                        .bg(p.panel().opacity(if p.dark { 0.88 } else { 1.0 }))
                        .border_1()
                        .border_color(if enabled { p.border() } else { p.border().opacity(0.5) })
                        .cursor_pointer()
                        .hover(|st| st.border_color(p.accent_soft(0.7)).bg(p.panel_soft()))
                        .on_click(cx.listener(move |this, _, window, cx| {
                            this.open_dialog(Dialog::ModuleDetail(idx2), window, cx);
                        }))
                        .child(
                            div()
                                .flex()
                                .items_center()
                                .justify_between()
                                .child(
                                    div()
                                        .flex()
                                        .items_center()
                                        .gap(px(8.0 * s))
                                        .child(
                                            div()
                                                .flex()
                                                .items_center()
                                                .justify_center()
                                                .size(px(28.0 * s))
                                                .rounded(px(8.0 * s))
                                                .bg(p.accent_soft(0.16))
                                                .text_color(p.accent())
                                                .font_family("Segoe UI Symbol")
                                                .text_size(px(13.0 * s))
                                                .child(icon),
                                        )
                                        .child(self.chip(p, &category, p.accent())),
                                )
                                .child(self.chip(p, status_label(&m.status), color)),
                        )
                        .child(
                            div()
                                .text_size(px(13.5 * s))
                                .font_weight(FontWeight::SEMIBOLD)
                                .text_color(if enabled { p.text() } else { p.muted() })
                                .child(title),
                        )
                        .child(
                            div()
                                .text_size(px(11.0 * s))
                                .text_color(p.muted())
                                .line_height(px(15.0 * s))
                                .child(desc),
                        )
                        .child(
                            div()
                                .flex()
                                .items_center()
                                .justify_between()
                                .mt_auto()
                                .child(
                                    div()
                                        .text_size(px(10.0 * s))
                                        .text_color(p.muted())
                                        .child(format!("{} Felder · {}", fields, m.id)),
                                )
                                .child(
                                    div()
                                        .flex()
                                        .items_center()
                                        .gap(px(6.0 * s))
                                        .child(
                                            div()
                                                .text_size(px(10.0 * s))
                                                .text_color(p.muted())
                                                .child(if enabled { "Aktiv" } else { "Inaktiv" }),
                                        )
                                        .child(self.switch(
                                            p,
                                            ("mod-sw", *idx),
                                            enabled,
                                            cx.listener(move |this, _, window, cx| {
                                                if let Some(v) = this.module_enabled.get_mut(idx2) {
                                                    *v = !*v;
                                                    let name = this.data.modules[idx2].title.clone();
                                                    let on = *v;
                                                    this.push_toast(
                                                        format!("Modul „{}“ {}", name, if on { "aktiviert" } else { "deaktiviert" }),
                                                        if on { Tone::Success } else { Tone::Warning },
                                                        window,
                                                        cx,
                                                    );
                                                }
                                                cx.notify();
                                            }),
                                        )),
                                ),
                        ),
                );
            }
            rows.push(row);
        }

        div()
            .id("modules-scroll")
            .flex()
            .flex_col()
            .flex_1()
            .min_h(px(0.0))
            .overflow_y_scroll()
            .px(px(20.0 * s))
            .pb(px(20.0 * s))
            .gap(px(12.0 * s))
            .child(
                div()
                    .flex()
                    .items_center()
                    .justify_between()
                    .child(
                        div()
                            .text_size(px(11.5 * s))
                            .text_color(p.muted())
                            .child(format!(
                                "{} von {} Modulen sichtbar · {} aktiviert",
                                indices.len(),
                                self.data.modules.len(),
                                self.module_enabled.iter().filter(|v| **v).count()
                            )),
                    )
                    .child(
                        div()
                            .text_size(px(10.5 * s))
                            .text_color(p.muted())
                            .child("Klick auf eine Karte öffnet die Details · Schalter wirkt sofort"),
                    ),
            )
            .children(rows)
            .into_any_element()
    }

    fn render_boosters(&self, p: &Palette, cx: &mut Context<Self>) -> gpui::AnyElement {
        let s = self.scale;
        let indices = self.filtered_booster_indices();
        let header = div()
            .flex()
            .items_center()
            .gap(px(10.0 * s))
            .px(px(12.0 * s))
            .h(px(36.0 * s))
            .rounded_t(px(10.0 * s))
            .bg(p.table_head())
            .border_b_1()
            .border_color(p.border())
            .text_size(px(10.5 * s))
            .font_weight(FontWeight::SEMIBOLD)
            .text_color(p.muted())
            .child(div().w(px(26.0 * s)).child(""))
            .child(div().flex_1().child("ROLLE"))
            .child(div().w(px(110.0 * s)).child("ART"))
            .child(div().w(px(60.0 * s)).child("STUFE"))
            .child(div().w(px(80.0 * s)).child("BENÖTIGT"))
            .child(div().w(px(70.0 * s)).child("INHABER"))
            .child(div().w(px(60.0 * s)).text_right().child("POSITION"))
            .child(div().w(px(78.0 * s)).text_right().child("AKTIV"))
            .child(div().w(px(96.0 * s)).text_right().child("AKTION"));

        let rows = indices
            .iter()
            .map(|idx| {
                let r = &self.booster_roles[*idx];
                let color = rgb(parse_hex(&r.color));
                let idx2 = *idx;
                let is_sep = r.separator;
                let kind_label = match r.kind.as_str() {
                    "tier" => "Staffelrolle",
                    "color" => "Farbrolle",
                    "separator" => "Rollentrenner",
                    _ => "Rolle",
                };
                let row = div()
                    .id(("booster-row", *idx))
                    .flex()
                    .items_center()
                    .gap(px(10.0 * s))
                    .px(px(12.0 * s))
                    .h(px(42.0 * s))
                    .border_b_1()
                    .border_color(p.border().opacity(0.55))
                    .text_size(px(12.0 * s))
                    .text_color(p.text())
                    .when(is_sep, |el| el.bg(p.panel_soft().opacity(0.6)))
                    .child(
                        div()
                            .w(px(26.0 * s))
                            .flex()
                            .items_center()
                            .justify_center()
                            .child(if is_sep {
                                div().w(px(14.0 * s)).h(px(2.0 * s)).rounded_full().bg(p.muted())
                            } else {
                                div().size(px(14.0 * s)).rounded_full().bg(color)
                            }),
                    )
                    .child(
                        div()
                            .flex_1()
                            .min_w(px(0.0))
                            .flex()
                            .flex_col()
                            .child(
                                div()
                                    .font_weight(FontWeight::SEMIBOLD)
                                    .text_color(if is_sep { p.muted() } else if r.active { p.text() } else { p.muted() })
                                    .child(r.name.clone()),
                            )
                            .child(div().text_size(px(10.0 * s)).text_color(p.muted()).child(r.note.clone())),
                    )
                    .child(div().w(px(110.0 * s)).child(self.chip(p, kind_label, if is_sep { p.muted() } else { color })))
                    .child(div().w(px(60.0 * s)).text_color(p.muted()).child(if r.tier > 0 { format!("{}", r.tier) } else { "—".into() }))
                    .child(div().w(px(80.0 * s)).text_color(p.muted()).child(if r.requirement > 0 { format!("{} Boosts", r.requirement) } else { "—".into() }))
                    .child(div().w(px(70.0 * s)).text_color(p.muted()).child(format!("{}", r.holders)))
                    .child(div().w(px(60.0 * s)).text_right().text_color(p.muted()).child(format!("{}", r.position)))
                    .child(
                        div().w(px(78.0 * s)).flex().justify_end().child(if is_sep {
                            div().text_size(px(11.0 * s)).text_color(p.muted()).child("—").into_any_element()
                        } else {
                            self.switch(
                                p,
                                ("boost-sw", *idx),
                                r.active,
                                cx.listener(move |this, _, window, cx| {
                                    let mut msg = String::new();
                                    let mut now_active = false;
                                    if let Some(role) = this.booster_roles.get_mut(idx2) {
                                        role.active = !role.active;
                                        now_active = role.active;
                                        msg = format!(
                                            "Rolle „{}“ {}",
                                            role.name,
                                            if role.active { "aktiviert" } else { "deaktiviert" }
                                        );
                                    }
                                    if !msg.is_empty() {
                                        this.push_toast(msg, if now_active { Tone::Success } else { Tone::Warning }, window, cx);
                                    }
                                    cx.notify();
                                }),
                            )
                            .into_any_element()
                        }),
                    )
                    .child(
                        div().w(px(96.0 * s)).flex().justify_end().child(if is_sep {
                            div().text_size(px(11.0 * s)).text_color(p.muted()).child("nicht vergebbar").into_any_element()
                        } else {
                            self.button(
                                p,
                                ("boost-edit", *idx),
                                "Bearbeiten",
                                BtnKind::Secondary,
                                cx.listener(move |this, _, window, cx| {
                                    this.open_role_dialog(idx2, window, cx);
                                }),
                            )
                            .h(px(26.0 * s))
                            .into_any_element()
                        }),
                    );
                row
            })
            .collect::<Vec<_>>();

        div()
            .id("boosters-scroll")
            .flex()
            .flex_col()
            .flex_1()
            .min_h(px(0.0))
            .overflow_y_scroll()
            .px(px(20.0 * s))
            .pb(px(20.0 * s))
            .gap(px(10.0 * s))
            .child(
                div()
                    .text_size(px(11.5 * s))
                    .text_color(p.muted())
                    .child(format!(
                        "{} von {} Einträgen · 8 Staffelrollen, 6 Farbrollen, 2 Rollentrenner · aktive Boosts: 42",
                        indices.len(),
                        self.booster_roles.len()
                    )),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .w_full()
                    .rounded(px(10.0 * s))
                    .bg(p.panel().opacity(if p.dark { 0.9 } else { 1.0 }))
                    .border_1()
                    .border_color(p.border())
                    .overflow_hidden()
                    .child(header)
                    .child(div().flex().flex_col().children(rows)),
            )
            .into_any_element()
    }

    fn render_branding(&self, p: &Palette, cx: &mut Context<Self>) -> gpui::AnyElement {
        let s = self.scale;
        let profile = &self.data.bot_profile;
        let presence_labels = ["online", "abwesend", "nicht stören", "unsichtbar"];

        let tag_switches = profile
            .tags
            .iter()
            .enumerate()
            .map(|(i, tag)| {
                let on = self.branding.tags.get(i).copied().unwrap_or(false);
                div()
                    .flex()
                    .items_center()
                    .gap(px(8.0 * s))
                    .child(self.switch(
                        p,
                        ("tag-sw", i),
                        on,
                        cx.listener(move |this, _, _window, cx| {
                            if let Some(v) = this.branding.tags.get_mut(i) {
                                *v = !*v;
                            }
                            cx.notify();
                        }),
                    ))
                    .child(div().text_size(px(12.0 * s)).text_color(p.text()).child(tag.clone()))
            })
            .collect::<Vec<_>>();

        let field = |label: &'static str,
                     key: &'static str,
                     tip: Option<&'static str>,
                     input: gpui::Entity<TextInput>,
                     this: &Self,
                     p: &Palette,
                     cx: &mut Context<Self>| {
            let mut col = div()
                .flex()
                .flex_col()
                .gap(px(4.0 * s))
                .child(this.info_label(p, label, tip, key, cx))
                .child(
                    div()
                        .flex()
                        .items_center()
                        .w_full()
                        .h(px(34.0 * s))
                        .rounded(px(8.0 * s))
                        .bg(p.input_bg())
                        .border_1()
                        .border_color(if this.hover_tip == Some(key) { p.accent() } else { p.border() })
                        .overflow_hidden()
                        .child(input),
                );
            if this.hover_tip == Some(key) {
                col = col.child(this.tooltip_box(p, key));
            }
            col
        };

        let preview_tags = profile
            .tags
            .iter()
            .enumerate()
            .filter(|(i, _)| self.branding.tags.get(*i).copied().unwrap_or(false))
            .map(|(_, tag)| self.chip(p, tag, p.accent()))
            .collect::<Vec<_>>();

        let accent_swatches = self
            .data
            .accents
            .iter()
            .enumerate()
            .map(|(i, a)| {
                let selected = self.accent_idx == i;
                let color = rgb(parse_hex(&a.color));
                div()
                    .id(("brand-accent", i))
                    .flex()
                    .items_center()
                    .gap(px(6.0 * s))
                    .px(px(8.0 * s))
                    .h(px(28.0 * s))
                    .rounded(px(8.0 * s))
                    .bg(if selected { p.accent_soft(0.18) } else { p.panel_soft() })
                    .border_1()
                    .border_color(if selected { p.accent() } else { p.border() })
                    .cursor_pointer()
                    .on_click(cx.listener(move |this, _, _window, cx| {
                        this.accent_idx = i;
                        cx.notify();
                    }))
                    .child(div().size(px(12.0 * s)).rounded_full().bg(color))
                    .child(div().text_size(px(11.0 * s)).text_color(if selected { p.text() } else { p.muted() }).child(a.name.clone()))
            })
            .collect::<Vec<_>>();

        let left = div()
            .flex()
            .flex_col()
            .gap(px(10.0 * s))
            .flex_1()
            .min_w(px(280.0 * s))
            .child(
                div()
                    .text_size(px(11.0 * s))
                    .font_weight(FontWeight::SEMIBOLD)
                    .text_color(p.muted())
                    .child("VORSCHAU · SYNTHETISCH"),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .rounded(px(14.0 * s))
                    .bg(p.panel().opacity(if p.dark { 0.9 } else { 1.0 }))
                    .border_1()
                    .border_color(p.border())
                    .overflow_hidden()
                    .child(
                        div()
                            .relative()
                            .h(px(124.0 * s))
                            .w_full()
                            .bg(p.accent_soft(0.28))
                            .flex()
                            .items_center()
                            .justify_center()
                            .overflow_hidden()
                            .child(
                                div()
                                    .absolute()
                                    .top(px(-40.0 * s))
                                    .left(px(-20.0 * s))
                                    .size(px(170.0 * s))
                                    .rounded_full()
                                    .bg(p.glow().opacity(0.35)),
                            )
                            .child(
                                div()
                                    .absolute()
                                    .bottom(px(-60.0 * s))
                                    .right(px(-30.0 * s))
                                    .size(px(190.0 * s))
                                    .rounded_full()
                                    .bg(p.accent().opacity(0.32)),
                            )
                            .child(
                                div()
                                    .flex()
                                    .flex_col()
                                    .items_center()
                                    .gap(px(4.0 * s))
                                    .child(
                                        div()
                                            .text_size(px(19.0 * s))
                                            .font_weight(FontWeight::BOLD)
                                            .text_color(p.text())
                                            .child(profile.banner_title.clone()),
                                    )
                                    .child(
                                        div()
                                            .text_size(px(10.0 * s))
                                            .font_weight(FontWeight::SEMIBOLD)
                                            .text_color(p.muted())
                                            .child(self.branding.banner.clone()),
                                    ),
                            ),
                    )
                    .child(
                        div()
                            .flex()
                            .items_start()
                            .gap(px(12.0 * s))
                            .p(px(16.0 * s))
                            .child(
                                div()
                                    .flex()
                                    .items_center()
                                    .justify_center()
                                    .size(px(54.0 * s))
                                    .rounded_full()
                                    .bg(p.accent())
                                    .text_color(rgb(0x07101f))
                                    .text_size(px(18.0 * s))
                                    .font_weight(FontWeight::BOLD)
                                    .child("FH"),
                            )
                            .child(
                                div()
                                    .flex()
                                    .flex_col()
                                    .gap(px(3.0 * s))
                                    .flex_1()
                                    .min_w(px(0.0))
                                    .child(
                                        div()
                                            .flex()
                                            .items_center()
                                            .gap(px(6.0 * s))
                                            .child(
                                                div()
                                                    .text_size(px(17.0 * s))
                                                    .font_weight(FontWeight::BOLD)
                                                    .text_color(p.text())
                                                    .child(self.branding.name.clone()),
                                            )
                                            .child(
                                                div()
                                                    .size(px(8.0 * s))
                                                    .rounded_full()
                                                    .bg(match self.branding.presence_idx {
                                                        1 => p.warning(),
                                                        2 => p.danger(),
                                                        3 => p.muted(),
                                                        _ => p.success(),
                                                    }),
                                            ),
                                    )
                                    .child(
                                        div()
                                            .text_size(px(11.0 * s))
                                            .text_color(p.accent())
                                            .child(self.branding.activity.clone()),
                                    )
                                    .child(
                                        div()
                                            .text_size(px(11.5 * s))
                                            .text_color(p.muted())
                                            .line_height(px(16.0 * s))
                                            .child(profile.description.clone()),
                                    )
                                    .child(div().flex().flex_wrap().gap(px(6.0 * s)).pt(px(4.0 * s)).children(preview_tags)),
                            ),
                    ),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(6.0 * s))
                    .p(px(14.0 * s))
                    .rounded(px(12.0 * s))
                    .bg(p.panel().opacity(if p.dark { 0.86 } else { 1.0 }))
                    .border_1()
                    .border_color(p.border())
                    .child(div().text_size(px(11.0 * s)).font_weight(FontWeight::SEMIBOLD).text_color(p.muted()).child("DATENQUELLE"))
                    .child(div().text_size(px(11.5 * s)).text_color(p.text()).child("prototypes/shared/data.json · eingebettet per include_str!"))
                    .child(div().text_size(px(11.0 * s)).text_color(p.muted()).child("Alle Angaben sind synthetisch. Keine Discord-Verbindung.")),
            );

        let right = div()
            .flex()
            .flex_col()
            .gap(px(12.0 * s))
            .flex_1()
            .min_w(px(320.0 * s))
            .p(px(16.0 * s))
            .rounded(px(14.0 * s))
            .bg(p.panel().opacity(if p.dark { 0.9 } else { 1.0 }))
            .border_1()
            .border_color(p.border())
            .child(
                div()
                    .flex()
                    .justify_between()
                    .items_center()
                    .child(div().text_size(px(13.0 * s)).font_weight(FontWeight::SEMIBOLD).text_color(p.text()).child("Profil bearbeiten"))
                    .child(self.chip(p, "Tooltips: Maus über das i-Symbol", p.muted())),
            )
            .child(field("ANZEIGENAME", "brand_name", Some("brand_name"), self.branding_name_input.clone(), self, p, cx))
            .child(field("AKTIVITÄTSTEXT", "brand_activity", Some("brand_activity"), self.branding_activity_input.clone(), self, p, cx))
            .child(
                div()
                    .flex()
                    .items_start()
                    .gap(px(12.0 * s))
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .gap(px(4.0 * s))
                            .flex_1()
                            .child(self.info_label(p, "PRÄSENZ", Some("Präsenzstatus des Bots in der Vorschau."), "brand_presence", cx))
                            .child(self.dropdown_control(
                                p,
                                "dd-presence",
                                DropdownKind::Presence,
                                "",
                                presence_labels[self.branding.presence_idx.min(3)],
                                180.0 * s,
                                presence_labels
                                    .iter()
                                    .enumerate()
                                    .map(|(i, l)| (l.to_string(), i == self.branding.presence_idx))
                                    .collect(),
                                |this, i, _window, cx| {
                                    this.branding.presence_idx = i;
                                    cx.notify();
                                },
                                cx,
                            )),
                    )
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .gap(px(6.0 * s))
                            .flex_1()
                            .child(self.info_label(p, "TAGS (AUSWAHLFELDER)", Some("Mehrfachauswahl der sichtbaren Profil-Tags."), "brand_tags", cx))
                            .child(div().flex().flex_wrap().gap(px(12.0 * s)).children(tag_switches)),
                    ),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(6.0 * s))
                    .child(div().text_size(px(12.0 * s)).font_weight(FontWeight::SEMIBOLD).text_color(p.muted()).child("AKZENTFARBE (DYNAMISCH)"))
                    .child(div().flex().flex_wrap().gap(px(6.0 * s)).children(accent_swatches)),
            )
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap(px(14.0 * s))
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap(px(8.0 * s))
                            .child(self.switch(
                                p,
                                "sw-brand-anim",
                                self.animations,
                                cx.listener(|this, _, _window, cx| {
                                    this.animations = !this.animations;
                                    cx.notify();
                                }),
                            ))
                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child("Animationen")),
                    )
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap(px(8.0 * s))
                            .child(self.switch(
                                p,
                                "sw-brand-err",
                                self.error_mode,
                                cx.listener(|this, _, window, cx| {
                                    this.toggle_error_mode(window, cx);
                                }),
                            ))
                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child("Fehlerzustand")),
                    ),
            )
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap(px(8.0 * s))
                    .pt(px(4.0 * s))
                    .child(self.button(
                        p,
                        "brand-save",
                        "Profil speichern",
                        BtnKind::Primary,
                        cx.listener(|this, _, window, cx| {
                            let msg = format!("Profil „{}“ gespeichert (synthetisch)", this.branding.name);
                            this.push_toast(msg, Tone::Success, window, cx);
                        }),
                    ))
                    .child(self.button(
                        p,
                        "brand-cancel",
                        "Verwerfen",
                        BtnKind::Secondary,
                        cx.listener(|this, _, window, cx| {
                            this.branding.name = this.data.bot_profile.name.clone();
                            this.branding.activity = this.data.bot_profile.activity.clone();
                            this.branding.presence_idx = 0;
                            this.branding.tags = vec![true; this.data.bot_profile.tags.len()];
                            this.branding_name_input.update(cx, |i, cx| i.set_content_silent(cx, this.data.bot_profile.name.clone()));
                            this.branding_activity_input.update(cx, |i, cx| i.set_content_silent(cx, this.data.bot_profile.activity.clone()));
                            this.push_toast("Änderungen verworfen (synthetisch)", Tone::Info, window, cx);
                        }),
                    )),
            );

        div()
            .id("branding-scroll")
            .flex()
            .flex_col()
            .flex_1()
            .min_h(px(0.0))
            .overflow_y_scroll()
            .px(px(20.0 * s))
            .pb(px(20.0 * s))
            .child(div().flex().flex_wrap().gap(px(14.0 * s)).items_start().child(left).child(right))
            .into_any_element()
    }

    fn render_members(&self, p: &Palette, window: &mut Window, cx: &mut Context<Self>) -> gpui::AnyElement {
        let s = self.scale;
        let compact = window.viewport_size().width.as_f32() < 1080.0 * s;
        let rows = self.build_member_rows();
        let rows_for_list = rows.clone();
        let total = rows.len();
        let selected = self.selected_count();
        let weak = cx.entity().downgrade();
        let root_entity = weak.upgrade();
        let row_h = 34.0 * s;
        let p2 = *p;

        let header = div()
            .flex()
            .items_center()
            .gap(px(8.0 * s))
            .px(px(10.0 * s))
            .h(px(34.0 * s))
            .rounded_t(px(10.0 * s))
            .bg(p.table_head())
            .border_b_1()
            .border_color(p.border())
            .text_size(px(10.0 * s))
            .font_weight(FontWeight::SEMIBOLD)
            .text_color(p.muted())
            .child(div().w(px(28.0 * s)).child(""))
            .child(div().flex_1().min_w(px(140.0 * s)).child("MITGLIED"))
            .when(!compact, |el| el.child(div().w(px(170.0 * s)).child("ROLLEN")))
            .child(div().w(px(46.0 * s)).text_right().child("LEVEL"))
            .child(div().w(px(if compact { 64.0 } else { 76.0 } * s)).text_right().child("COINS"))
            .when(!compact, |el| el.child(div().w(px(52.0 * s)).text_right().child("BOOSTS")))
            .when(!compact, |el| el.child(div().w(px(70.0 * s)).text_right().child("BEITRITT")))
            .child(div().w(px(78.0 * s)).text_right().child("STATUS"))
            .child(div().w(px(64.0 * s)).text_right().child("AKTE"));

        let list = uniform_list("members-uniform-list", total, move |range, _window, cx| {
            let mut out = Vec::with_capacity(range.len());
            for i in range {
                let row = &rows_for_list[i];
                let idx = row.index;
                let is_sel = root_entity
                    .as_ref()
                    .map(|e| e.read(cx).member_selected.get(idx).copied().unwrap_or(false))
                    .unwrap_or(false);
                let weak_row = weak.clone();
                let weak_act = weak.clone();
                let status_color = if row.online { p2.success() } else { p2.muted() };
                let status_text = if row.online { "Online" } else { "Offline" };
                let verified = row.verified;
                let boosts = row.boosts;
                let hue = row.avatar_hue % 360;
                let avatar_color = gpui::hsla(hue as f32 / 360.0, 0.55, 0.55, 1.0);
                let initials: String = row.display_name.chars().filter(|c| c.is_uppercase()).take(2).collect();
                let weak_for_children = weak.clone();
                let idx_for_row = idx;
                out.push(
                    div()
                        .id(("mrow", idx))
                        .flex()
                        .items_center()
                        .gap(px(8.0 * s))
                        .px(px(10.0 * s))
                        .h(px(row_h))
                        .w_full()
                        .bg(if is_sel { p2.accent_soft(0.14) } else if i % 2 == 0 { p2.panel().opacity(if p2.dark { 0.86 } else { 1.0 }) } else { p2.row_alt().opacity(if p2.dark { 0.86 } else { 1.0 }) })
                        .border_b_1()
                        .border_color(p2.border().opacity(0.4))
                        .text_size(px(11.5 * s))
                        .text_color(p2.text())
                        .child(
                            div()
                                .id(("mcheck", idx))
                                .flex()
                                .items_center()
                                .justify_center()
                                .w(px(28.0 * s))
                                .child(
                                    div()
                                        .id(("mcheckbox", idx))
                                        .flex()
                                        .items_center()
                                        .justify_center()
                                        .size(px(15.0 * s))
                                        .rounded(px(4.0 * s))
                                        .border_1()
                                        .border_color(if is_sel { p2.accent() } else { p2.muted().opacity(0.7) })
                                        .bg(if is_sel { p2.accent() } else { p2.panel_soft() })
                                        .cursor_pointer()
                                        .on_click({
                                            let w = weak_for_children.clone();
                                            move |_, _, cx| {
                                                cx.stop_propagation();
                                                w.update(cx, |root, cx| {
                                                    if let Some(v) = root.member_selected.get_mut(idx) {
                                                        *v = !*v;
                                                    }
                                                    cx.notify();
                                                })
                                                .ok();
                                            }
                                        })
                                        .child(
                                            div()
                                                .text_size(px(10.0 * s))
                                                .text_color(rgb(0x07101f))
                                                .child(if is_sel { "✓" } else { "" }),
                                        ),
                                ),
                        )
                        .child(
                            div()
                                .flex()
                                .items_center()
                                .gap(px(8.0 * s))
                                .flex_1()
                                .min_w(px(160.0 * s))
                                .child(
                                    div()
                                        .flex()
                                        .items_center()
                                        .justify_center()
                                        .size(px(24.0 * s))
                                        .rounded_full()
                                        .bg(avatar_color)
                                        .text_color(rgb(0x0a1020))
                                        .text_size(px(9.5 * s))
                                        .font_weight(FontWeight::BOLD)
                                        .child(initials),
                                )
                                .child(
                                    div()
                                        .flex()
                                        .flex_col()
                                        .min_w(px(0.0))
                                        .child(div().font_weight(FontWeight::SEMIBOLD).child(row.display_name.clone()))
                                        .child(div().text_size(px(9.5 * s)).text_color(p2.muted()).child(format!("@{} · {}", row.username, row.id))),
                                ),
                        )
                        .when(!compact, |el| {
                            el.child(
                                div()
                                    .w(px(170.0 * s))
                                    .flex()
                                    .items_center()
                                    .gap(px(4.0 * s))
                                    .overflow_hidden()
                                    .child(chip_at(s, if verified { "Verifiziert" } else { "Unverifiziert" }, if verified { p2.success() } else { p2.muted() }))
                                    .when(boosts > 0, |el| el.child(chip_at(s, &format!("{} Boost", boosts), p2.accent()))),
                            )
                        })
                        .child(div().w(px(46.0 * s)).text_right().child(format!("{}", row.level)))
                        .child(div().w(px(if compact { 64.0 } else { 76.0 } * s)).text_right().child(format!("{}", row.coins)))
                        .when(!compact, |el| el.child(div().w(px(52.0 * s)).text_right().text_color(if boosts > 0 { p2.accent() } else { p2.muted() }).child(format!("{}", boosts))))
                        .when(!compact, |el| el.child(div().w(px(70.0 * s)).text_right().text_color(p2.muted()).child(format!("vor {} T", row.joined_days_ago))))
                        .child(
                            div()
                                .w(px(78.0 * s))
                                .flex()
                                .items_center()
                                .justify_end()
                                .gap(px(5.0 * s))
                                .child(div().size(px(7.0 * s)).rounded_full().bg(status_color))
                                .child(div().text_color(status_color).child(status_text)),
                        )
                        .child(
                            div()
                                .w(px(64.0 * s))
                                .flex()
                                .justify_end()
                                .child(
                                    div()
                                        .id(("mact", idx))
                                        .px(px(8.0 * s))
                                        .py(px(4.0 * s))
                                        .rounded(px(6.0 * s))
                                        .bg(p2.panel_soft())
                                        .border_1()
                                        .border_color(p2.border())
                                        .text_size(px(10.5 * s))
                                        .text_color(p2.text())
                                        .cursor_pointer()
                                        .on_click({
                                            let w = weak_act.clone();
                                            move |_, window, cx| {
                                                cx.stop_propagation();
                                                w.update(cx, |root, cx| {
                                                    root.open_dialog(Dialog::MemberAction(idx_for_row), window, cx);
                                                })
                                                .ok();
                                            }
                                        })
                                        .child("Akte"),
                                ),
                        )
                        .on_click({
                            let w = weak_row.clone();
                            move |_, window, cx| {
                                w.update(cx, |root, cx| {
                                    root.open_dialog(Dialog::MemberAction(idx), window, cx);
                                })
                                .ok();
                            }
                        }),
                );
            }
            out
        })
        .flex_1()
        .min_h(px(0.0));

        div()
            .flex()
            .flex_col()
            .flex_1()
            .min_h(px(0.0))
            .px(px(20.0 * s))
            .pb(px(16.0 * s))
            .gap(px(8.0 * s))
            .child(
                div()
                    .flex()
                    .flex_wrap()
                    .items_center()
                    .justify_between()
                    .gap(px(10.0 * s))
                    .child(
                        div()
                            .text_size(px(11.5 * s))
                            .text_color(p.muted())
                            .child(format!(
                                "{} von {} Mitgliedern sichtbar · {} ausgewählt",
                                total,
                                self.data.table_rows,
                                selected
                            )),
                    )
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap(px(8.0 * s))
                            .child(self.button(
                                p,
                                "mem-select-all",
                                "Alle sichtbaren auswählen",
                                BtnKind::Secondary,
                                {
                                    let rows_sel: Vec<usize> = rows.iter().map(|r| r.index).collect();
                                    cx.listener(move |this, _, _window, cx| {
                                        let all_on = rows_sel.iter().all(|i| this.member_selected.get(*i).copied().unwrap_or(false));
                                        for i in &rows_sel {
                                            if let Some(v) = this.member_selected.get_mut(*i) {
                                                *v = !all_on;
                                            }
                                        }
                                        cx.notify();
                                    })
                                },
                            ))
                            .child(self.button(
                                p,
                                "mem-clear",
                                "Auswahl aufheben",
                                BtnKind::Ghost,
                                cx.listener(|this, _, _window, cx| {
                                    for v in this.member_selected.iter_mut() {
                                        *v = false;
                                    }
                                    cx.notify();
                                }),
                            ))
                            .child(self.button(
                                p,
                                "mem-bulk",
                                format!("Auswahl prüfen ({})", selected),
                                BtnKind::Primary,
                                cx.listener(|this, _, window, cx| {
                                    if this.selected_count() == 0 {
                                        this.push_toast("Keine Mitglieder ausgewählt", Tone::Warning, window, cx);
                                    } else {
                                        this.open_dialog(Dialog::BulkConfirm, window, cx);
                                    }
                                }),
                            )),
                    ),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .flex_1()
                    .min_h(px(0.0))
                    .w_full()
                    .rounded(px(10.0 * s))
                    .bg(p.panel().opacity(if p.dark { 0.9 } else { 1.0 }))
                    .border_1()
                    .border_color(p.border())
                    .overflow_hidden()
                    .child(header)
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .flex_1()
                            .min_h(px(0.0))
                            .w_full()
                            .child(list),
                    )
                    .when(total == 0, |el| {
                        el.child(
                            div()
                                .flex()
                                .items_center()
                                .justify_center()
                                .h(px(120.0 * s))
                                .text_size(px(12.0 * s))
                                .text_color(p.muted())
                                .child("Keine Mitglieder entsprechen den Filtern."),
                        )
                    }),
            )
            .into_any_element()
    }

    // -----------------------------------------------------------------------
    // Dialoge, Toasts
    // -----------------------------------------------------------------------

    fn render_dialog(&self, p: &Palette, cx: &mut Context<Self>) -> gpui::Div {
        let s = self.scale;
        let dialog = match self.dialog {
            Some(d) => d,
            None => return div(),
        };
        let mut card = div()
            .id("fhcc5-dialog")
            .track_focus(&self.dialog_focus)
            .focusable()
            .tab_stop(true)
            .on_key_down(cx.listener(|this, ev: &gpui::KeyDownEvent, window, cx| {
                if ev.keystroke.key == "escape" {
                    this.close_dialog(window, cx);
                }
            }))
            .flex()
            .flex_col()
            .gap(px(10.0 * s))
            .w(px(520.0 * s))
            .max_w(px(92.0 * 10.0 * s))
            .p(px(18.0 * s))
            .rounded(px(14.0 * s))
            .bg(p.panel())
            .border_1()
            .border_color(p.border())
            .shadow_xl()
            .occlude()
            .on_mouse_down(MouseButton::Left, |_, _, cx| cx.stop_propagation());

        match dialog {
            Dialog::ModuleDetail(idx) => {
                let m = &self.data.modules[idx];
                let enabled = self.module_enabled.get(idx).copied().unwrap_or(false);
                let tone = tone_of(&m.status);
                let color = tone_color(p, tone);
                card = card
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .child(
                                div()
                                    .flex()
                                    .items_center()
                                    .gap(px(8.0 * s))
                                    .child(
                                        div()
                                            .font_family("Segoe UI Symbol")
                                            .text_color(p.accent())
                                            .child(m.icon.clone()),
                                    )
                                    .child(div().text_size(px(16.0 * s)).font_weight(FontWeight::BOLD).text_color(p.text()).child(m.title.clone())),
                            )
                            .child(self.chip(p, status_label(&m.status), color)),
                    )
                    .child(div().text_size(px(12.0 * s)).text_color(p.muted()).line_height(px(17.0 * s)).child(m.description.clone()))
                    .child(
                        div()
                            .flex()
                            .flex_wrap()
                            .gap(px(8.0 * s))
                            .child(self.chip(p, &format!("ID: {}", m.id), p.accent()))
                            .child(self.chip(p, &format!("Kategorie: {}", m.category), p.muted()))
                            .child(self.chip(p, &format!("Version: {}", m.version), p.muted()))
                            .child(self.chip(p, &format!("{} Felder", m.fields), p.muted()))
                            .child(self.chip(p, &format!("{} Konfigurationsfelder im Bestand", m.fields), p.muted())),
                    )
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .p(px(10.0 * s))
                            .rounded(px(8.0 * s))
                            .bg(p.panel_soft())
                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child("Modul aktiv"))
                            .child(self.switch(
                                p,
                                "dlg-mod-sw",
                                enabled,
                                cx.listener(move |this, _, _window, cx| {
                                    if let Some(v) = this.module_enabled.get_mut(idx) {
                                        *v = !*v;
                                    }
                                    cx.notify();
                                }),
                            )),
                    )
                    .child(
                        div()
                            .text_size(px(10.5 * s))
                            .text_color(p.muted())
                            .child("Synthetischer Datensatz · Änderungen bleiben lokal und werden nicht gespeichert."),
                    )
                    .child(
                        div()
                            .flex()
                            .justify_end()
                            .gap(px(8.0 * s))
                            .child(self.button(
                                p,
                                "dlg-close",
                                "Schließen",
                                BtnKind::Secondary,
                                cx.listener(|this, _, window, cx| this.close_dialog(window, cx)),
                            ))
                            .child(self.button(
                                p,
                                "dlg-save",
                                "Speichern",
                                BtnKind::Primary,
                                cx.listener(move |this, _, window, cx| {
                                    let name = this.data.modules[idx].title.clone();
                                    this.close_dialog(window, cx);
                                    this.push_toast(format!("Modul „{}“ gespeichert (synthetisch)", name), Tone::Success, window, cx);
                                }),
                            )),
                    );
            }
            Dialog::EditRole(idx) => {
                let form = self.editing_role.clone().unwrap_or(EditRoleForm {
                    name: self.booster_roles[idx].name.clone(),
                    active: self.booster_roles[idx].active,
                    kind_idx: if self.booster_roles[idx].kind == "color" { 1 } else { 0 },
                });
                card = card
                    .child(
                        div()
                            .text_size(px(16.0 * s))
                            .font_weight(FontWeight::BOLD)
                            .text_color(p.text())
                            .child(format!("Rolle bearbeiten · {}", self.booster_roles[idx].id)),
                    )
                    .child(
                        div()
                            .flex()
                            .flex_col()
                            .gap(px(4.0 * s))
                            .child(div().text_size(px(12.0 * s)).font_weight(FontWeight::SEMIBOLD).text_color(p.muted()).child("ROLLENNAME"))
                            .child(
                                div()
                                    .flex()
                                    .items_center()
                                    .w_full()
                                    .h(px(34.0 * s))
                                    .rounded(px(8.0 * s))
                                    .bg(p.input_bg())
                                    .border_1()
                                    .border_color(p.border())
                                    .overflow_hidden()
                                    .child(self.edit_role_input.clone()),
                            ),
                    )
                    .child(
                        div()
                            .flex()
                            .items_start()
                            .gap(px(12.0 * s))
                            .child(self.dropdown_control(
                                p,
                                "dd-rolekind",
                                DropdownKind::RoleKind,
                                "ART",
                                ["Staffelrolle", "Farbrolle"].get(form.kind_idx).unwrap_or(&"Staffelrolle"),
                                180.0 * s,
                                ["Staffelrolle", "Farbrolle"]
                                    .iter()
                                    .enumerate()
                                    .map(|(i, l)| (l.to_string(), i == form.kind_idx))
                                    .collect(),
                                |this, i, _window, cx| {
                                    if let Some(f) = this.editing_role.as_mut() {
                                        f.kind_idx = i;
                                    }
                                    cx.notify();
                                },
                                cx,
                            ))
                            .child(
                                div()
                                    .flex()
                                    .flex_col()
                                    .gap(px(4.0 * s))
                                    .child(div().text_size(px(12.0 * s)).font_weight(FontWeight::SEMIBOLD).text_color(p.muted()).child("STATUS"))
                                    .child(
                                        div()
                                            .flex()
                                            .items_center()
                                            .gap(px(8.0 * s))
                                            .child(self.switch(
                                                p,
                                                "dlg-role-active",
                                                form.active,
                                                cx.listener(|this, _, _window, cx| {
                                                    if let Some(f) = this.editing_role.as_mut() {
                                                        f.active = !f.active;
                                                    }
                                                    cx.notify();
                                                }),
                                            ))
                                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child(if form.active { "Aktiv" } else { "Inaktiv" })),
                                    ),
                            ),
                    )
                    .child(
                        div()
                            .text_size(px(10.5 * s))
                            .text_color(p.muted())
                            .child(format!("Position {} · {} Inhaber · {}", self.booster_roles[idx].position, self.booster_roles[idx].holders, self.booster_roles[idx].note)),
                    )
                    .child(
                        div()
                            .flex()
                            .justify_end()
                            .gap(px(8.0 * s))
                            .child(self.button(
                                p,
                                "dlg-role-cancel",
                                "Abbrechen",
                                BtnKind::Secondary,
                                cx.listener(|this, _, window, cx| this.close_dialog(window, cx)),
                            ))
                            .child(self.button(
                                p,
                                "dlg-role-save",
                                "Rolle speichern",
                                BtnKind::Primary,
                                cx.listener(|this, _, window, cx| this.save_editing_role(window, cx)),
                            )),
                    );
            }
            Dialog::QuickAction => {
                card = card
                    .child(div().text_size(px(16.0 * s)).font_weight(FontWeight::BOLD).text_color(p.text()).child("Schnellaktion"))
                    .child(
                        div()
                            .text_size(px(12.0 * s))
                            .text_color(p.muted())
                            .line_height(px(17.0 * s))
                            .child("Diese dialogbasierte Aktion arbeitet ausschließlich auf synthetischen Daten. Es werden keine Discord-Aufrufe ausgeführt."),
                    )
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_between()
                            .p(px(10.0 * s))
                            .rounded(px(8.0 * s))
                            .bg(p.panel_soft())
                            .child(div().text_size(px(12.0 * s)).text_color(p.text()).child("Synchronisation vormerken"))
                            .child(self.switch(
                                p,
                                "dlg-quick-sw",
                                true,
                                cx.listener(|this, _, window, cx| {
                                    this.push_toast("Schalter im Dialog umgeschaltet (synthetisch)", Tone::Info, window, cx);
                                }),
                            )),
                    )
                    .child(
                        div()
                            .flex()
                            .justify_end()
                            .gap(px(8.0 * s))
                            .child(self.button(
                                p,
                                "dlg-quick-cancel",
                                "Abbrechen",
                                BtnKind::Secondary,
                                cx.listener(|this, _, window, cx| this.close_dialog(window, cx)),
                            ))
                            .child(self.button(
                                p,
                                "dlg-quick-run",
                                "Ausführen",
                                BtnKind::Primary,
                                cx.listener(|this, _, window, cx| {
                                    this.close_dialog(window, cx);
                                    this.push_toast("Schnellaktion ausgeführt (synthetisch)", Tone::Success, window, cx);
                                }),
                            )),
                    );
            }
            Dialog::MemberAction(idx) => {
                let rows = self.build_member_rows();
                let row = rows.iter().find(|r| r.index == idx).cloned();
                if let Some(r) = row {
                    let selected = self.member_selected.get(idx).copied().unwrap_or(false);
                    card = card
                        .child(
                            div()
                                .flex()
                                .items_center()
                                .justify_between()
                                .child(div().text_size(px(16.0 * s)).font_weight(FontWeight::BOLD).text_color(p.text()).child(r.display_name.clone()))
                                .child(self.chip(p, if r.online { "Online" } else { "Offline" }, if r.online { p.success() } else { p.muted() })),
                        )
                        .child(div().text_size(px(11.5 * s)).text_color(p.muted()).child(format!("@{} · ID {}", r.username, r.id)))
                        .child(
                            div()
                                .flex()
                                .flex_wrap()
                                .gap(px(8.0 * s))
                                .child(self.chip(p, &format!("Level {}", r.level), p.accent()))
                                .child(self.chip(p, &format!("{} Coins", r.coins), p.warning()))
                                .child(self.chip(p, &format!("{} Boosts", r.boosts), p.info()))
                                .child(self.chip(p, &format!("Beitritt vor {} Tagen", r.joined_days_ago), p.muted()))
                                .child(self.chip(p, if r.verified { "Verifiziert" } else { "Unverifiziert" }, if r.verified { p.success() } else { p.muted() })),
                        )
                        .child(
                            div()
                                .flex()
                                .flex_col()
                                .gap(px(4.0 * s))
                                .child(div().text_size(px(11.0 * s)).font_weight(FontWeight::SEMIBOLD).text_color(p.muted()).child("ROLLEN"))
                                .child(div().flex().flex_wrap().gap(px(6.0 * s)).children(r.roles.iter().map(|role| self.chip(p, role, p.accent())))),
                        )
                        .child(
                            div()
                                .flex()
                                .items_center()
                                .justify_between()
                                .p(px(10.0 * s))
                                .rounded(px(8.0 * s))
                                .bg(p.panel_soft())
                                .child(div().text_size(px(12.0 * s)).text_color(p.text()).child("Für Sammelprüfung markieren"))
                                .child(self.switch(
                                    p,
                                    "dlg-mem-sw",
                                    selected,
                                    cx.listener(move |this, _, _window, cx| {
                                        if let Some(v) = this.member_selected.get_mut(idx) {
                                            *v = !*v;
                                        }
                                        cx.notify();
                                    }),
                                )),
                        )
                        .child(
                            div()
                                .text_size(px(10.5 * s))
                                .text_color(p.muted())
                                .child("Synthetische Mitgliederakte · keine echten Personen- oder Nachrichtendaten."),
                        )
                        .child(
                            div()
                                .flex()
                                .justify_end()
                                .gap(px(8.0 * s))
                                .child(self.button(
                                    p,
                                    "dlg-mem-close",
                                    "Schließen",
                                    BtnKind::Secondary,
                                    cx.listener(|this, _, window, cx| this.close_dialog(window, cx)),
                                ))
                                .child(self.button(
                                    p,
                                    "dlg-mem-note",
                                    "Notiz speichern",
                                    BtnKind::Primary,
                                    cx.listener(move |this, _, window, cx| {
                                        this.close_dialog(window, cx);
                                        this.push_toast("Mitgliederakte gespeichert (synthetisch)", Tone::Success, window, cx);
                                    }),
                                )),
                        );
                }
            }
            Dialog::BulkConfirm => {
                let count = self.selected_count();
                card = card
                    .child(div().text_size(px(16.0 * s)).font_weight(FontWeight::BOLD).text_color(p.danger()).child("Aktion bestätigen"))
                    .child(
                        div()
                            .text_size(px(12.0 * s))
                            .text_color(p.text())
                            .line_height(px(17.0 * s))
                            .child(format!(
                                "{} ausgewählte Mitglieder werden für eine Teamprüfung markiert. Es werden keine Rollen geändert und keine Nachrichten gesendet.",
                                count
                            )),
                    )
                    .child(
                        div()
                            .flex()
                            .justify_end()
                            .gap(px(8.0 * s))
                            .child(self.button(
                                p,
                                "dlg-bulk-cancel",
                                "Abbrechen",
                                BtnKind::Secondary,
                                cx.listener(|this, _, window, cx| this.close_dialog(window, cx)),
                            ))
                            .child(self.button(
                                p,
                                "dlg-bulk-ok",
                                "Bestätigen",
                                BtnKind::Danger,
                                cx.listener(move |this, _, window, cx| {
                                    this.close_dialog(window, cx);
                                    this.push_toast(format!("{} Mitglieder zur Prüfung markiert (synthetisch)", count), Tone::Success, window, cx);
                                }),
                            )),
                    );
            }
        }

        div()
            .absolute()
            .top(px(0.0))
            .left(px(0.0))
            .size_full()
            .flex()
            .items_center()
            .justify_center()
            .bg(rgb(0x000000).opacity(if p.dark { 0.62 } else { 0.42 }))
            .occlude()
            .on_mouse_down(MouseButton::Left, cx.listener(|this, _, window, cx| this.close_dialog(window, cx)))
            .child(card)
    }

    fn render_toasts(&self, p: &Palette) -> gpui::Div {
        let s = self.scale;
        let toasts = self
            .toasts
            .iter()
            .map(|t| {
                let color = tone_color(p, t.tone);
                div()
                    .id(("toast", t.id))
                    .flex()
                    .items_center()
                    .gap(px(8.0 * s))
                    .w(px(320.0 * s))
                    .px(px(12.0 * s))
                    .py(px(9.0 * s))
                    .rounded(px(10.0 * s))
                    .bg(p.panel())
                    .border_1()
                    .border_color(color.opacity(0.65))
                    .shadow_lg()
                    .child(div().w(px(3.0 * s)).h(px(22.0 * s)).rounded_full().bg(color))
                    .child(div().flex_1().text_size(px(11.5 * s)).text_color(p.text()).child(t.text.clone()))
            })
            .collect::<Vec<_>>();
        div()
            .absolute()
            .top(px((TITLEBAR_H + 10.0) * s))
            .right(px(16.0 * s))
            .flex()
            .flex_col()
            .gap(px(8.0 * s))
            .children(toasts)
    }

    // -----------------------------------------------------------------------
    // Tastatur-Aktionen
    // -----------------------------------------------------------------------

    fn on_nav(&mut self, view: View, window: &mut Window, cx: &mut Context<Self>) {
        self.set_view(view, window, cx);
    }

    fn on_action_close(&mut self, _: &CloseDialog, window: &mut Window, cx: &mut Context<Self>) {
        if self.dialog.is_some() {
            self.close_dialog(window, cx);
        } else if self.dropdown.is_some() {
            self.dropdown = None;
            cx.notify();
        } else if self.hover_tip.is_some() {
            self.hover_tip = None;
            cx.notify();
        }
    }

    // -----------------------------------------------------------------------
    // Ready / Bench
    // -----------------------------------------------------------------------

    fn spawn_ready_and_bench(&mut self, window: &Window, cx: &mut Context<Self>) {
        if self.args.ready_file.is_none() && self.args.bench.is_none() {
            return;
        }
        let ready_flag = self.ready_flag.clone();
        let ready_file = self.args.ready_file.clone();
        let bench = self.args.bench.clone();
        let hold = self.args.hold_ms;
        let weak = cx.entity().downgrade();
        cx.spawn_in(window, async move |this, cx| {
            loop {
                if ready_flag.load(Ordering::SeqCst) {
                    break;
                }
                cx.background_executor().timer(Duration::from_millis(2)).await;
            }
            let info = this.update_in(cx, |root, _window, _cx| {
                let window_ms = root
                    .first_render_ms
                    .lock()
                    .ok()
                    .and_then(|g| *g)
                    .unwrap_or(0.0);
                let ready_ms = root.start.elapsed().as_secs_f64() * 1000.0;
                (window_ms, ready_ms)
            });
            if let Ok((window_ms, ready_ms)) = info {
                if let Some(path) = &ready_file {
                    let payload = json!({
                        "prototype": "gpui",
                        "pid": std::process::id(),
                        "windowMs": (window_ms * 1000.0).round() / 1000.0,
                        "readyMs": (ready_ms * 1000.0).round() / 1000.0,
                        "synthetic": true
                    });
                    if let Some(parent) = path.parent() {
                        if !parent.as_os_str().is_empty() {
                            let _ = std::fs::create_dir_all(parent);
                        }
                    }
                    let tmp = path.with_extension("json.tmp");
                    if std::fs::write(&tmp, serde_json::to_string_pretty(&payload).unwrap_or_default()).is_ok() {
                        let _ = std::fs::rename(&tmp, path);
                    }
                }
            }
            if let Some(bench_path) = bench {
                run_bench(this, cx, bench_path, hold).await;
            }
        })
        .detach();
    }
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

impl Render for Root {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        if !self.rendered_once {
            self.rendered_once = true;
            let ms = self.start.elapsed().as_secs_f64() * 1000.0;
            if let Ok(mut guard) = self.first_render_ms.lock() {
                *guard = Some(ms);
            }
            if !self.ready_scheduled {
                self.ready_scheduled = true;
                let flag = self.ready_flag.clone();
                window.on_next_frame(move |_, _| {
                    flag.store(true, Ordering::SeqCst);
                });
            }
        }
        if self.last_theme_applied != Some(self.dark) {
            self.apply_input_theme(cx);
            self.last_theme_applied = Some(self.dark);
        }

        let p = self.palette();
        let s = self.scale;
        let weak = cx.entity().downgrade();

        let mut root = div()
            .id("fhcc5-root")
            .relative()
            .flex()
            .flex_col()
            .size_full()
            .bg(p.bg())
            .text_color(p.text())
            .font_family("Segoe UI")
            .text_size(px(12.5 * s))
            .overflow_hidden()
            .track_focus(&self.focus_handle)
            .on_action(cx.listener(|this, _: &Tab, window, cx| window.focus_next(cx)))
            .on_action(cx.listener(|this, _: &TabPrev, window, cx| window.focus_prev(cx)))
            .on_action(cx.listener(|this, _: &NavDashboard, window, cx| this.on_nav(View::Dashboard, window, cx)))
            .on_action(cx.listener(|this, _: &NavModules, window, cx| this.on_nav(View::Modules, window, cx)))
            .on_action(cx.listener(|this, _: &NavBoosters, window, cx| this.on_nav(View::Boosters, window, cx)))
            .on_action(cx.listener(|this, _: &NavBranding, window, cx| this.on_nav(View::Branding, window, cx)))
            .on_action(cx.listener(|this, _: &NavMembers, window, cx| this.on_nav(View::Members, window, cx)))
            .on_action(cx.listener(|this, _: &FocusSearch, window, cx| this.focus_search(window, cx)))
            .on_action(cx.listener(|this, _: &CloseDialog, window, cx| this.on_action_close(&CloseDialog, window, cx)));

        root = root.child(self.render_titlebar(&p, cx));

        let mut main = div()
            .relative()
            .flex()
            .flex_col()
            .flex_1()
            .min_w(px(0.0))
            .h_full()
            .overflow_hidden();
        main = main.child(self.render_starfield(&p));

        let view_el = match self.view {
            View::Dashboard => self.render_dashboard(&p, window, cx),
            View::Modules => self.render_modules(&p, window, cx),
            View::Boosters => self.render_boosters(&p, cx),
            View::Branding => self.render_branding(&p, cx),
            View::Members => self.render_members(&p, window, cx),
        };
        let header = self.render_header(&p, cx);
        main = main
            .child(header)
            .child(div().relative().flex().flex_col().flex_1().min_h(px(0.0)).w_full().child(view_el));

        let body = div()
            .flex()
            .flex_row()
            .flex_1()
            .min_h(px(0.0))
            .w_full()
            .child(self.render_sidebar(&p, cx))
            .child(main);
        root = root.child(body);

        if self.dialog.is_some() {
            root = root.child(self.render_dialog(&p, cx));
        }
        root = root.child(self.render_toasts(&p));
        let _ = weak;
        root
    }
}

// ---------------------------------------------------------------------------
// Benchmarks
// ---------------------------------------------------------------------------

fn round3(v: f64) -> f64 {
    (v * 1000.0).round() / 1000.0
}

fn summary(values: &mut Vec<f64>) -> serde_json::Value {
    if values.is_empty() {
        return json!({"median": null, "p95": null, "n": 0});
    }
    values.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let n = values.len();
    let median = if n % 2 == 1 {
        values[n / 2]
    } else {
        (values[n / 2 - 1] + values[n / 2]) / 2.0
    };
    let idx = ((0.95 * n as f64).ceil() as usize).saturating_sub(1).min(n - 1);
    json!({"median": round3(median), "p95": round3(values[idx]), "n": n})
}

async fn frame_latency(
    this: &gpui::WeakEntity<Root>,
    cx: &mut gpui::AsyncWindowContext,
    action: impl FnOnce(&mut Root, &mut Window, &mut Context<Root>),
) -> Option<f64> {
    let slot: Arc<Mutex<Option<f64>>> = Arc::new(Mutex::new(None));
    let slot_cb = slot.clone();
    let t0 = Instant::now();
    if this
        .update_in(cx, |root, window, cx| {
            action(root, window, cx);
        })
        .is_err()
    {
        return None;
    }
    cx.on_next_frame(move |_, _| {
        if let Ok(mut guard) = slot_cb.lock() {
            *guard = Some(t0.elapsed().as_secs_f64() * 1000.0);
        }
    });
    loop {
        if let Ok(guard) = slot.lock() {
            if let Some(v) = *guard {
                return Some(v);
            }
        }
        cx.background_executor().timer(Duration::from_millis(1)).await;
    }
}

async fn run_bench(
    this: gpui::WeakEntity<Root>,
    cx: &mut gpui::AsyncWindowContext,
    path: PathBuf,
    hold_ms: Option<u64>,
) {
    let mut errors: Vec<String> = Vec::new();

    // Vorbedingungen: Module geladen, Dashboard, Animation an.
    if this
        .update_in(cx, |root, _window, cx| {
            root.error_mode = false;
            root.modules_loading = false;
            root.modules_loaded = true;
            root.view = View::Dashboard;
            root.animations = true;
            root.dialog = None;
            root.dropdown = None;
            cx.notify();
        })
        .is_err()
    {
        return;
    }
    cx.background_executor().timer(Duration::from_millis(400)).await;

    // Vorglühen: Mitgliederansicht einmal rendern, damit der erste Aufbau nicht die Messung verfälscht.
    let _ = frame_latency(&this, cx, |root, _w, cx| {
        root.view = View::Members;
        cx.notify();
    })
    .await;
    let _ = frame_latency(&this, cx, |root, _w, cx| {
        root.view = View::Dashboard;
        cx.notify();
    })
    .await;

    // 1. Modulwechsel (20 Runden × 5 Wechsel = 100)
    let mut module_switch = Vec::new();
    let cycle = [
        View::Modules,
        View::Boosters,
        View::Branding,
        View::Members,
        View::Dashboard,
    ];
    for _ in 0..20 {
        for v in cycle {
            match frame_latency(&this, cx, move |root, _w, cx| {
                root.view = v;
                cx.notify();
            })
            .await
            {
                Some(ms) => module_switch.push(ms),
                None => errors.push("moduleSwitch update failed".into()),
            }
        }
    }

    // 2. Theme-Wechsel (50)
    let mut theme_switch = Vec::new();
    for i in 0..50 {
        let dark = i % 2 == 0;
        match frame_latency(&this, cx, move |root, _w, cx| {
            root.dark = dark;
            cx.notify();
        })
        .await
        {
            Some(ms) => theme_switch.push(ms),
            None => errors.push("themeSwitch update failed".into()),
        }
    }

    // 3. Akzentwechsel (25)
    let mut accent_switch = Vec::new();
    for i in 0..25 {
        let idx = (i + 1) % 5;
        match frame_latency(&this, cx, move |root, _w, cx| {
            root.accent_idx = idx;
            cx.notify();
        })
        .await
        {
            Some(ms) => accent_switch.push(ms),
            None => errors.push("accentSwitch update failed".into()),
        }
    }

    // 4. Suche (25)
    let mut search = Vec::new();
    let terms = ["ticket", "booster", "verify", ""];
    for i in 0..25 {
        let term = terms[i % terms.len()].to_string();
        match frame_latency(&this, cx, move |root, _w, cx| {
            root.view = View::Modules;
            root.module_search = term.clone();
            root.module_search_input.update(cx, |input, cx| {
                input.set_content_silent(cx, term.clone());
            });
            cx.notify();
        })
        .await
        {
            Some(ms) => search.push(ms),
            None => errors.push("search update failed".into()),
        }
    }
    // Suche zurücksetzen
    let _ = frame_latency(&this, cx, |root, _w, cx| {
        root.module_search.clear();
        root.module_search_input.update(cx, |input, cx| {
            input.set_content_silent(cx, "");
        });
        cx.notify();
    })
    .await;

    // 5. Dialog öffnen/schließen (50)
    let mut dialog_open = Vec::new();
    for i in 0..50 {
        let idx = i % 33;
        match frame_latency(&this, cx, move |root, window, cx| {
            root.dialog = Some(Dialog::ModuleDetail(idx));
            let focus = root.dialog_focus.clone();
            window.focus(&focus, cx);
            cx.notify();
        })
        .await
        {
            Some(ms) => dialog_open.push(ms),
            None => errors.push("dialogOpen update failed".into()),
        }
        if frame_latency(&this, cx, |root, _w, cx| {
            root.dialog = None;
            cx.notify();
        })
        .await
        .is_none()
        {
            errors.push("dialogClose update failed".into());
        }
    }

    // 6. Toast (25)
    let mut toast_ms = Vec::new();
    for i in 0..25 {
        let text = format!("Benchmark-Toast {}", i);
        match frame_latency(&this, cx, move |root, window, cx| {
            root.toasts.clear();
            root.push_toast(text.clone(), Tone::Info, window, cx);
        })
        .await
        {
            Some(ms) => toast_ms.push(ms),
            None => errors.push("toast update failed".into()),
        }
    }
    let _ = frame_latency(&this, cx, |root, _w, cx| {
        root.toasts.clear();
        cx.notify();
    })
    .await;

    // 7. Tabellen-Render (500 Zeilen, 10)
    let mut table_render = Vec::new();
    for _ in 0..10 {
        match frame_latency(&this, cx, |root, _w, cx| {
            root.view = View::Members;
            cx.notify();
        })
        .await
        {
            Some(ms) => table_render.push(ms),
            None => errors.push("tableRender update failed".into()),
        }
        let _ = frame_latency(&this, cx, |root, _w, cx| {
            root.view = View::Dashboard;
            cx.notify();
        })
        .await;
    }

    // 8. Animation (5 Sekunden Sternenhimmel)
    let log_arc = this
        .update_in(cx, |root, _w, cx| {
            root.view = View::Dashboard;
            root.dark = true;
            root.animations = true;
            if let Ok(mut guard) = root.frame_log.lock() {
                guard.clear();
            }
            cx.notify();
            root.frame_log.clone()
        })
        .ok();
    let mut fps_avg = 0.0;
    let mut frame_p95 = 0.0;
    let mut samples = 0usize;
    if let Some(log) = log_arc {
        cx.background_executor().timer(Duration::from_millis(300)).await;
        if let Ok(mut guard) = log.lock() {
            guard.clear();
        }
        cx.background_executor().timer(Duration::from_millis(5000)).await;
        let times: Vec<Instant> = log.lock().map(|g| g.clone()).unwrap_or_default();
        samples = times.len();
        if samples >= 3 {
            let first = times[0];
            let last = *times.last().unwrap();
            let dur = last.duration_since(first).as_secs_f64();
            if dur > 0.0 {
                fps_avg = (samples - 1) as f64 / dur;
            }
            let mut deltas: Vec<f64> = times
                .windows(2)
                .map(|w| w[1].duration_since(w[0]).as_secs_f64() * 1000.0)
                .collect();
            deltas.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
            if !deltas.is_empty() {
                let idx = ((0.95 * deltas.len() as f64).ceil() as usize).saturating_sub(1).min(deltas.len() - 1);
                frame_p95 = deltas[idx];
            }
        }
    }

    // 9. Soak: 200 Modulwechsel, 100 Theme-Wechsel, 100 Dialoge, Fehler zählen
    let mut soak_errors = 0usize;
    for i in 0..200 {
        let v = View::all()[i % 5];
        if frame_latency(&this, cx, move |root, _w, cx| {
            if v == View::Modules {
                root.modules_loading = false;
                root.modules_loaded = true;
            }
            root.view = v;
            cx.notify();
        })
        .await
        .is_none()
        {
            soak_errors += 1;
        }
    }
    for i in 0..100 {
        let dark = i % 2 == 0;
        if frame_latency(&this, cx, move |root, _w, cx| {
            root.dark = dark;
            cx.notify();
        })
        .await
        .is_none()
        {
            soak_errors += 1;
        }
    }
    for i in 0..100 {
        let idx = i % 33;
        if frame_latency(&this, cx, move |root, _w, cx| {
            root.dialog = Some(Dialog::ModuleDetail(idx));
            cx.notify();
        })
        .await
        .is_none()
        {
            soak_errors += 1;
        }
        if frame_latency(&this, cx, |root, _w, cx| {
            root.dialog = None;
            cx.notify();
        })
        .await
        .is_none()
        {
            soak_errors += 1;
        }
    }

    let report = json!({
        "prototype": "gpui",
        "version": env!("CARGO_PKG_VERSION"),
        "framework": "gpui 0.3.0 + gpui_platform 0.3.0",
        "release": !cfg!(debug_assertions),
        "windowSize": format!("{}x{}", 1365, 768),
        "measurement": "action -> GPUI Window::on_next_frame callback after render; lists are virtualized with uniform_list; timings in ms",
        "moduleSwitchMs": summary(&mut module_switch),
        "themeSwitchMs": summary(&mut theme_switch),
        "accentSwitchMs": summary(&mut accent_switch),
        "searchMs": summary(&mut search),
        "dialogOpenMs": summary(&mut dialog_open),
        "toastMs": summary(&mut toast_ms),
        "tableRenderMs": summary(&mut table_render),
        "animation": {
            "fpsAvg": round3(fps_avg),
            "frameMsP95": round3(frame_p95),
            "samples": samples,
            "durationMs": 5000
        },
        "soak": {
            "moduleSwitches": 200,
            "themeSwitches": 100,
            "dialogs": 100,
            "errors": soak_errors + errors.len()
        },
        "errors": errors
    });

    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() {
            let _ = std::fs::create_dir_all(parent);
        }
    }
    let _ = std::fs::write(&path, serde_json::to_string_pretty(&report).unwrap_or_default());

    if let Some(hold) = hold_ms {
        cx.background_executor().timer(Duration::from_millis(hold)).await;
    }
    let _ = cx.update(|window, cx| {
        window.remove_window();
        cx.quit();
    });
}

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

fn main() {
    let start = Instant::now();
    let args = Args::parse();
    let window_w = args.window_w;
    let window_h = args.window_h;
    let args_for_window = args.clone();

    application()
        .with_quit_mode(QuitMode::LastWindowClosed)
        .run(move |cx: &mut App| {
            bind_text_input_keys(cx);
            cx.bind_keys([
                KeyBinding::new("ctrl-1", NavDashboard, None),
                KeyBinding::new("ctrl-2", NavModules, None),
                KeyBinding::new("ctrl-3", NavBoosters, None),
                KeyBinding::new("ctrl-4", NavBranding, None),
                KeyBinding::new("ctrl-5", NavMembers, None),
                KeyBinding::new("cmd-1", NavDashboard, None),
                KeyBinding::new("cmd-2", NavModules, None),
                KeyBinding::new("cmd-3", NavBoosters, None),
                KeyBinding::new("cmd-4", NavBranding, None),
                KeyBinding::new("cmd-5", NavMembers, None),
                KeyBinding::new("ctrl-k", FocusSearch, None),
                KeyBinding::new("cmd-k", FocusSearch, None),
                KeyBinding::new("escape", CloseDialog, None),
                KeyBinding::new("tab", Tab, None),
                KeyBinding::new("shift-tab", TabPrev, None),
            ]);

            let bounds = Bounds::centered(None, size(px(window_w), px(window_h)), cx);
            let args_inner = args_for_window.clone();
            cx.open_window(
                WindowOptions {
                    window_bounds: Some(WindowBounds::Windowed(bounds)),
                    titlebar: Some(TitlebarOptions {
                        title: Some("FHCC 5.0 · GPUI Prototyp".into()),
                        appears_transparent: true,
                        traffic_light_position: None,
                    }),
                    window_min_size: Some(size(px(820.0), px(600.0))),
                    is_resizable: true,
                    is_minimizable: true,
                    focus: true,
                    show: true,
                    app_id: Some("de.fallenheaven.fhcc5.gpui".into()),
                    ..Default::default()
                },
                move |window, cx| cx.new(|cx| Root::new(window, cx, args_inner, start)),
            )
            .detach_and_log_err(cx);
            cx.activate(true);
        });
}
