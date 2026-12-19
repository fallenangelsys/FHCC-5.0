#!/usr/bin/env node
/**
 * FHCC 5.0 – SQLite-Kompatibilitätsprüfung außerhalb von Electron.
 * Verwendet dieselbe native Bibliothek wie FHCC 4.2 (better-sqlite3 13.0.2)
 * ausschließlich mit isolierten synthetischen Testdatenbanken in einem
 * temporären Verzeichnis. Keine produktiven Datenbanken werden geöffnet.
 */
import Database from 'better-sqlite3';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { writeFileSync as writeOut } from 'node:fs';
import { dirname } from 'node:path';

interface CheckResult {
  name: string;
  status: 'passed' | 'failed';
  detail: string;
  durationMs: number;
}

function errorInfo(error: unknown): { code: string; message: string } {
  if (error && typeof error === 'object') {
    const e = error as { code?: unknown; message?: unknown };
    return { code: typeof e.code === 'string' ? e.code : 'UNKNOWN', message: typeof e.message === 'string' ? e.message : String(error) };
  }
  return { code: 'UNKNOWN', message: String(error) };
}

async function main(): Promise<void> {
  const outIndex = process.argv.indexOf('--out');
  const outFile = outIndex >= 0 ? process.argv[outIndex + 1] : undefined;
  const dir = join(tmpdir(), `fhcc5-sqlite-${process.pid}-${randomBytes(4).toString('hex')}`);
  mkdirSync(dir, { recursive: true });
  const results: CheckResult[] = [];
  let mainDbBytes: number | null = null;

  async function check(name: string, fn: () => void | Promise<void>): Promise<void> {
    const t0 = performance.now();
    try {
      await fn();
      results.push({ name, status: 'passed', detail: 'ok', durationMs: Math.round((performance.now() - t0) * 100) / 100 });
    } catch (error) {
      const info = errorInfo(error);
      results.push({ name, status: 'failed', detail: `${info.code}: ${info.message}`, durationMs: Math.round((performance.now() - t0) * 100) / 100 });
    }
  }

  try {
    let dbPath = '';
    await check('open-read-write', () => {
      dbPath = join(dir, 'main.sqlite3');
      const db = new Database(dbPath);
      db.pragma('journal_mode = WAL');
      db.exec('CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL, coins INTEGER NOT NULL DEFAULT 0);');
      db.prepare('INSERT INTO members (id, name, coins) VALUES (?, ?, ?)').run(1, 'Synthetisches Mitglied A', 120);
      const row = db.prepare('SELECT name, coins FROM members WHERE id = 1').get() as { name: string; coins: number } | undefined;
      if (!row || row.name !== 'Synthetisches Mitglied A' || row.coins !== 120) throw new Error('Gelesene Werte stimmen nicht.');
      db.close();
    });

    await check('transaction-commit', () => {
      const db = new Database(dbPath);
      const insert = db.prepare('INSERT INTO members (id, name, coins) VALUES (?, ?, ?)');
      const tx = db.transaction(() => {
        insert.run(2, 'Synthetisches Mitglied B', 60);
        insert.run(3, 'Synthetisches Mitglied C', 30);
      });
      tx();
      const count = (db.prepare('SELECT COUNT(*) AS c FROM members').get() as { c: number }).c;
      if (count !== 3) throw new Error(`Erwartet 3 Zeilen, erhalten ${count}.`);
      db.close();
    });

    await check('transaction-rollback', () => {
      const db = new Database(dbPath);
      const before = (db.prepare('SELECT COUNT(*) AS c FROM members').get() as { c: number }).c;
      try {
        const tx = db.transaction(() => {
          db.prepare('INSERT INTO members (id, name, coins) VALUES (?, ?, ?)').run(4, 'Rollback-Test', 999);
          throw new Error('Absichtlicher Rollback');
        });
        tx();
      } catch {
        // erwartet
      }
      const after = (db.prepare('SELECT COUNT(*) AS c FROM members').get() as { c: number }).c;
      if (after !== before) throw new Error(`Rollback fehlgeschlagen: vorher ${before}, nachher ${after}.`);
      db.close();
    });

    await check('integrity-check', () => {
      const db = new Database(dbPath);
      const rows = db.pragma('integrity_check') as Array<{ integrity_check: string }>;
      const value = rows[0]?.integrity_check;
      db.close();
      if (value !== 'ok') throw new Error(`integrity_check lieferte: ${String(value)}`);
    });

    let backupPath = '';
    await check('backup', async () => {
      backupPath = join(dir, 'backup.sqlite3');
      const db = new Database(dbPath);
      await db.backup(backupPath);
      db.close();
      if (!existsSync(backupPath)) throw new Error('Sicherung wurde nicht erstellt.');
      const backup = new Database(backupPath, { readonly: true });
      const count = (backup.prepare('SELECT COUNT(*) AS c FROM members').get() as { c: number }).c;
      backup.close();
      if (count !== 3) throw new Error(`Sicherung enthält ${count} statt 3 Zeilen.`);
    });

    await check('restore', () => {
      const restorePath = join(dir, 'restored.sqlite3');
      copyFileSync(backupPath, restorePath);
      const db = new Database(restorePath);
      const integrity = (db.pragma('integrity_check') as Array<{ integrity_check: string }>)[0]?.integrity_check;
      const count = (db.prepare('SELECT COUNT(*) AS c FROM members').get() as { c: number }).c;
      db.close();
      if (integrity !== 'ok' || count !== 3) throw new Error(`Wiederherstellung ungültig (integrity=${String(integrity)}, count=${count}).`);
    });

    await check('locked-database', () => {
      const writer = new Database(dbPath);
      const contender = new Database(dbPath, { timeout: 100 });
      try {
        writer.exec('BEGIN IMMEDIATE;');
        writer.prepare('INSERT INTO members (id, name, coins) VALUES (?, ?, ?)').run(5, 'Sperr-Test', 5);
        let busyCode = '';
        try {
          contender.prepare('INSERT INTO members (id, name, coins) VALUES (?, ?, ?)').run(6, 'Blockiert', 6);
        } catch (error) {
          busyCode = errorInfo(error).code;
        }
        writer.exec('ROLLBACK;');
        if (busyCode !== 'SQLITE_BUSY') throw new Error(`Erwartet SQLITE_BUSY, erhalten: ${busyCode || 'kein Fehler'}`);
      } finally {
        contender.close();
        writer.close();
      }
    });

    await check('corrupted-database', () => {
      const corruptPath = join(dir, 'corrupt.sqlite3');
      writeFileSync(corruptPath, Buffer.from('Dies ist absichtlich keine gültige SQLite-Datei.\n'.repeat(8)));
      let code = '';
      let db: Database.Database | null = null;
      try {
        db = new Database(corruptPath);
        db.prepare('SELECT COUNT(*) FROM members').get();
      } catch (error) {
        code = errorInfo(error).code;
      } finally {
        try { db?.close(); } catch { /* ignorieren */ }
      }
      if (code !== 'SQLITE_NOTADB') throw new Error(`Erwartet SQLITE_NOTADB, erhalten: ${code || 'kein Fehler'}`);
    });
    mainDbBytes = existsSync(join(dir, 'main.sqlite3')) ? statSync(join(dir, 'main.sqlite3')).size : null;
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
    } catch {
      // Windows kann Dateien kurz nach dem Schließen noch sperren; Verzeichnis ist rein temporär.
    }
  }

  const pkg = JSON.parse(readFileSync(resolve(process.cwd(), 'node_modules/better-sqlite3/package.json'), 'utf8')) as { version: string };
  const report = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    environment: {
      runtime: `Node.js ${process.version} (ohne Electron)`,
      platform: process.platform,
      arch: process.arch,
      nativeModule: `better-sqlite3 ${pkg.version}`,
      electronUsed: false,
      database: 'isolierte synthetische Testdatenbanken im temporären Verzeichnis',
    },
    results,
    allPassed: results.every((r) => r.status === 'passed'),
    mainDatabaseBytes: mainDbBytes,
    note: 'Keine produktiven Datenbanken geöffnet oder verändert. Testdatenbanken wurden nach dem Lauf gelöscht.',
  };
  if (outFile) {
    mkdirSync(dirname(resolve(outFile)), { recursive: true });
    writeOut(resolve(outFile), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  }
  console.log(JSON.stringify(report, null, 2));
  if (!report.allPassed) process.exit(1);
}

main().catch((error) => {
  console.error('SQLITE-CHECK FEHLER:', errorInfo(error));
  process.exit(1);
});
