//! Gemeinsame synthetische Daten für den GPUI-Prototyp.
//!
//! Die Datei `prototypes/shared/data.json` wird zur Compile-Zeit eingebettet.
//! Beim Start wird ihre SHA-256-Prüfsumme mit dem erwarteten Wert verglichen.
//! Keine Netzwerkzugriffe, keine produktiven Daten.

use serde::Deserialize;
use sha2::{Digest, Sha256};

pub const SHARED_DATA_JSON: &str = include_str!("../../shared/data.json");
pub const SHARED_DATA_SHA256: &str =
    "ac826c638f9bf9731f51dab37eeebaff8917d510b3952df434a6ef2c18cfeac8";

#[derive(Debug, Clone, Deserialize)]
pub struct Data {
    pub meta: Meta,
    pub navigation: Vec<NavItem>,
    pub themes: Vec<ThemeOpt>,
    pub accents: Vec<Accent>,
    pub dashboard: Dashboard,
    pub modules: Vec<Module>,
    #[serde(rename = "boosterRoles")]
    pub booster_roles: Vec<BoosterRole>,
    #[serde(rename = "botProfile")]
    pub bot_profile: BotProfile,
    pub members: Vec<Member>,
    pub activity: Vec<ActivityPoint>,
    pub events: Vec<EventItem>,
    pub categories: Vec<String>,
    #[serde(rename = "tableRows")]
    pub table_rows: usize,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Meta {
    pub name: String,
    pub synthetic: bool,
    pub version: String,
    pub generated: String,
    pub notice: String,
    #[serde(rename = "tableRows")]
    pub table_rows: usize,
}

#[derive(Debug, Clone, Deserialize)]
pub struct NavItem {
    pub id: String,
    pub label: String,
    pub icon: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ThemeOpt {
    pub id: String,
    pub label: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Accent {
    pub id: String,
    pub name: String,
    pub color: String,
    pub glow: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Dashboard {
    pub greeting: String,
    pub subtitle: String,
    pub stats: Vec<Stat>,
    pub health: Vec<HealthItem>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Stat {
    pub id: String,
    pub label: String,
    pub value: String,
    pub delta: String,
    pub tone: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct HealthItem {
    pub id: String,
    pub label: String,
    pub value: String,
    pub tone: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Module {
    pub id: String,
    pub title: String,
    pub category: String,
    pub description: String,
    pub enabled: bool,
    pub status: String,
    pub fields: u32,
    pub icon: String,
    pub version: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct BoosterRole {
    pub id: String,
    pub name: String,
    pub kind: String,
    pub tier: u32,
    pub requirement: u32,
    pub color: String,
    pub holders: u32,
    pub position: i32,
    pub active: bool,
    pub separator: bool,
    pub note: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct BotProfile {
    pub name: String,
    pub tagline: String,
    pub description: String,
    pub accent: String,
    pub presence: String,
    pub activity: String,
    pub tags: Vec<String>,
    #[serde(rename = "bannerTitle")]
    pub banner_title: String,
    #[serde(rename = "bannerSubtitle")]
    pub banner_subtitle: String,
    pub fields: Vec<ProfileField>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ProfileField {
    pub key: String,
    pub label: String,
    pub value: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Member {
    pub id: String,
    pub username: String,
    #[serde(rename = "displayName")]
    pub display_name: String,
    #[serde(rename = "joinedDaysAgo")]
    pub joined_days_ago: u32,
    pub roles: Vec<String>,
    pub boosts: u32,
    pub coins: u32,
    pub level: u32,
    pub verified: bool,
    pub online: bool,
    #[serde(rename = "lastSeenHoursAgo")]
    pub last_seen_hours_ago: u32,
    #[serde(rename = "avatarHue")]
    pub avatar_hue: u32,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ActivityPoint {
    pub hour: u32,
    pub messages: u32,
    #[serde(rename = "voiceMinutes")]
    pub voice_minutes: u32,
}

#[derive(Debug, Clone, Deserialize)]
pub struct EventItem {
    pub id: String,
    pub time: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub text: String,
    pub tone: String,
}

/// Lädt die eingebetteten Daten, prüft die Prüfsumme und die erwarteten Mengen.
pub fn load_verified() -> Data {
    let digest = Sha256::digest(SHARED_DATA_JSON.as_bytes());
    let hex: String = digest.iter().map(|b| format!("{b:02x}")).collect();
    assert_eq!(
        hex, SHARED_DATA_SHA256,
        "Embedded shared data.json does not match the expected SHA-256"
    );
    let data: Data = serde_json::from_str(SHARED_DATA_JSON)
        .unwrap_or_else(|err| panic!("shared data.json is not valid: {err}"));
    assert!(data.meta.synthetic, "shared data must be marked synthetic");
    assert_eq!(data.modules.len(), 33, "expected 33 fachliche Module");
    assert_eq!(data.members.len(), 72, "expected 72 synthetic members");
    assert_eq!(data.booster_roles.len(), 16, "expected 16 booster role rows");
    assert_eq!(data.accents.len(), 5, "expected 5 accent colors");
    assert_eq!(data.navigation.len(), 5, "expected 5 navigation entries");
    assert_eq!(data.table_rows, 500, "expected 500 table rows");
    data
}
