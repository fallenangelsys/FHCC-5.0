#!/usr/bin/env node
/**
 * FHCC 5.0 – lesende Bestandsaufnahme des bestehenden FHCC-Quellstands.
 *
 * Liest ausschließlich (keine Schreibzugriffe, keine Prozesse, keine Tests) den
 * Altbestand und schreibt eine maschinenlesbare Zusammenfassung nach
 * research/EXISTING-FHCC-INVENTORY.json. Absolute lokale Pfade werden nicht
 * gespeichert.
 *
 * Aufruf:
 *   node scripts/inventory-existing.mjs --legacy "<Pfad zum alten FHCC-Projekt>"
 *   (oder Umgebungsvariable FHCC_LEGACY_ROOT)
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(ROOT, 'research', 'EXISTING-FHCC-INVENTORY.json');
const argIndex = process.argv.indexOf('--legacy');
const LEGACY = resolve(argIndex > -1 ? process.argv[argIndex + 1] : (process.env.FHCC_LEGACY_ROOT || ''));
if (!LEGACY || !existsSync(join(LEGACY, 'package.json'))) {
  console.error('Legacy-Pfad fehlt oder enthält keine package.json. --legacy <pfad> oder FHCC_LEGACY_ROOT setzen.');
  process.exit(2);
}

const skipDirs = new Set(['node_modules', '.git', 'dist', 'tmp', 'reports', 'shots', 'harness', 'training', 'training-runs']);
function walk(dir, acc = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue;
      walk(join(dir, entry.name), acc);
    } else {
      acc.push(join(dir, entry.name));
    }
  }
  return acc;
}
const lines = (file) => {
  try { return readFileSync(file, 'utf8').split(/\r?\n/).length; } catch { return 0; }
};
const rel = (file) => relative(LEGACY, file).replace(/\\/g, '/');
const exists = (p) => existsSync(join(LEGACY, p));

const pkg = JSON.parse(readFileSync(join(LEGACY, 'package.json'), 'utf8'));
const srcFiles = walk(join(LEGACY, 'src'));
const desktopFiles = walk(join(LEGACY, 'desktop'));
const testFiles = walk(join(LEGACY, 'tests'));
const scriptFiles = walk(join(LEGACY, 'scripts'));

const { featureCards } = await import(pathToFileURL(join(LEGACY, 'src/defaultConfig.js')).href);

const dashboardSource = readFileSync(join(LEGACY, 'src/dashboard.js'), 'utf8');
const routes = [...dashboardSource.matchAll(/\b(?:app|router|api)\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]/g)]
  .map((m) => ({ method: m[1].toUpperCase(), path: m[2] }));
const mainSource = readFileSync(join(LEGACY, 'desktop/main.cjs'), 'utf8');
const ipcHandlers = [...mainSource.matchAll(/ipcMain\.(handle|on)\(\s*['"]([^'"]+)['"]/g)]
  .map((m) => ({ kind: m[1], channel: m[2] }));
const preloadSource = readFileSync(join(LEGACY, 'desktop/preload.cjs'), 'utf8');
const preloadChannels = [...preloadSource.matchAll(/ipcRenderer\.(invoke|send)\(\s*['"]([^'"]+)['"]/g)]
  .map((m) => ({ kind: m[1], channel: m[2] }));

const mandatory = JSON.parse(readFileSync(join(LEGACY, 'scripts/mandatory-checks.json'), 'utf8'));

// Zuordnung der fachlichen Module zu Quelldateien, Renderer-Dateien, Tests und Routen.
const moduleMap = {
  accountGuard: { files: ['src/features/accountGuard.js', 'src/runtime/accountGuardConfig.js'], renderer: ['desktop/renderer/app.js'], testHints: ['account-guard'] },
  botProfile: { files: ['src/index.js', 'src/defaultConfig.js'], renderer: ['desktop/renderer/app.js'], testHints: ['module-'] },
  customRichPresence: { files: ['src/features/customRichPresence.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  instantBanWords: { files: ['src/features/instantBanWords.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  general: { files: ['src/index.js', 'src/defaultConfig.js'], renderer: ['desktop/renderer/app.js'], testHints: ['module-'] },
  moderation: { files: ['src/features/moderation.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  imageModeration: { files: ['src/features/imageModeration/'], renderer: ['desktop/renderer/image-moderation-panel.js', 'desktop/renderer/image-moderation.css'], testHints: ['image-moderation'] },
  welcomeFarewell: { files: ['src/features/welcomeFarewell.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  birthdays: { files: ['src/features/birthdays.js', 'src/features/birthdaysDate.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  autoresponder: { files: ['src/features/autoResponder.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  levels: { files: ['src/features/levels.js'], renderer: ['desktop/renderer/levels-panel.js'], testHints: ['module-'] },
  activityRace: { files: ['src/features/activityRace.js', 'src/features/activityCompletionThreads.js', 'src/features/activityBus.js'], renderer: ['desktop/renderer/activity-race-studio.js'], testHints: ['activity-'] },
  tickets: { files: ['src/features/tickets.js', 'src/features/ticketLifecycle.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  logging: { files: ['src/features/logging.js', 'src/runtime/managedLogChannels.js'], renderer: ['desktop/renderer/app.js'], testHints: ['managed-log'] },
  forumCleaner: { files: ['src/features/forumCleaner.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  steamWorkshop: { files: ['src/features/steamWorkshop.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  advancedDiscord: { files: ['src/features/advancedDiscord/', 'src/features/accounts/'], renderer: ['desktop/renderer/advanced-discord-panel.js', 'desktop/renderer/advanced-module-data.js', 'desktop/renderer/account-management.js'], testHints: ['advanced', 'account', 'analytics', 'boost-rest'] },
  emojiManager: { files: ['src/features/emojiManager.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  voiceChatCleaner: { files: ['src/features/voiceChatCleaner.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  tempVoice: { files: ['src/features/tempVoice.js', 'src/features/tempVoiceRegions.js'], renderer: ['desktop/renderer/temp-voice-ui.js'], testHints: ['temp-voice'] },
  publicCallVote: { files: ['src/features/publicCallVote.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  serverBackup: { files: ['src/features/serverBackup.js'], renderer: ['desktop/renderer/app.js'], testHints: ['testbuild-backup'] },
  memberManagement: { files: ['src/features/memberManagement.js', 'src/features/memberIntelligenceEngine.js', 'src/features/serverContext.js', 'src/features/voiceCoverage.js'], renderer: ['desktop/renderer/server-management.js', 'desktop/renderer/app.js'], testHints: ['overview-data', 'managed-role', 'member-verify-reminder'] },
  autoRole: { files: ['src/features/autoRole.js', 'src/runtime/managedRoleService.js'], renderer: ['desktop/renderer/app.js'], testHints: ['managed-role'] },
  roleSwap: { files: ['src/features/roleSwap.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  counting: { files: ['src/features/counting.js'], renderer: ['desktop/renderer/counting-panel.js'], testHints: [] },
  serverTagTracker: { files: ['src/features/serverTagTracker.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  boostRoles: { files: ['src/features/boostRoles.js', 'src/features/boostSystemIndex.js', 'src/features/boostSource.js'], renderer: ['desktop/renderer/app.js'], testHints: ['boost'] },
  heavenEconomy: { files: ['src/features/heavenEconomy.js'], renderer: ['desktop/renderer/economy-panel-studio.js', 'desktop/renderer/app.js'], testHints: ['economy', 'vip', 'boost-economy'] },
  antiraid: { files: ['src/features/antiraid.js'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  memberVerify: { files: ['src/features/memberVerify.js', 'src/features/verify/'], renderer: ['desktop/renderer/verify-panel.js', 'desktop/renderer/verify-v5-studio.js'], testHints: ['verify'] },
  botUpdates: { files: ['src/features/botUpdates.js', 'src/features/bot-changelog.json'], renderer: ['desktop/renderer/app.js'], testHints: [] },
  roleSaver: { files: ['src/features/roleSaver.js'], renderer: ['desktop/renderer/app.js'], testHints: ['role-recovery'] },
  inactiveReminder: { files: ['src/features/inactiveReminder.js', 'src/features/voiceCoverage.js', 'src/features/voiceLogImport.js'], renderer: ['desktop/renderer/inactive-reminder-panel.js'], testHints: [] },
};

// Klassifizierung A–F (Vorschlag, Owner entscheidet).
const classification = {
  accountGuard: 'B', botProfile: 'B', customRichPresence: 'F', instantBanWords: 'B', general: 'B', moderation: 'B',
  imageModeration: 'B', welcomeFarewell: 'B', birthdays: 'B', autoresponder: 'F', levels: 'B', activityRace: 'B',
  tickets: 'A', logging: 'A', forumCleaner: 'A', steamWorkshop: 'F', advancedDiscord: 'D', emojiManager: 'F',
  voiceChatCleaner: 'A', tempVoice: 'B', publicCallVote: 'F', serverBackup: 'B', memberManagement: 'B',
  autoRole: 'A', roleSwap: 'F', counting: 'B', serverTagTracker: 'B', boostRoles: 'C', heavenEconomy: 'B',
  antiraid: 'B', memberVerify: 'B', botUpdates: 'A', roleSaver: 'A', inactiveReminder: 'B',
};

const testNames = testFiles.filter((f) => f.endsWith('.test.js')).map(rel);
const testFor = (hints) => testNames.filter((name) => hints.some((hint) => name.toLowerCase().includes(hint)));

const modules = featureCards.map((feature) => {
  const map = moduleMap[feature.id] || { files: [], renderer: [], testHints: [] };
  return {
    id: feature.id,
    title: feature.title,
    system: feature.system === true,
    kind: feature.system === true ? 'infrastruktur' : 'fachlich',
    fieldCount: (feature.fields || []).length,
    fieldKeys: (feature.fields || []).map((f) => f.key),
    classification: classification[feature.id] || 'F',
    sourceFiles: map.files,
    sourceFilesPresent: map.files.map((p) => exists(p)),
    rendererFiles: map.renderer,
    tests: testFor(map.testHints),
    description: feature.description,
  };
});

const testGroups = {
  verify: testNames.filter((n) => n.includes('verify')),
  halo: testNames.filter((n) => n.includes('halo')),
  boosts: testNames.filter((n) => n.includes('boost')),
  accounts: testNames.filter((n) => n.includes('account') || n.includes('presence')),
  moduleStudio: testNames.filter((n) => n.includes('module-') || n.includes('studio')),
  dashboardDesktop: testNames.filter((n) => n.includes('dashboard/') || n.includes('desktop/') || n.includes('app-window') || n.includes('system-diagnostics')),
  other: [],
};
const grouped = new Set(Object.entries(testGroups).filter(([k]) => k !== 'other').flatMap(([, v]) => v));
testGroups.other = testNames.filter((n) => !grouped.has(n));

const debt = [
  { id: 'TD-01', title: 'Monolithischer Bot-Prozess', evidence: 'src/index.js', detail: 'Gateway, Express-Dashboard (168 Routen), Module und SQLite-Zugriffe laufen in einem Node-Prozess; ein blockierender Aufruf bremst alles.', severity: 'hoch' },
  { id: 'TD-02', title: 'Übergroße Einzeldateien', evidence: 'desktop/renderer/app.js, ui-desktop.css, ui-base.css, src/features/memberVerify.js, src/features/boostRoles.js, src/index.js', detail: `app.js ${lines(join(LEGACY, 'desktop/renderer/app.js'))} Zeilen, ui-desktop.css ${lines(join(LEGACY, 'desktop/renderer/ui-desktop.css'))}, ui-base.css ${lines(join(LEGACY, 'desktop/renderer/ui-base.css'))}, memberVerify.js ${lines(join(LEGACY, 'src/features/memberVerify.js'))}, src/index.js ${lines(join(LEGACY, 'src/index.js'))}.`, severity: 'hoch' },
  { id: 'TD-03', title: 'Drei konkurrierende Boost-Wahrheiten', evidence: 'src/features/boostRoles.js, boostSystemIndex.js, advancedDiscordService.js', detail: 'premiumSince/Systemrolle, Boost-Nachrichtenindex und Abo-Baseline werden getrennt interpretiert; eine Quelle pro Kennzahl ist nicht durchgesetzt.', severity: 'hoch' },
  { id: 'TD-04', title: 'Advanced Discord ist als Modul verpackt', evidence: 'src/defaultConfig.js system:true advancedDiscord', detail: 'Infrastruktur (REST, Cache, Capabilities, Account-Router) hängt an einer Modulkonfiguration und einem eigenen Panel.', severity: 'hoch' },
  { id: 'TD-05', title: 'Electron-Kopplung des Renderers', evidence: 'desktop/preload.cjs (52 Kanäle), desktop/main.cjs (57 IPC-Handler)', detail: 'Update, Setup, Accounts, Fenster und API-Weiterleitung laufen über Electron-IPC; ein Wechsel braucht eine neue Brücke.', severity: 'mittel' },
  { id: 'TD-06', title: 'Native SQLite-Abhängigkeit (better-sqlite3)', evidence: 'package.json dependencies better-sqlite3 13.0.2, asarUnpack', detail: 'Natives Modul ist an Node-ABI und Electron-Version gebunden; npmRebuild ist deaktiviert, Prebuilds müssen zur Runtime passen.', severity: 'mittel' },
  { id: 'TD-07', title: 'Daten- und Credential-Pfade an Windows-Benutzer gebunden', evidence: 'src/shared/paths.js, %APPDATA%', detail: 'Daten unter %APPDATA%\\FALLEN HEAVEN Control Center; Credentials über DPAPI CurrentUser. Ein Benutzer- oder Rechnerwechsel braucht Export/Import.', severity: 'mittel' },
  { id: 'TD-08', title: 'CSS-Altbestand und mehrere Stylesheets', evidence: 'desktop/renderer/ui-*.css, ui-base.css mit festen Farbwerten', detail: 'ui-desktop.css und ui-base.css sind zusammen über 24.000 Zeilen; Architekturwächter erlaubt nur schrittweises Schrumpfen.', severity: 'mittel' },
  { id: 'TD-09', title: 'Renderer-Zustand nach Fehlern veraltet', evidence: 'desktop/renderer/account-management.js', detail: 'Fehlgeschlagene Aufrufe lassen alte Daten ohne Veraltet-Kennzeichnung stehen (Dokumentenangabe, nicht in dieser Runde neu getestet).', severity: 'mittel' },
  { id: 'TD-10', title: 'Uneinheitliches Fehlerformat', evidence: 'desktop/main.cjs {ok,error}, HTTP-Status, Exceptions', detail: 'Renderer muss drei Fehlerformen kennen.', severity: 'mittel' },
  { id: 'TD-11', title: 'Viele Hintergrund-Timer ohne zentrale Registry', evidence: 'setInterval in 20+ Dateien', detail: 'Intervalle und Lebenszyklen sind über Module verteilt; vollständige Übersicht nur per Suche.', severity: 'mittel' },
  { id: 'TD-12', title: 'Testkatalog und Smoke-Suiten doppelt gepflegt', evidence: 'tests/ (98 Dateien), scripts/mandatory-checks.json (23 Release-Checks)', detail: 'Unit- und Smoke-Ebene überlappen; Pflegeaufwand und Laufzeit steigen.', severity: 'niedrig' },
  { id: 'TD-13', title: 'Ungenutzte/redundante Renderer- und Root-Dateien', evidence: 'Root-Debugreste, ältere CSS-Dateien', detail: 'Debug-Reste und überholte Stylesheets erschweren Orientierung (Dokumentenangabe; nicht vollständig neu geprüft).', severity: 'niedrig' },
  { id: 'TD-14', title: 'Inoffizielle Discord-Benutzeraccount-Nutzung', evidence: 'src/features/advancedDiscord/, src/features/accounts/', detail: 'Zusatzdaten (Boosts, Insights, Invites, Mitglieder) über Benutzeraccount-Tokens; nicht offiziell für Bots unterstützt und mit ToS-/Sperrrisiko.', severity: 'hoch' },
];

const discordInterfaces = {
  official: [
    { name: 'Discord Gateway (discord.js 14.27.0)', usage: 'Bot-Client mit Intents Guilds, GuildMembers, GuildMessages, MessageContent, GuildMessageReactions, GuildVoiceStates, GuildPresences, GuildModeration, DirectMessages, AutoModeration*' },
    { name: 'Discord REST API (Bot-Token)', usage: 'Kanäle, Rollen, Mitglieder, Nachrichten, Embeds, Threads, Emojis, Audit-Log, Moderation; über discord.js' },
    { name: 'Discord OAuth2 (Authorization Code)', usage: 'Dashboard-Login im Systembrowser, Redirect http://127.0.0.1:3000/api/auth/discord/callback' },
    { name: 'Discord RPC (discord-rpc 4.0.1)', usage: 'Custom Rich Presence (optional)' },
    { name: 'Lokales Ollama (127.0.0.1:11434)', usage: 'Halo AI und Bildmoderation; kein Discord-Dienst' },
  ],
  unofficialOrRestricted: [
    { name: 'Discord REST mit Benutzeraccount-Token', usage: 'src/features/advancedDiscord/advancedDiscordApi.js und src/features/accounts/*: /guilds/:id/premium/subscriptions, /powerups, /analytics/*, /invites, /members/supplemental, /users/@me; ausdrücklich KEINE offizielle Bot-Schnittstelle. Nutzung durch Discord für Bots/Benutzerkonten nicht vorgesehen; Risiko für Account-Sperre und ToS-Verstoß.' },
  ],
  removed: [
    { name: 'Cinema / Go-Live-Streaming (Sidecar, Benutzeraccount)', usage: 'Entfernt; src/features/cinema existiert nicht mehr, Konto-Zweck cinema bleibt nur als leerer Altbestand sichtbar.' },
  ],
};

const inventory = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString().slice(0, 10),
  sourceVersion: pkg.version,
  sourceName: pkg.name,
  note: 'Lesende Aufnahme vom 2026-12-18. Keine absoluten lokalen Pfade. Klassifizierung A–F ist ein Vorschlag; der Owner entscheidet.',
  stats: {
    srcFiles: srcFiles.length,
    srcLines: srcFiles.reduce((a, f) => a + lines(f), 0),
    desktopFiles: desktopFiles.length,
    desktopLines: desktopFiles.reduce((a, f) => a + lines(f), 0),
    testFiles: testFiles.length,
    testLines: testFiles.reduce((a, f) => a + lines(f), 0),
    scriptFiles: scriptFiles.length,
    routes: routes.length,
    ipcHandlers: ipcHandlers.length,
    preloadChannels: preloadChannels.length,
    fachlicheModule: modules.filter((m) => !m.system).length,
    systemFeatures: modules.filter((m) => m.system).length,
    testFilesUnit: testNames.length,
  },
  runtimeVersions: {
    packageVersion: pkg.version,
    electron: pkg.devDependencies?.electron,
    electronBuilder: pkg.devDependencies?.['electron-builder'],
    nodeEngine: pkg.engines?.node,
    discordJs: pkg.dependencies?.['discord.js'],
    betterSqlite3: pkg.dependencies?.['better-sqlite3'],
    express: pkg.dependencies?.express,
    helmet: pkg.dependencies?.helmet,
    jsonwebtoken: pkg.dependencies?.jsonwebtoken,
    vitest: pkg.devDependencies?.vitest,
    eslint: pkg.devDependencies?.eslint,
  },
  modules,
  areas: [
    { id: 'dashboard', title: 'Dashboard / Übersicht', implementation: ['desktop/renderer/app.js', 'desktop/renderer/overview-data.js', 'desktop/renderer/index.html'], dataSource: 'GET /api/guilds, /api/live/status, /api/guild/:guildId/stats', electronDependency: 'hoch (Renderer + Preload)', classification: 'C' },
    { id: 'navigation', title: 'Hauptnavigation', implementation: ['desktop/renderer/index.html', 'desktop/renderer/app.js', 'desktop/renderer/nav-drawer.js'], dataSource: 'Renderer-Zustand data-view', electronDependency: 'hoch', classification: 'C' },
    { id: 'serverManagement', title: 'Serververwaltung', implementation: ['desktop/renderer/server-management.js', 'src/features/serverContext.js', 'src/dashboard.js'], dataSource: 'Bot-Cache + Advanced Discord (Server-Account) + lokale DB', electronDependency: 'hoch', classification: 'B' },
    { id: 'memberManagement', title: 'Mitgliederverwaltung / Mitgliederakte', implementation: ['desktop/renderer/server-management.js', 'src/features/memberManagement.js', 'src/features/memberIntelligenceEngine.js'], dataSource: 'Bot + Server-Account + SQLite-Index', electronDependency: 'hoch', classification: 'B' },
    { id: 'boosters', title: 'Booster-Verwaltung', implementation: ['src/features/boostRoles.js', 'src/features/boostSystemIndex.js', 'src/features/boostSource.js', 'src/features/advancedDiscord/'], dataSource: 'Abo-Liste (inoffiziell), premiumSince, Boost-Nachrichtenindex, Baseline', electronDependency: 'niedrig', classification: 'C' },
    { id: 'economy', title: 'Economy (Heaven Coins)', implementation: ['src/features/heavenEconomy.js', 'desktop/renderer/economy-panel-studio.js'], dataSource: 'heaven-economy.json, Bot-Interaktionen, Advanced-Boost-Baseline', electronDependency: 'niedrig', classification: 'B' },
    { id: 'vip', title: 'VIP-System', implementation: ['src/features/heavenEconomy.js', 'desktop/renderer/economy-panel-studio.js'], dataSource: 'heaven-economy.json (vipRoleMappings), VIP-Panels', electronDependency: 'niedrig', classification: 'B' },
    { id: 'roles', title: 'Rollenverwaltung', implementation: ['src/features/autoRole.js', 'src/features/roleSaver.js', 'src/features/roleSwap.js', 'src/runtime/managedRoleService.js', 'src/features/serverContext.js'], dataSource: 'Discord-Rollen (Bot), lokale Stores', electronDependency: 'niedrig', classification: 'B' },
    { id: 'roleSeparators', title: 'Rollentrenner', implementation: ['src/features/boostRoles.js', 'src/features/heavenEconomy.js'], dataSource: 'Discord-Rollen, boost-role-ledger.json, guild-configs.json', electronDependency: 'niedrig', classification: 'B' },
    { id: 'verifyV5', title: 'Verify V5', implementation: ['src/features/memberVerify.js', 'src/features/verify/* (20 Dateien)', 'desktop/renderer/verify-panel.js', 'desktop/renderer/verify-v5-studio.js'], dataSource: 'Discord-Interaktionen/Threads, Halo (Ollama), member-verify.json, verify-transcripts.json, verify-v5-designs.json', electronDependency: 'mittel (Studio im Renderer)', classification: 'B' },
    { id: 'halo', title: 'Halo AI', implementation: ['src/features/halo/* (31 Dateien)', 'desktop/renderer/halo-panel.js', 'desktop/renderer/halo.css'], dataSource: 'Ollama 127.0.0.1:11434, halo.sqlite3, Guild-Konfiguration, Serverwissen', electronDependency: 'mittel (Panel)', classification: 'B' },
    { id: 'haloTestLab', title: 'Halo-Testlabor', implementation: ['src/features/halo/haloTestLab.js', 'desktop/renderer/halo-panel.js'], dataSource: 'Szenarien + Halo-Service, halo-test-lab.json (Export)', electronDependency: 'mittel', classification: 'B' },
    { id: 'haloKnowledge', title: 'Halo-Wissensquellen', implementation: ['src/features/halo/haloKnowledge.js', 'haloFhccKnowledge.js', 'haloKnowledgeGuard.js', 'haloEvidence.js', 'haloModuleFacts.js', 'haloNativeFacts.js'], dataSource: 'Discord-Kanäle (Regeln, öffentliche Infos), Guild-Konfiguration, featureCards, Serverindex', electronDependency: 'niedrig', classification: 'B' },
    { id: 'embedStudio', title: 'Embed Studio', implementation: ['desktop/renderer/app.js', 'desktop/renderer/module-embed-studio.js', 'desktop/renderer/studio-components.js', 'desktop/renderer/studio-json-import.js', 'src/runtime/moduleEmbed*.js', 'src/runtime/persistentEmbedService.js'], dataSource: 'module-embeds (Guild-Konfiguration), lokale Bilder, Discord-Embeds', electronDependency: 'hoch', classification: 'B' },
    { id: 'websiteStudio', title: 'Website Studio (Web-Editor / öffentliche Web-Oberfläche)', implementation: ['desktop/renderer/web-editor.js', 'web-editor.html', 'web-editor.css', 'src/webEditorStore.js', 'src/webEditorImages.js', 'src/webEditorImagesRouter.js', 'desktop/renderer/web-view.js'], dataSource: 'web-editor.json (Positionen), lokale Bilder', electronDependency: 'hoch (WebView/Editor-Fenster)', classification: 'F' },
    { id: 'accountManagement', title: 'Account-Verwaltung', implementation: ['src/features/accounts/* (8 Dateien)', 'desktop/renderer/account-management.js'], dataSource: 'accounts.sqlite3, DPAPI-Token je Account, account_usage', electronDependency: 'hoch (IPC accounts:*)', classification: 'B' },
    { id: 'advancedDiscord', title: 'Erweiterte Discord-Integration', implementation: ['src/features/advancedDiscord/* (8 Dateien)', 'src/features/accounts/accountTaskRouter.js', 'src/features/accounts/presenceRuntime.js'], dataSource: 'Benutzeraccount-Token (inoffiziell), advanced-discord.sqlite3', electronDependency: 'mittel (über Accounts-IPC)', classification: 'D' },
    { id: 'cinema', title: 'Cinema (entfernt)', implementation: ['entfernt; src/features/cinema nicht vorhanden', 'Konto-Zweck cinema bleibt als leerer Altbestand'], dataSource: 'keine', electronDependency: 'keine', classification: 'E' },
    { id: 'system', title: 'Systemverwaltung', implementation: ['desktop/main.cjs', 'desktop/renderer/system-center.js', 'desktop/renderer/app.js'], dataSource: 'IPC app:*, Update-Einstellungen, Laufzeitstatus', electronDependency: 'sehr hoch', classification: 'C' },
    { id: 'diagnostics', title: 'Diagnose / Live-Diagnose', implementation: ['src/runtime/liveDiagnostics.js', 'desktop/renderer/live-diagnostics.js', 'desktop/main.cjs (app:diagnostics, app:export-diagnostics)'], dataSource: 'Prozessmetriken, /api/live/status, /api/guild/:id/system-events', electronDependency: 'hoch', classification: 'B' },
    { id: 'backups', title: 'Backups', implementation: ['src/features/serverBackup.js', 'desktop/main.cjs (portable-backup)', 'desktop/portable-backup.cjs', 'desktop/renderer/app.js'], dataSource: 'Discord-Serverstruktur, runtime/data, runtime/backups', electronDependency: 'hoch (portable Backup) / niedrig (Server-Backup)', classification: 'B' },
    { id: 'restore', title: 'Wiederherstellung', implementation: ['src/features/serverBackup.js (preview/restore)', 'desktop/portable-backup.cjs (Import transaktional)'], dataSource: 'server-backups/, .fhccbackup', electronDependency: 'mittel', classification: 'B' },
    { id: 'settings', title: 'Einstellungen', implementation: ['src/defaultConfig.js', 'src/storage.js', 'desktop/renderer/app.js', 'desktop/main.cjs (app:update-settings u. a.)'], dataSource: 'guild-configs.json, startup-settings.json, update-settings.json, window-state.json', electronDependency: 'hoch', classification: 'C' },
    { id: 'notifications', title: 'Benachrichtigungen', implementation: ['desktop/renderer/app.js (toast)', 'desktop/renderer/dialog-manager.js'], dataSource: 'Renderer-Ereignisse; kein zentraler Benachrichtigungsdienst', electronDependency: 'hoch', classification: 'C' },
    { id: 'events', title: 'Ereignisverwaltung', implementation: ['src/features/activityBus.js', 'src/features/activityRace.js', 'src/features/logging.js', 'src/runtime/guildLifecycleHooks.js', 'src/runtime/discord-event-bridge.cjs'], dataSource: 'Gateway-Ereignisse, activity-bus.sqlite3, system-events', electronDependency: 'niedrig', classification: 'B' },
    { id: 'logs', title: 'Protokolle', implementation: ['desktop/main.cjs (app:logs, app:export-diagnostics)', 'src/features/logging.js', 'src/runtime/quietLog.js', 'src/runtime/slowOperationLog.js'], dataSource: 'runtime/logs (main-process.log, bot-crash.log, launcher), Discord-Logkanäle', electronDependency: 'hoch (Desktop-Logs)', classification: 'B' },
    { id: 'permissions', title: 'Berechtigungen', implementation: ['src/dashboard.js (requireAuth, requireGuildAccess)', 'src/features/halo/haloPermissions.js', 'src/features/memberManagement.js', 'desktop/main.cjs (Control-Token)'], dataSource: 'Discord-OAuth-Sitzung (JWT-Cookie), Guild-Bindung, Control-Token, konfigurierte Admin-/Moderator-Rollen', electronDependency: 'mittel', classification: 'B' },
    { id: 'installer', title: 'Installer', implementation: ['package.json build (electron-builder 26.15.7, NSIS)', 'scripts/*release*', 'scripts/generate-update-manifest.cjs'], dataSource: 'dist/FHCC-Setup-<version>-x64.exe, app.asar', electronDependency: 'sehr hoch', classification: 'C' },
    { id: 'updates', title: 'Updates', implementation: ['desktop/update-check.cjs', 'desktop/update-source.cjs', 'src/features/botUpdates.js', 'desktop/main.cjs (app:check-update, app:install-update)'], dataSource: 'GitHub Releases / latest.yml (Version, Größe, SHA-512)', electronDependency: 'hoch (App-Update) / niedrig (Bot-Hinweise)', classification: 'B' },
    { id: 'backgroundServices', title: 'Hintergrunddienste', implementation: ['desktop/process-supervisor.cjs', 'src/runtime/launcher.cjs', 'src/index.js', 'setInterval in 20+ Modulen', 'Watchdog (scripts/windows-server, FHCC-Server)'], dataSource: 'Health-Heartbeat, bot.lock, Windows-Aufgabenplanung/Watchdog', electronDependency: 'mittel (Supervisor im Main-Prozess)', classification: 'B' },
  ],
  tests: {
    unitFiles: testNames,
    groups: testGroups,
    mandatoryChecks: {
      release: (mandatory.release || []).map((c) => c.name),
      acceptance: (mandatory.acceptance || []).map((c) => c.name),
      manual: (mandatory.manual || []).map((c) => c.name),
      additional: (mandatory.additional || []).map((c) => c.name),
    },
    note: 'Unit-Tests: Vitest. Zusätzlich viele Smoke-Skripte unter scripts/ (nicht alle hier einzeln aufgeführt). In dieser Phase wurden keine Tests ausgeführt (nur Inventar).',
  },
  techDebt: debt,
  discordInterfaces,
  ipcChannels: ipcHandlers,
  preloadChannels,
  routePrefixes: routes.reduce((acc, r) => {
    const key = r.path.split('/').slice(0, 3).join('/');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {}),
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(inventory, null, 2) + '\n', 'utf8');
console.log(`written ${rel(OUT)} modules=${modules.length} fachlich=${inventory.stats.fachlicheModule} routes=${routes.length} ipc=${ipcHandlers.length} tests=${testNames.length}`);
