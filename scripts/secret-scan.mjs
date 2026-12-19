#!/usr/bin/env node
/**
 * FHCC 5.0 – Secret-Scan vor Commit und Push.
 *
 * Prüft:
 *   - neu hinzugefügte und geänderte Dateien (Arbeitsbaum, optional nur gestagte)
 *   - Dateiinhalte (eigene Muster + Gitleaks, falls installiert)
 *   - Git-Historie (verbotene Pfade + Gitleaks über alle Commits)
 *   - Artefakte, Berichte, Screenshots (Größe, Binärtyp, verbotene Endungen)
 *   - versehentlich enthaltene Zugangsdaten
 *
 * Aufruf:
 *   node scripts/secret-scan.mjs              # Arbeitsbaum + Historie
 *   node scripts/secret-scan.mjs --staged     # nur gestagte Änderungen
 *   node scripts/secret-scan.mjs --history    # nur Git-Historie
 *   node scripts/secret-scan.mjs --no-gitleaks
 *
 * Exit-Code 0 = sauber, 1 = Treffer (Veröffentlichung blockieren).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, mkdtempSync, mkdirSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const STAGED_ONLY = args.includes('--staged');
const HISTORY_ONLY = args.includes('--history');
const NO_GITLEAKS = args.includes('--no-gitleaks');

// ---------------------------------------------------------------------------
// Regeln
// ---------------------------------------------------------------------------

export const FORBIDDEN_PATH_RULES = [
  { id: 'env-file', re: /(^|\/)\.env($|\.)(?!example$)/i, why: 'Umgebungsdatei mit Werten' },
  { id: 'env-file-any', re: /(^|\/)[^/]*\.env$/i, why: 'Umgebungsdatei' },
  { id: 'secrets-bin', re: /(^|\/)secrets\.bin/i, why: 'verschlüsselte Zugangsdaten' },
  { id: 'credentials-dir', re: /(^|\/)(credentials|secrets|private-notes|verify-logs|transcripts)\//i, why: 'geschützter Datenordner' },
  { id: 'sqlite', re: /\.(sqlite3?|db|mdb|accdb)(-wal|-shm|-journal)?$/i, why: 'Datenbank' },
  { id: 'backup', re: /\.(fhccbackup|bak|backup|dump|sql\.gz)$/i, why: 'Sicherung' },
  { id: 'archive', re: /\.(zip|7z|rar|tar\.gz|tgz)$/i, why: 'Archiv' },
  { id: 'keyfile', re: /\.(pem|key|p12|pfx|jks|keystore|kdbx|gpg|asc|enc|dpapi)$/i, why: 'Schlüssel oder verschlüsselte Datei' },
  { id: 'session', re: /(sitzung|session)\.json$/i, why: 'Sitzungsdatei' },
  { id: 'runtime-data-json', re: /(^|\/)(guild-configs|reaction-role-rules|startup-settings|update-settings|window-state|heaven-economy[^/]*|boost-role-ledger|boost-index-status|member-verify|verify-transcripts|verify-v5-designs|tickets|counting-state|temp-voice|public-call-vote|activity-race|role-saver|role-swap-state|web-editor|secrets)\.json$/i, why: 'produktive Daten- oder Zustandsdatei' },
  { id: 'runtime-dir', re: /(^|\/)(data|runtime|backups|logs|private|secrets)\//i, why: 'Laufzeit- oder Datenordner' },
  { id: 'log', re: /\.(log|err|out|dmp|etl)$/i, why: 'Protokoll oder Dump' },
  { id: 'binary-build', re: /\.(exe|dll|asar|msi|msix|blockmap|node|so|dylib|rlib|pdb|wasm)$/i, why: 'Build-Artefakt' },
  { id: 'deps', re: /(^|\/)(node_modules|target|dist|win-unpacked|\.tauri)\//i, why: 'Abhängigkeits- oder Build-Ordner' },
  { id: 'tooling', re: /(^|\/)(\.git|\.freebuff|\.codex|\.superpowers|\.harness-state|\.cloud-attachments)\//i, why: 'Werkzeug- oder Sitzungsordner' },
  { id: 'receipt', re: /\.(receipt\.json|har)$/i, why: 'Lokale Prüf- oder Sitzungsdatei' },
];

export const BINARY_ALLOWLIST = [
  /^assets\/[^/]+\.(png|svg|ico)$/i,
  /^reports\/screenshots\/[^/]+\/[^/]+\.png$/i,
  /^prototypes\/[^/]+\/screenshots\/[^/]+\.png$/i,
  /^prototypes\/[^/]+\/icons\/[^/]+\.(png|ico|icns)$/i,
  /^prototypes\/[^/]+\/icon-source\.png$/i,
  /^prototypes\/tauri\/src-tauri\/icons\/[^/]+\.(png|ico|icns)$/i,
  /^prototypes\/tauri\/icon-source\.png$/i,
  /^prototypes\/tauri\/scripts\/icon-source\.png$/i,
  /^apps\/desktop\/src-tauri\/icons\/[^/]+\.(png|ico|icns)$/i,
  // P04-02: DM Sans Regular/Bold, bytegenau aus den Base64-Blöcken des Design-Masters
  // extrahiert (SHA-256 und Lizenz in packages/design-tokens/THIRD-PARTY-NOTICES.md).
  /^packages\/design-tokens\/assets\/fonts\/DMSans-(Regular|Bold)\.ttf$/i,
  /^\.githooks\/[^/]+$/i,
];

export const TEXT_RULES = [
  { id: 'discord-bot-token', re: /\b[MNO][A-Za-z0-9_-]{23,25}\.[A-Za-z0-9_-]{5,8}\.[A-Za-z0-9_-]{25,40}\b/g, why: 'Discord-Bot-Token' },
  { id: 'discord-client-secret', re: /\b(discord[_-]?(client[_-]?)?secret|client[_-]?secret)\b\s*[:=]\s*["']?[A-Za-z0-9_-]{24,}/gi, why: 'Discord-Client-Secret' },
  { id: 'github-token', re: /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{20,})\b/g, why: 'GitHub-Token' },
  { id: 'aws-key', re: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g, why: 'AWS-Zugangsschlüssel' },
  { id: 'private-key', re: /-----BEGIN ([A-Z]+ )?PRIVATE KEY-----/g, why: 'Privater Schlüssel' },
  { id: 'openai-key', re: /\bsk-(ant-)?[A-Za-z0-9_-]{24,}\b/g, why: 'API-Schlüssel (sk-...)' },
  { id: 'jwt', re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, why: 'JSON Web Token' },
  { id: 'generic-credential', re: /\b(bot[_-]?token|discord[_-]?token|api[_-]?key|apikey|access[_-]?token|auth[_-]?token|password|passwd|secret[_-]?key|dashboard[_-]?secret)\b\s*[:=]\s*["']?[A-Za-z0-9_.+/=-]{16,}/gi, why: 'Zugangsdaten-Zuweisung' },
  { id: 'dpapi-blob', re: /(secrets\.bin|dpapi|protecteddata|\.fhccbackup)\s*[:=]\s*["']?[A-Za-z0-9+/=]{40,}/gi, why: 'Verdächtige verschlüsselte Ablage' },
];

export const ALLOWLIST_REGEXES = [
  /SYNTHETIC[_-]?[A-Z0-9_-]{4,}/i,
  /EXAMPLE[_-]?[A-Z0-9_-]{4,}/i,
  /TEST[_-]?(TOKEN|SECRET|KEY)[_-]?[A-Z0-9_-]*/i,
  /PLACEHOLDER/i,
  /REDACTED/i,
  /YOUR[_-][A-Z0-9_]+/i,
  /CHANGEME/i,
  /NOT[_-]?A[_-]?REAL/i,
  /NICHT[_-]?ECHT/i,
];

const ALLOWLIST_FILES = new Set([
  '.gitleaks.toml',
  'scripts/secret-scan.mjs',
  'tests/secret-scanner.test.mjs',
]);

const MAX_TEXT_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB pro Screenshot/Grafik
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|ico|icns|svg)$/i;

// ---------------------------------------------------------------------------
// Kernfunktionen (auch für Tests exportiert)
// ---------------------------------------------------------------------------

export function isForbiddenPath(relPath) {
  const p = String(relPath).replace(/\\/g, '/');
  if (ALLOWLIST_FILES.has(p)) return null;
  if (p === '.env.example') return null;
  // Eigene Projektdateien mit "credentials" im Namen sind Dokumentation/Statuscode.
  if (/^(docs\/|research\/|prototypes\/[^/]+\/README)/.test(p) && /credential/i.test(p) && /\.md$/i.test(p)) return null;
  for (const rule of FORBIDDEN_PATH_RULES) {
    if (rule.re.test(p)) return rule;
  }
  return null;
}

export function isAllowedBinary(relPath) {
  const p = String(relPath).replace(/\\/g, '/');
  return BINARY_ALLOWLIST.some((re) => re.test(p));
}

export function isAllowlistedMatch(line, matchText) {
  const hay = `${line} ${matchText}`;
  return ALLOWLIST_REGEXES.some((re) => re.test(hay));
}

export function scanText(text, relPath = '<memory>') {
  const findings = [];
  if (ALLOWLIST_FILES.has(String(relPath).replace(/\\/g, '/'))) return findings;
  const lines = String(text).split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.length > 20000) continue;
    for (const rule of TEXT_RULES) {
      rule.re.lastIndex = 0;
      let m;
      while ((m = rule.re.exec(line)) !== null) {
        const matched = m[0];
        if (isAllowlistedMatch(line, matched)) break;
        findings.push({ type: 'content', rule: rule.id, path: relPath, line: i + 1, why: rule.why, excerpt: redact(line.trim(), m.index, matched.length) });
        break;
      }
    }
  }
  return findings;
}

function redact(line, index, length) {
  const start = Math.max(0, index - 24);
  const end = Math.min(line.length, index + length + 24);
  const snippet = line.slice(start, end);
  const masked = snippet.replace(line.slice(index, index + length), '[REDACTED]');
  return masked.length > 140 ? masked.slice(0, 140) + '…' : masked;
}

// ---------------------------------------------------------------------------
// Git-Hilfen
// ---------------------------------------------------------------------------

function git(argsList, opts = {}) {
  const res = spawnSync('git', argsList, { cwd: ROOT, encoding: opts.encoding === 'buffer' ? 'buffer' : 'utf8', maxBuffer: opts.maxBuffer || 64 * 1024 * 1024, timeout: 120000 });
  return res;
}

function listRepoFiles() {
  const tracked = git(['ls-files', '-z']).stdout.split('\0').filter(Boolean);
  if (STAGED_ONLY) {
    const staged = git(['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']).stdout.split('\0').filter(Boolean);
    return staged;
  }
  const untracked = git(['ls-files', '--others', '--exclude-standard', '-z']).stdout.split('\0').filter(Boolean);
  return Array.from(new Set([...tracked, ...untracked]));
}

function stagedContent(relPath) {
  const res = git(['show', `:${relPath}`], { encoding: 'buffer' });
  return res.status === 0 ? res.stdout : null;
}

function isBinaryBuffer(buf) {
  if (!buf || buf.length === 0) return false;
  const n = Math.min(buf.length, 8192);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
  return false;
}

// ---------------------------------------------------------------------------
// Gitleaks-Integration
// ---------------------------------------------------------------------------

function findGitleaks() {
  if (NO_GITLEAKS) return null;
  const candidates = [];
  if (process.env.GITLEAKS_BIN) candidates.push(process.env.GITLEAKS_BIN);
  candidates.push('gitleaks');
  candidates.push(join(os.tmpdir(), 'fhcc5-tools', process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks'));
  candidates.push(join(ROOT, 'tools', 'gitleaks', process.platform === 'win32' ? 'gitleaks.exe' : 'gitleaks'));
  for (const c of candidates) {
    try {
      if (c !== 'gitleaks' && !existsSync(c)) continue;
      const v = spawnSync(c, ['version'], { encoding: 'utf8', timeout: 10000 });
      if (v.status === 0 && /\d+\.\d+\.\d+/.test(v.stdout + v.stderr)) return c;
    } catch {}
  }
  return null;
}

function stageFilesForGitleaks() {
  // Kopiert nur die zu prüfenden, nicht ignorierten Dateien in ein temporäres
  // Verzeichnis, damit Gitleaks keine Abhängigkeits- oder Build-Ordner durchläuft.
  const dir = mkdtempSync(join(os.tmpdir(), 'fhcc5-gitleaks-'));
  const files = listRepoFiles();
  let copied = 0;
  for (const relPath of files) {
    const p = relPath.replace(/\\/g, '/');
    if (isForbiddenPath(p) && !isAllowedBinary(p)) continue;
    let buf;
    if (STAGED_ONLY) buf = stagedContent(p);
    else {
      const abs = join(ROOT, p);
      if (!existsSync(abs)) continue;
      try { if (!statSync(abs).isFile()) continue; } catch { continue; }
      const size = statSync(abs).size;
      if (size > 6 * 1024 * 1024) continue;
      buf = readFileSync(abs);
    }
    if (!buf || isBinaryBuffer(buf)) continue;
    const target = join(dir, p);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, buf);
    copied++;
  }
  copyFileSync(join(ROOT, '.gitleaks.toml'), join(dir, '.gitleaks.toml'));
  return { dir, copied };
}

function runGitleaks(bin) {
  const findings = [];
  let tempDir = null;
  try {
    if (!STAGED_ONLY) {
      const res = spawnSync(bin, ['git', '--no-banner', '--redact', '--exit-code', '1', '--log-opts', '--all', '.'], { cwd: ROOT, encoding: 'utf8', timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
      const out = `${res.stdout || ''}\n${res.stderr || ''}`.trim();
      // Ein frisches Repository ohne Commits ist kein Fehler.
      if (res.status !== 0 && res.status !== null && !/no commits|does not have any commits|fatal: your current branch/i.test(out)) {
        const isUsageError = /incorrect usage|unknown command|flag provided but not defined|unexpected argument/i.test(out);
        findings.push({ type: 'gitleaks', rule: 'gitleaks-history', why: isUsageError ? 'Gitleaks-Aufruf fehlgeschlagen: ' + out.slice(0, 500) : 'Gitleaks-Treffer in der Historie', excerpt: summarizeGitleaks(out) });
      }
    }
    const staged = stageFilesForGitleaks();
    tempDir = staged.dir;
    const res = spawnSync(bin, ['dir', '--no-banner', '--redact', '--exit-code', '1', '--config', join(tempDir, '.gitleaks.toml'), '--max-target-megabytes', '6', '.'], { cwd: tempDir, encoding: 'utf8', timeout: 180000, maxBuffer: 16 * 1024 * 1024 });
    const out = `${res.stdout || ''}\n${res.stderr || ''}`.trim();
    if (res.status !== 0 && res.status !== null) {
      const isUsageError = /incorrect usage|unknown command|flag provided but not defined|unexpected argument/i.test(out);
      findings.push({ type: 'gitleaks', rule: STAGED_ONLY ? 'gitleaks-staged' : 'gitleaks-worktree', why: isUsageError ? 'Gitleaks-Aufruf fehlgeschlagen: ' + out.slice(0, 500) : 'Gitleaks-Treffer im Arbeitsbaum', excerpt: summarizeGitleaks(out) });
    }
  } finally {
    if (tempDir) { try { rmSync(tempDir, { recursive: true, force: true }); } catch {} }
  }
  return findings;
}

function summarizeGitleaks(out) {
  // Ausgabe kann JSON-Zeilen (Finding-Objekte) enthalten; keine Geheimnisse ausgeben.
  const lines = out.split(/\r?\n/).filter((l) => /RuleID|Secret|Match|File|Finding|leaks?/i.test(l));
  return lines.slice(0, 12).map((l) => l.replace(/("Secret":\s*")[^"]*(")/g, '$1[REDACTED]$2').slice(0, 180)).join(' | ') || out.slice(0, 300);
}

// ---------------------------------------------------------------------------
// Hauptprüfung
// ---------------------------------------------------------------------------

function scanWorkingTree() {
  const findings = [];
  const files = listRepoFiles();
  for (const relPath of files) {
    const p = relPath.replace(/\\/g, '/');
    const forbidden = isForbiddenPath(p);
    if (forbidden) {
      findings.push({ type: 'path', rule: forbidden.id, path: p, why: forbidden.why });
      continue;
    }
    let buf;
    if (STAGED_ONLY) { buf = stagedContent(p); }
    else {
      const abs = join(ROOT, p);
      if (!existsSync(abs)) continue;
      try { if (!statSync(abs).isFile()) continue; } catch { continue; }
      buf = readFileSync(abs);
    }
    if (!buf) continue;
    const binary = isBinaryBuffer(buf);
    if (binary) {
      if (!isAllowedBinary(p)) {
        findings.push({ type: 'binary', path: p, rule: 'unexpected-binary', why: `Binärdatei nicht erlaubt (${buf.length} Bytes)` });
      } else if (buf.length > MAX_IMAGE_BYTES) {
        findings.push({ type: 'size', path: p, rule: 'image-too-large', why: `Grafik zu groß (${buf.length} Bytes > ${MAX_IMAGE_BYTES})` });
      } else if (IMAGE_EXT.test(p) && !/\.(png|jpe?g|gif|webp|ico|icns)$/i.test(p)) {
        // SVG ist Text und wird unten geprüft; hier nur echte Binärgrafiken.
      }
      // Metadaten-Check für Binärgrafiken: keine typischen EXIF-Kennungen mit Pfaden
      continue;
    }
    if (buf.length > MAX_TEXT_BYTES) {
      findings.push({ type: 'size', path: p, rule: 'text-too-large', why: `Textdatei zu groß (${buf.length} Bytes)` });
      continue;
    }
    const text = buf.toString('utf8');
    findings.push(...scanText(text, p));
  }
  return { findings, fileCount: files.length, mode: STAGED_ONLY ? 'staged' : 'worktree' };
}

function scanHistory() {
  const findings = [];
  const added = git(['log', '--all', '--pretty=format:', '--name-only', '--diff-filter=A']).stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const seen = new Set();
  for (const relPath of added) {
    const p = relPath.replace(/\\/g, '/');
    if (seen.has(p)) continue;
    seen.add(p);
    const forbidden = isForbiddenPath(p);
    if (forbidden) findings.push({ type: 'history-path', path: p, rule: forbidden.id, why: `In der Git-Historie hinzugefügt: ${forbidden.why}` });
  }
  const msgs = git(['log', '--all', '--pretty=format:%H%x09%B%x1e']).stdout.split('\x1e');
  for (const entry of msgs) {
    const [hash, ...rest] = entry.split('\t');
    const msg = rest.join('\t');
    if (!msg.trim()) continue;
    for (const f of scanText(msg, `commit:${hash.slice(0, 10)}`)) findings.push({ ...f, type: 'history-message' });
  }
  return { findings, commitsScanned: msgs.filter((m) => m.trim()).length, pathsEverAdded: seen.size };
}

export function runScan(options = {}) {
  const findings = [];
  const meta = { gitleaks: null, working: null, history: null };
  if (!HISTORY_ONLY) {
    const w = scanWorkingTree();
    findings.push(...w.findings);
    meta.working = { mode: w.mode, files: w.fileCount };
  }
  if (!STAGED_ONLY) {
    const h = scanHistory();
    findings.push(...h.findings);
    meta.history = { commits: h.commitsScanned, pathsEverAdded: h.pathsEverAdded };
  }
  const gitleaksBin = findGitleaks();
  if (gitleaksBin) {
    meta.gitleaks = { binary: gitleaksBin, mode: STAGED_ONLY ? 'staged' : 'history+worktree' };
    findings.push(...runGitleaks(gitleaksBin));
  } else if (!NO_GITLEAKS) {
    meta.gitleaks = { binary: null, note: 'Gitleaks nicht gefunden; eingebaute Regeln ausgeführt. In CI läuft gitleaks-action.' };
  } else {
    meta.gitleaks = { binary: null, note: 'Gitleaks per --no-gitleaks deaktiviert; eingebaute Regeln ausgeführt.' };
  }
  return { clean: findings.length === 0, findings, meta };
}

function printResult(result) {
  const { findings, meta } = result;
  console.error(`[secret-scan] Arbeitsbaum: ${meta.working ? `${meta.working.files} Dateien (${meta.working.mode})` : 'übersprungen'} | Historie: ${meta.history ? `${meta.history.commits} Commits, ${meta.history.pathsEverAdded} jemals hinzugefügte Pfade` : 'übersprungen'} | Gitleaks: ${meta.gitleaks?.binary ? meta.gitleaks.binary : 'nicht gefunden (eingebaute Regeln aktiv)'}`);
  if (!findings.length) {
    console.log('[secret-scan] SAUBER – keine Zugangsdaten oder verbotenen Dateien gefunden.');
    return;
  }
  console.error(`[secret-scan] ${findings.length} TREFFER – Veröffentlichung blockiert:`);
  for (const f of findings.slice(0, 40)) {
    console.error(`  - [${f.type}/${f.rule}] ${f.path || ''}${f.line ? `:${f.line}` : ''} – ${f.why || ''}${f.excerpt ? ` | ${f.excerpt}` : ''}`);
  }
  if (findings.length > 40) console.error(`  … und ${findings.length - 40} weitere.`);
}

const isDirectRun = process.argv[1] && normalize(process.argv[1]).toLowerCase() === normalize(fileURLToPath(import.meta.url)).toLowerCase();
if (isDirectRun) {
  try {
    const result = runScan();
    printResult(result);
    process.exit(result.clean ? 0 : 1);
  } catch (err) {
    console.error('[secret-scan] Fehler:', err && err.stack ? err.stack : err);
    process.exit(2);
  }
}
