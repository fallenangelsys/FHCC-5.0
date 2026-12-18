#!/usr/bin/env node
/**
 * FHCC 5.0 – deterministischer Generator für die synthetischen Protestdaten
 * aller drei Technologie-Prototypen (Electron, Tauri, GPUI).
 *
 * Es werden ausschließlich erfundene Daten erzeugt. Keine echten Discord-IDs,
 * keine Namen realer Mitglieder, keine Tokens, keine produktiven Inhalte.
 *
 * Aufruf: node scripts/generate-shared-data.mjs [--check]
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'prototypes', 'shared', 'data.json');

// Fester Seed: deterministischer PRNG (mulberry32), damit alle Läufe dieselben Daten liefern.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(0x5f0c0de);
const int = (min, max) => min + Math.floor(rnd() * (max - min + 1));

// Die 33 fachlichen Module des bestehenden FHCC (Stand 4.2.1-test.7, src/defaultConfig.js).
// Titel sind fachliche Bezeichnungen; Beschreibungen sind eigenständig formuliert.
const MODULES = [
  ['accountGuard', 'Kontoschutz · Auto-Bann', 'Moderation', 'Prüft neue Beitritte auf junge Konten und mehrere Verdachtsmerkmale.'],
  ['botProfile', 'Bot-Profil & Branding', 'Server', 'Name, Avatar, Banner, App-Tags und Präsenz des Bots.'],
  ['customRichPresence', 'Custom Rich Presence', 'Server', 'Eigene Live-Präsenz mit Vorlagen und Mindestabstand.'],
  ['instantBanWords', 'Instant Wort-Ban', 'Moderation', 'Entfernt Mitglieder bei verbotenen Begriffen mit Team-Ausnahmen.'],
  ['general', 'Allgemein', 'Server', 'Basiseinstellungen, Sprache, Präfix und Standardkanäle.'],
  ['moderation', 'Moderationsassistent', 'Moderation', 'Verwarnungen, Timeouts und Incidents mit Rollenprüfung.'],
  ['imageModeration', 'KI-Bildmoderation', 'Moderation', 'Lokale Bildprüfung mit Prüfliste und Teamentscheidung.'],
  ['welcomeFarewell', 'Welcome / Farewell', 'Server', 'Begrüßung und Verabschiedung mit Rollen und Embeds.'],
  ['birthdays', 'Geburtstage', 'Server', 'Tägliche Glückwünsche, Geburtstagsrolle und Schaltjahr-Regel.'],
  ['autoresponder', 'Auto Responder', 'Server', 'Regelbasierte Antworten mit Cooldown und Doppelpost-Schutz.'],
  ['levels', 'Leveling', 'Community', 'Erfahrung für Chat und Sprache mit Levelrollen und Panels.'],
  ['activityRace', 'Aktivitäts-Liga', 'Community', 'Tägliche, wöchentliche und monatliche Ranglisten mit Abschluss-Threads.'],
  ['tickets', 'Support-Tickets', 'Community', 'Ticket-Panel, Modal, Kanal und gesperrter Lebenszyklus.'],
  ['logging', 'Serverprotokoll', 'Server', 'Spiegelt Änderungen als Embeds in Team-Logkanäle.'],
  ['forumCleaner', 'Forum-Cleaner', 'Server', 'Bereinigt ausgewählte Foren nach Regeln und Prüfung.'],
  ['steamWorkshop', 'Steam Workshop', 'Community', 'Veröffentlicht Workshop-Mods als geprüftes Katalog-Embed.'],
  ['emojiManager', 'Emoji-Verwaltung', 'Server', 'Importiert, benennt um und zeigt Emojis mit Historie.'],
  ['voiceChatCleaner', 'Voice-Chat-Cleaner', 'Community', 'Räumt leere oder verwaiste Sprachkanäle auf.'],
  ['tempVoice', 'TempVoice', 'Community', 'Temporäre Sprachkanäle mit Panel, Rechten und Profilen.'],
  ['publicCallVote', 'Public-Call-Moderation', 'Community', 'Abstimmung über öffentliche Sprachrunden mit Sperren.'],
  ['serverBackup', 'Server-Backup', 'System', 'Sichert und vergleicht die Serverstruktur mit Wiederherstellungsvorschau.'],
  ['memberManagement', 'Member Management', 'Server', 'Mitgliedersuche, Rollen, Voice-Aktivität und Mitgliederakte.'],
  ['autoRole', 'Automatische Beitrittsrollen', 'Server', 'Vergibt Rollen nach Regeln bei Beitritt und über Scan-Jobs.'],
  ['roleSwap', 'Rollen-Tausch', 'Server', 'Tauscht Rollen zeitlich begrenzt nach Regelwerk.'],
  ['counting', 'Zähl-Kanal', 'Community', 'Zählspiel mit Regeln, Sperren und Reset.'],
  ['serverTagTracker', 'Server-Tag-Tracker', 'Server', 'Koppelt eine Rolle an den Server-Tag und gleicht ab.'],
  ['boostRoles', 'Booster-Rollen', 'Server', 'Staffelrollen, Farbrollen, Rollentrenner und Boost-Abgleich.'],
  ['heavenEconomy', 'Heaven Coins & VIP', 'Economy', 'Coins, Konten, Transaktionen, VIP-Panels und Boost-Meilensteine.'],
  ['antiraid', 'Raid-Schutz', 'Moderation', 'Erkennt Massenbeitritte und Spam und greift schwellenbasiert ein.'],
  ['memberVerify', 'Mitglieder-Verifizierung', 'Server', 'Verify V5: Interaktion, Gespräch, Prüfung, Entscheidung, Journal.'],
  ['botUpdates', 'Bot-Updates', 'System', 'Update-Hinweise und Changelog als Discord-Panel.'],
  ['roleSaver', 'Rollen-Saver', 'Server', 'Sichert Rollen und stellt sie nach einem Rejoin wieder her.'],
  ['inactiveReminder', 'Inaktivitäts-Erinnerung', 'Community', 'Ermittelt inaktive Mitglieder anhand belegter Voice-Abdeckung.'],
];

const STATUSES = ['ready', 'running', 'attention', 'blocked', 'ready', 'ready', 'attention'];
const ICONS = ['◆', '✦', '✧', '❖', '▲', '●', '◇', '⬢', '☾', '★', '✶', '⬣'];

const modules = MODULES.map(([id, title, category, description], i) => {
  const enabled = i % 7 !== 5;
  return {
    id,
    title,
    category,
    description,
    enabled,
    status: enabled ? STATUSES[i % STATUSES.length] : 'disabled',
    fields: 3 + ((i * 7) % 37),
    icon: ICONS[i % ICONS.length],
    version: `1.${i % 5}.${i % 3}`,
  };
});

const ACCENTS = [
  { id: 'aurora', name: 'Aurora', color: '#7C5CFF', glow: '#A78BFA' },
  { id: 'ember', name: 'Ember', color: '#FF7A45', glow: '#FDBA74' },
  { id: 'abyss', name: 'Abyss', color: '#2DD4BF', glow: '#5EEAD4' },
  { id: 'rose', name: 'Rose', color: '#F472B6', glow: '#F9A8D4' },
  { id: 'gold', name: 'Gold', color: '#F5B942', glow: '#FDE68A' },
];

const BOOSTER_ROLES = [
  ['Staubflügel', 1, 1, '#8B95A5'],
  ['Silberflügel', 2, 2, '#C0C7D1'],
  ['Goldflügel', 4, 3, '#F5B942'],
  ['Platinflügel', 7, 4, '#7DD3FC'],
  ['Obsidianflügel', 10, 5, '#6D5BD0'],
  ['Seraphflügel', 14, 6, '#F472B6'],
  ['Erzengel', 20, 7, '#FF7A45'],
  ['Lichtbringer', 30, 8, '#FDE68A'],
];
const boosterRoles = [];
let brId = 1;
for (const [name, requirement, tier, color] of BOOSTER_ROLES) {
  boosterRoles.push({
    id: `br-${String(brId++).padStart(2, '0')}`,
    name,
    kind: 'tier',
    tier,
    requirement,
    color,
    holders: Math.max(1, Math.round(42 / (tier + 0.6))),
    position: 100 - tier * 3,
    active: true,
    separator: false,
    note: `${requirement} aktive Boosts benötigt`,
  });
}
const colorRoles = [
  ['Rubinrot', '#E11D48', 9, true],
  ['Amethyst', '#8B5CF6', 7, true],
  ['Smaragd', '#10B981', 5, true],
  ['Saphir', '#3B82F6', 6, true],
  ['Bernstein', '#F59E0B', 4, false],
  ['Mondlicht', '#E5E7EB', 3, false],
];
for (const [name, color, holders, active] of colorRoles) {
  boosterRoles.push({
    id: `br-${String(brId++).padStart(2, '0')}`,
    name: `Farbe · ${name}`,
    kind: 'color',
    tier: 0,
    requirement: 1,
    color,
    holders,
    position: 40 - boosterRoles.length,
    active,
    separator: false,
    note: 'Farbrolle für aktive Booster',
  });
}
boosterRoles.push(
  { id: `br-${String(brId++).padStart(2, '0')}`, name: '────── Booster ──────', kind: 'separator', tier: 0, requirement: 0, color: '#64748B', holders: 0, position: 90, active: true, separator: true, note: 'Rollentrenner (nicht vergebbar)' },
  { id: `br-${String(brId).padStart(2, '0')}`, name: '────── Farbrollen ──────', kind: 'separator', tier: 0, requirement: 0, color: '#64748B', holders: 0, position: 39, active: true, separator: true, note: 'Rollentrenner (nicht vergebbar)' },
);

const FIRST = ['Aurelia', 'Balthasar', 'Cassia', 'Dorian', 'Elara', 'Fenrir', 'Gideon', 'Hesperia', 'Ilias', 'Juna', 'Kael', 'Lyra', 'Marek', 'Nyx', 'Orion', 'Perla', 'Quentin', 'Rhea', 'Sorin', 'Thalia', 'Ulric', 'Vesper', 'Wren', 'Xenia', 'Yorick', 'Zephyr', 'Alba', 'Bram', 'Corin', 'Dahlia'];
const LAST = ['Falkenau', 'Morgenrot', 'Dämmerwald', 'Sternenfeld', 'Nebelsee', 'Lichtfurt', 'Schattenhain', 'Wolkenhöh', 'Eisenklang', 'Mondwacht', 'Tautropfen', 'Sonnenwende', 'Nachtviole', 'Kometenbahn', 'Erdenlied', 'Himmelsleiter'];
const members = [];
for (let i = 0; i < 72; i++) {
  const display = `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + 3) % LAST.length]}`;
  const roles = ['Mitglied'];
  if (i % 3 === 0) roles.push('Verifiziert');
  if (i % 5 === 0) roles.push('Booster');
  if (i % 9 === 0) roles.push('Veteran');
  if (i % 17 === 0) roles.push('Moderation');
  const boosts = i % 5 === 0 ? int(1, 4) : 0;
  members.push({
    id: String(100000000000000000n + BigInt(i * 7919 + 104729)),
    username: `synth_${String(i + 1).padStart(3, '0')}`,
    displayName: display,
    joinedDaysAgo: int(3, 900),
    roles,
    boosts,
    coins: int(0, 48000),
    level: int(1, 92),
    verified: roles.includes('Verifiziert'),
    online: i % 4 === 0,
    lastSeenHoursAgo: int(0, 720),
    avatarHue: (i * 47) % 360,
  });
}

const activity = Array.from({ length: 24 }, (_, h) => ({
  hour: h,
  messages: Math.round(420 + 260 * Math.sin((h / 24) * Math.PI * 2 - 1.2) + int(-70, 70)),
  voiceMinutes: Math.round(180 + 140 * Math.sin((h / 24) * Math.PI * 2 - 2.4) + int(-40, 40)),
}));

const events = [
  { id: 'ev-01', time: '18:42', type: 'moderation', text: 'Verwarnung an synth_014 ausgesprochen', tone: 'warning' },
  { id: 'ev-02', time: '18:31', type: 'booster', text: 'Booster-Abo von synth_021 bestätigt', tone: 'success' },
  { id: 'ev-03', time: '18:20', type: 'verify', text: 'Verify V5 abgeschlossen für synth_033', tone: 'success' },
  { id: 'ev-04', time: '18:04', type: 'economy', text: 'VIP-Panel nach Zeitplan aktualisiert', tone: 'info' },
  { id: 'ev-05', time: '17:58', type: 'system', text: 'Kanalindex inkrementell nachgeführt', tone: 'info' },
  { id: 'ev-06', time: '17:45', type: 'error', text: 'Server-Account nicht verfügbar (Testdaten)', tone: 'danger' },
  { id: 'ev-07', time: '17:30', type: 'backup', text: 'Struktur-Sicherung mit Prüfsumme abgelegt', tone: 'success' },
  { id: 'ev-08', time: '17:12', type: 'moderation', text: 'Raid-Schutz-Schwelle im Beobachtungsmodus', tone: 'warning' },
];

const botProfile = {
  name: 'Fallen Heaven',
  tagline: 'Wo gefallene Engel landen.',
  description: 'Synthetisches Bot-Profil für den Technologievergleich. Keine produktiven Daten.',
  accent: 'aurora',
  presence: 'online',
  activity: 'Beobachtet den Sternenhimmel',
  tags: ['Community', 'Support', 'Economy', 'Verify V5'],
  bannerTitle: 'FALLEN HEAVEN',
  bannerSubtitle: 'CONTROL CENTER · SYNTHETIC PREVIEW',
  fields: [
    { key: 'botProfile.displayName', label: 'Anzeigename', value: 'Fallen Heaven' },
    { key: 'botProfile.status', label: 'Status', value: 'online' },
    { key: 'botProfile.activityText', label: 'Aktivitätstext', value: 'Beobachtet den Sternenhimmel' },
    { key: 'botProfile.accent', label: 'Akzentfarbe', value: 'aurora' },
    { key: 'botProfile.banner', label: 'Banner', value: 'synthetic-gradient-01.png' },
  ],
};

const dashboard = {
  greeting: 'Guten Abend, Owner',
  subtitle: 'Synthetische Vorschau · 18. Dezember 2026',
  stats: [
    { id: 'members', label: 'Mitglieder', value: '1.284', delta: '+12 diese Woche', tone: 'up' },
    { id: 'boosts', label: 'Aktive Boosts', value: '42', delta: '8 Stufen aktiv', tone: 'up' },
    { id: 'coins', label: 'Coins im Umlauf', value: '1.284.500', delta: '24 Transaktionen heute', tone: 'neutral' },
    { id: 'vip', label: 'VIP-Mitglieder', value: '87', delta: '+4 im Monat', tone: 'up' },
    { id: 'verify', label: 'Verify offen', value: '6', delta: '2 in Prüfung', tone: 'warning' },
    { id: 'tickets', label: 'Offene Tickets', value: '3', delta: 'Ältestes: 4 h', tone: 'warning' },
  ],
  health: [
    { id: 'bot', label: 'Bot-Engine', value: 'Verbunden', tone: 'success' },
    { id: 'server', label: 'Server-Account', value: 'Nicht verfügbar (Testdaten)', tone: 'warning' },
    { id: 'halo', label: 'Halo AI', value: 'Bereit · lokales Modell', tone: 'success' },
    { id: 'backup', label: 'Letzte Sicherung', value: 'Heute, 03:10', tone: 'success' },
  ],
};

const data = {
  meta: {
    name: 'FHCC 5.0 Synthetic Comparison Dataset',
    synthetic: true,
    version: '1.0.0',
    generated: '2026-12-18',
    notice: 'Alle Personen, IDs, Rollen, Beträge und Ereignisse sind erfunden. Keine produktiven Daten.',
    tableRows: 500,
  },
  navigation: [
    { id: 'dashboard', label: 'Dashboard', icon: '◈' },
    { id: 'modules', label: 'Module', icon: '⬡' },
    { id: 'boosters', label: 'Booster-Rollen', icon: '✦' },
    { id: 'branding', label: 'Bot & Branding', icon: '☾' },
    { id: 'members', label: 'Mitglieder', icon: '◎' },
  ],
  themes: [
    { id: 'dark', label: 'Dunkel' },
    { id: 'light', label: 'Hell' },
  ],
  accents: ACCENTS,
  dashboard,
  modules,
  boosterRoles,
  botProfile,
  members,
  activity,
  events,
  categories: ['Alle', ...Array.from(new Set(modules.map((m) => m.category)))],
  tableRows: 500,
};

const json = JSON.stringify(data, null, 2) + '\n';
if (process.argv.includes('--check')) {
  const current = readFileSync(OUT, 'utf8');
  const a = createHash('sha256').update(current).digest('hex');
  const b = createHash('sha256').update(json).digest('hex');
  if (a !== b) {
    console.error(`Shared data differs from generator output.\n  file: ${a}\n  gen : ${b}`);
    process.exit(1);
  }
  console.log(`shared data OK sha256=${a} modules=${modules.length} members=${members.length} boosterRoles=${boosterRoles.length}`);
} else {
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, json, 'utf8');
  const hash = createHash('sha256').update(json).digest('hex');
  console.log(`written ${OUT} sha256=${hash} modules=${modules.length} members=${members.length} boosterRoles=${boosterRoles.length}`);
}
