import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(repoRoot, 'scripts', 'build-articles-index.mjs');
const committedDir = path.join(repoRoot, 'src', 'assets', 'articles');
const DEFAULT_FILE_DATE = '2026-02-03';

// Runs the script in a temporary project holding the given article files and returns the generated index.
// The script falls back to the modification date of a file, so fileDates sets it by file name.
function buildIndex(files, fileDates = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'articles-'));
  try {
    const dir = path.join(temp, 'src', 'assets', 'articles');
    fs.mkdirSync(dir, { recursive: true });
    for (const [name, content] of Object.entries(files)) {
      const file = path.join(dir, name);
      fs.writeFileSync(file, content);
      const modified = new Date(`${fileDates[name] ?? DEFAULT_FILE_DATE}T12:00:00Z`);
      fs.utimesSync(file, modified, modified);
    }
    execFileSync(process.execPath, [script], { cwd: temp, stdio: 'pipe' });
    return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

// macOS file systems may return names in another Unicode form than the one written.
function normalizeEntry(entry) {
  return Object.fromEntries(
    Object.entries(entry).map(([key, value]) => [key, typeof value === 'string' ? value.normalize('NFC') : value]),
  );
}

// Articles from the same day may come in any order, so entries are compared by file name.
function sortedByFile(entries) {
  return entries.map(normalizeEntry).sort((a, b) => a.file.localeCompare(b.file));
}

describe('build-articles-index', () => {
  it('lists the newest article first and reads metadata from front matter or the file name', () => {
    const index = buildIndex({
      'older.md': '---\ntitle: "Older article"\nslug: custom-slug\ndate: "2025-01-02"\nsummary: "An older summary"\n---\n\nBody\n',
      'Zażółć gęślą.md': 'Body\n',
    }).map(normalizeEntry);

    assert.deepEqual(index, [
      { title: 'Zażółć gęślą', slug: 'zażółć-gęślą', date: '2026-02-03', summary: '', file: 'Zażółć gęślą.md' },
      { title: 'Older article', slug: 'custom-slug', date: '2025-01-02', summary: 'An older summary', file: 'older.md' },
    ]);
  });

  it('matches the index committed for the repository articles', () => {
    const files = Object.fromEntries(
      fs
        .readdirSync(committedDir)
        .filter(name => name.endsWith('.md'))
        .map(name => [name, fs.readFileSync(path.join(committedDir, name), 'utf8')]),
    );
    const committed = JSON.parse(fs.readFileSync(path.join(committedDir, 'index.json'), 'utf8'));

    const committedDates = committed.map(({ date }) => date);
    const datesByFile = Object.fromEntries(committed.map(({ file, date }) => [file, date]));

    assert.deepEqual(
      sortedByFile(buildIndex(files, datesByFile)),
      sortedByFile(committed),
      'src/assets/articles/index.json is out of date. Run npm run build-articles.',
    );
    assert.deepEqual(
      committedDates,
      committedDates.toSorted().reverse(),
      'src/assets/articles/index.json does not list the newest article first. Run npm run build-articles.',
    );
  });
});
