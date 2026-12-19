/**
 * FHCC 5.0 – zentrale Modulregistrierung (33 fachliche Module).
 *
 * Die Registrierung beschreibt Metadaten und den Vertrag jedes Moduls.
 * Sie enthält KEINE fachliche Logik und keine erfundenen Laufzeitzustände:
 * Laufzeitzustände (Dienst, Verfügbarkeit, Aktivierung, Speicher, Fehler)
 * liefert ausschließlich die Engine; fehlende Werte bleiben „unknown“.
 * „advancedDiscord“ (inoffizielle Account-Grunddienste) ist bewusst KEIN
 * fachliches Modul und daher nicht in dieser Registrierung.
 */

export type ModuleClass = 'A' | 'B' | 'C' | 'F';
export type ModuleCategory = 'Support' | 'Moderation' | 'Community' | 'Wirtschaft' | 'Automatisierung' | 'Verwaltung';

export interface ModuleConfigField {
  key: string;
  type: 'boolean' | 'number' | 'string' | 'select';
  label: string;
  required: boolean;
}

export interface ModuleConfigSchema {
  schemaVersion: number;
  fields: readonly ModuleConfigField[];
}

export interface ModuleDescriptor {
  readonly id: string;
  readonly displayName: string;
  readonly description: string;
  readonly category: ModuleCategory;
  readonly icon: string;
  readonly route: string;
  readonly classification: ModuleClass;
  readonly configSchema: ModuleConfigSchema;
  readonly permissions: readonly string[];
  readonly dependencies: readonly string[];
  readonly implementationStatus: 'registered_only';
}

type RawModule = readonly [
  id: string,
  displayName: string,
  category: ModuleCategory,
  classification: ModuleClass,
  icon: string,
  description: string,
];

const RAW_MODULES: readonly RawModule[] = [
  ['tickets', 'Support-Tickets', 'Support', 'A', 'ticket', 'Ticket-Kanäle, Kategorienübersicht und Teamzuweisung für Support-Anfragen.'],
  ['logging', 'Serverprotokoll', 'Moderation', 'A', 'log', 'Protokolliert Serverereignisse wie Nachrichten, Rollen und Kanaländerungen.'],
  ['forumCleaner', 'Forum-Cleaner', 'Moderation', 'A', 'forum', 'Räumt Forum-Beiträge und -Tags nach definierten Regeln auf.'],
  ['voiceChatCleaner', 'Voice-Chat-Cleaner', 'Moderation', 'A', 'voice', 'Entfernt temporäre oder verwaiste Sprachkanäle kontrolliert.'],
  ['autoRole', 'Automatische Beitrittsrollen', 'Automatisierung', 'A', 'role', 'Vergibt Rollen beim Serverbeitritt nach festgelegten Regeln.'],
  ['roleSaver', 'Rollen-Saver', 'Verwaltung', 'A', 'save', 'Sichert Rollenzuweisungen und stellt sie nach einem Ereignis wieder her.'],
  ['botUpdates', 'Bot-Updates', 'Verwaltung', 'A', 'update', 'Verwaltet Update-Hinweise und Versionsinformationen des Bots.'],
  ['accountGuard', 'Kontoschutz · Auto-Bann', 'Moderation', 'B', 'shield', 'Erkennt auffällige neue Konten und bannregeln nach Servervorgaben.'],
  ['activityRace', 'Aktivitäts-Liga', 'Community', 'B', 'trophy', 'Wettbewerbe und Ranglisten zur Serveraktivität über definierte Zeiträume.'],
  ['antiraid', 'Raid-Schutz', 'Moderation', 'B', 'lock', 'Schützt bei Beitrittswellen durch automatische Schutzmaßnahmen.'],
  ['birthdays', 'Geburtstage', 'Community', 'B', 'cake', 'Verwaltet Geburtstage und erinnert im Server an anstehende Termine.'],
  ['botProfile', 'Bot-Profil & Branding', 'Verwaltung', 'B', 'badge', 'Bot-Profil, Statusanzeige und serverbezogene Darstellung.'],
  ['counting', 'Zähl-Kanal', 'Community', 'B', 'hash', 'Spielerischer Zähl-Kanal mit Regeln und Fehlerkorrektur.'],
  ['general', 'Allgemein', 'Verwaltung', 'B', 'settings', 'Allgemeine Servereinstellungen und Grundfunktionen.'],
  ['heavenEconomy', 'Heaven Coins & VIP', 'Wirtschaft', 'B', 'coin', 'Guthaben, Economy-Gutschriften und VIP-Statusverwaltung.'],
  ['imageModeration', 'KI-Bildmoderation', 'Moderation', 'B', 'image', 'Prüft Bilder mit lokalem KI-Modell über Ollama.'],
  ['inactiveReminder', 'Inaktivitäts-Erinnerung', 'Automatisierung', 'B', 'bell', 'Erinnert inaktive Mitglieder nach konfigurierten Zeiträumen.'],
  ['instantBanWords', 'Instant-Wort-Ban', 'Moderation', 'B', 'ban', 'Entfernt Nachrichten mit verbotenen Begriffen und sanktioniert regelbasiert.'],
  ['levels', 'Leveling', 'Community', 'B', 'star', 'Vergibt Erfahrungspunkte und Level für Serveraktivität.'],
  ['memberManagement', 'Member Management', 'Verwaltung', 'B', 'users', 'Werkzeuge zur Mitgliederverwaltung und Rollenzuweisung.'],
  ['memberVerify', 'Mitglieder-Verifizierung / Verify V5', 'Verwaltung', 'B', 'check', 'Verify V5 mit Halo-Ablauf, Teamfreigabe und Abschlussjournal.'],
  ['moderation', 'Moderationsassistent', 'Moderation', 'B', 'gavel', 'Unterstützt das Team bei Moderationsaktionen und Übersicht.'],
  ['serverBackup', 'Server-Backup', 'Verwaltung', 'B', 'archive', 'Sichert Serverstruktur, Rollen und ausgewählte Konfigurationen.'],
  ['serverTagTracker', 'Server-Tag-Tracker', 'Community', 'B', 'tag', 'Erfasst und wertet Server-Tags von Mitgliedern aus.'],
  ['tempVoice', 'TempVoice', 'Community', 'B', 'mic', 'Erstellt temporäre Sprachkanäle je Mitglied und räumt sie auf.'],
  ['welcomeFarewell', 'Welcome / Farewell', 'Community', 'B', 'wave', 'Begrüßt neue Mitglieder und verabschiedet austretende Mitglieder.'],
  ['boostRoles', 'Booster-Rollen', 'Wirtschaft', 'C', 'gem', 'Staffelrollen, Farbrollen und Rollentrenner für Booster; Rollenlogik neu geordnet.'],
  ['autoresponder', 'Auto Responder', 'Automatisierung', 'F', 'reply', 'Beantwortet Auslösebegriffe mit konfigurierten Antworten.'],
  ['customRichPresence', 'Custom Rich Presence', 'Community', 'F', 'activity', 'Zeigt eine benutzerdefinierte Rich Presence für den Bot.'],
  ['emojiManager', 'Emoji-Verwaltung', 'Verwaltung', 'F', 'smile', 'Verwaltet Server-Emojis und übernimmt Emojis kontrolliert.'],
  ['publicCallVote', 'Public-Call-Moderation', 'Moderation', 'F', 'vote', 'Abstimmung über öffentliche Sprachkanäle und Moderation.'],
  ['roleSwap', 'Rollen-Tausch', 'Community', 'F', 'swap', 'Tauscht Rollen zwischen Mitgliedern nach Zustimmung.'],
  ['steamWorkshop', 'Steam Workshop', 'Community', 'F', 'game', 'Bindet Steam-Workshop-Inhalte als Informationsquelle an.'],
];

export const MODULE_CATEGORIES: readonly ModuleCategory[] = ['Support', 'Moderation', 'Community', 'Wirtschaft', 'Automatisierung', 'Verwaltung'];

export const MODULE_REGISTRY: readonly ModuleDescriptor[] = Object.freeze(
  RAW_MODULES.map(([id, displayName, category, classification, icon, description]) =>
    Object.freeze({
      id,
      displayName,
      description,
      category,
      icon,
      route: `/modules/${id}`,
      classification,
      configSchema: Object.freeze({ schemaVersion: 1, fields: Object.freeze([]) }),
      permissions: Object.freeze([`module.${id}.view`, `module.${id}.configure`]),
      dependencies: Object.freeze([]),
      implementationStatus: 'registered_only' as const,
    }),
  ),
);

export const MODULE_COUNT = 33 as const;

export function getModuleDescriptor(id: string): ModuleDescriptor | undefined {
  return MODULE_REGISTRY.find((m) => m.id === id);
}

export function moduleCountByClass(): Record<ModuleClass, number> {
  const counts: Record<ModuleClass, number> = { A: 0, B: 0, C: 0, F: 0 };
  for (const m of MODULE_REGISTRY) counts[m.classification] += 1;
  return counts;
}
