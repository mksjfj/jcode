#!/usr/bin/env node
// Extract user-facing UI strings from jcode, translate to Vietnamese with the
// public Google Translate endpoint, and generate crates/jcode-env/src/i18n.rs.
// Also wires tr() into the central status-notice and help-overlay hooks.
//
// Run from the repo root. Idempotent-ish: rewrites i18n.rs and re-applies
// patches only when they are missing.

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TUI = path.join(ROOT, 'crates/jcode-tui/src');
const CACHE_PATH = path.join(ROOT, '.vi-cache.json');

const EXCLUDE_DIRS = /(\/tests?\/|_tests?\.rs$|_test\.rs$)/;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === 'target' || e.name === '.git') continue;
      walk(p, out);
    } else if (e.name.endsWith('.rs')) {
      out.push(p);
    }
  }
  return out;
}

const files = walk(TUI).filter((p) => !EXCLUDE_DIRS.test(p));

function unescapeRust(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '\\') {
      out += c;
      continue;
    }
    const n = s[++i];
    switch (n) {
      case 'n': out += '\n'; break;
      case 'r': out += '\r'; break;
      case 't': out += '\t'; break;
      case '0': out += '\0'; break;
      case '\\': out += '\\'; break;
      case '"': out += '"'; break;
      case "'": out += "'"; break;
      case 'x': {
        const hex = s.slice(i + 1, i + 3);
        if (/^[0-9a-fA-F]{2}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16));
          i += 2;
        } else out += '\\x';
        break;
      }
      case 'u': {
        const m = /^\{([0-9a-fA-F]+)\}/.exec(s.slice(i + 1));
        if (m) {
          out += String.fromCodePoint(parseInt(m[1], 16));
          i += 1 + m[0].length;
        } else out += '\\u';
        break;
      }
      case '\n':
        // line continuation: skip leading whitespace on next line
        while (i + 1 < s.length && /\s/.test(s[i + 1])) i++;
        break;
      default:
        out += n ?? '';
    }
  }
  return out;
}

const found = new Map(); // english -> Set(source)
function add(s, src) {
  if (!s) return;
  if (s.length < 2 || s.length > 300) return;
  if (!/[a-z]/.test(s)) return;
  if (!/\s/.test(s)) return;
  if (/^[/\\]/.test(s)) return;
  if (/\{[^}]*\}/.test(s) && !/^[A-Z]/.test(s)) {
    // still allow normal sentences with placeholders; just skip template-ish
  }
  if (/^(https?:|JCODE_|SHLVL|TERM)/.test(s)) return;
  if (s.includes('`')) return;
  if (!found.has(s)) found.set(s, new Set());
  found.get(s).add(path.relative(ROOT, src));
}

for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');

  // Status notices: set_status_notice("...")
  for (const m of text.matchAll(/set_status_notice\(\s*"((?:[^"\\]|\\.)*)"\s*\)/gs)) {
    add(unescapeRust(m[1]), f);
  }

  // /help overlay entries: help_entry("...", "...") / key_entry("...", "...")
  for (const m of text.matchAll(/(?:help_entry|key_entry)\(\s*(?:&?(?:[A-Za-z_][\w:]*\s*\([^)]*\)|"[^"]*")|[^,]*?)\s*,\s*"((?:[^"\\]|\\.)*)"\s*\)/gs)) {
    add(unescapeRust(m[1]), f);
  }

  // Registered slash-command descriptions
  for (const m of text.matchAll(/RegisteredCommand::(?:public|remote|hidden)\(\s*"[^"]*"\s*,\s*"((?:[^"\\]|\\.)*)"\s*\)/gs)) {
    add(unescapeRust(m[1]), f);
  }
}

// Merge cache so re-runs do not re-translate or lose manual fixes.
let cache = {};
if (fs.existsSync(CACHE_PATH)) cache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));

const PH = (i) => `\uE000${i}\uE001`;
function protect(s) {
  const phs = [];
  const mask = (m) => {
    phs.push(m);
    return PH(phs.length - 1);
  };
  const masked = s
    .replace(/\{[A-Za-z0-9_:]*\}|%[sdv]/g, mask)
    .replace(/\/[A-Za-z][A-Za-z0-9_-]*/g, mask)
    .replace(/\b(?:JCODE|CARGO|RUSTUP|XDG)_[A-Z0-9_]+\b/g, mask)
    .replace(/\$\{?[A-Z_][A-Z0-9_]*\}?/g, mask)
    .replace(/\b(?:Ctrl|Alt|Shift|Cmd|Meta|Super)\+[A-Za-z0-9+/]+/g, mask)
    .replace(
      /\b(?:Enter|Esc|Escape|Tab|Space|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Up|Down|Left|Right)\b/g,
      mask,
    );
  return { masked, phs };
}

// Google Translate is inconsistent about recurring product vocabulary. Keep a
// single Vietnamese term per concept, and leave protocol words in English.
function normalize(en, vi) {
  let out = vi.replace(/[\u200b\u200c]/g, '').replace(/[ \t]{2,}/g, ' ');
  if (/\bmodel\b/i.test(en)) {
    out = out.replace(/\bmẫu\b/g, 'mô hình').replace(/\bMẫu\b/g, 'Mô hình');
  }
  out = out
    .replace(/đại lý/gi, (m) => (m[0] === 'Đ' ? 'Agent' : 'agent'))
    .replace(/máy khách/gi, (m) => (m[0] === 'M' ? 'Client' : 'client'))
    .replace(/mã thông báo/gi, 'token')
    .replace(/bầy đàn/gi, 'swarm');
  return out.trim();
}
function restore(s, phs) {
  let ok = true;
  const out = s.replace(/\uE000(\d+)\uE001/g, (_, i) => phs[Number(i)] ?? '');
  for (let i = 0; i < phs.length; i++) if (!out.includes(phs[i])) ok = false;
  return { out, ok };
}

const pending = [...found.keys()].filter((k) => !cache[k]);
console.error(`strings: ${found.size}, cached: ${found.size - pending.length}, to translate: ${pending.length}`);

async function translateBatch(batch) {
  const body = new URLSearchParams();
  for (const s of batch) body.append('q', s);
  const res = await fetch(
    'https://translate.googleapis.com/translate_a/t?client=gtx&sl=en&tl=vi',
    {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
    },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data) || data.length !== batch.length) {
    throw new Error(`unexpected response shape: ${JSON.stringify(data).slice(0, 200)}`);
  }
  return data;
}

const BATCH = 25;
let done = 0;
for (let i = 0; i < pending.length; i += BATCH) {
  const batch = pending.slice(i, i + BATCH);
  const masked = batch.map((s) => {
    const { masked: m, phs } = protect(s);
    return { m, phs };
  });
  let translated = null;
  for (let attempt = 0; attempt < 5 && !translated; attempt++) {
    try {
      translated = await translateBatch(masked.map((x) => x.m));
    } catch (e) {
      console.error(`batch ${i / BATCH} attempt ${attempt + 1} failed: ${e.message}`);
      await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
    }
  }
  if (!translated) {
    // Fall back to one-by-one so a bad item cannot sink the batch.
    translated = [];
    for (const x of masked) {
      let one = null;
      for (let attempt = 0; attempt < 4 && !one; attempt++) {
        try {
          one = (await translateBatch([x.m]))[0];
        } catch {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
        }
      }
      translated.push(one ?? x.m);
    }
  }
  batch.forEach((orig, j) => {
    const { out, ok } = restore(translated[j], masked[j].phs);
    cache[orig] = ok ? out : orig;
  });
  done += batch.length;
  if (done % 100 < BATCH) console.error(`translated ${done}/${pending.length}`);
  fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2) + '\n');
  await new Promise((r) => setTimeout(r, 120));
}

// Build the sorted, deduped table (Rust str ordering == UTF-8 byte order).
function tokensOk(en, vi) {
  const cmdRe = /\/[A-Za-z][A-Za-z0-9_-]*/g;
  const enCmds = en.match(cmdRe) ?? [];
  const viCmds = new Set(vi.match(cmdRe) ?? []);
  for (const c of enCmds) if (!viCmds.has(c)) return false;
  const phRe = /\{[A-Za-z0-9_:]*\}|%[sdv]/g;
  const enPh = en.match(phRe) ?? [];
  const viPh = vi.match(phRe) ?? [];
  if (enPh.length !== viPh.length) return false;
  for (const p of enPh) if (!viPh.includes(p)) return false;
  return true;
}

const entries = [...found.keys()]
  .map((k) => {
    const raw = cache[k];
    let v = raw ? normalize(k, raw) : raw;
    if (!v || v === k || !tokensOk(k, v)) v = k;
    return [k, v];
  })
  .filter(([k, v]) => v && v !== k)
  .sort((a, b) => Buffer.compare(Buffer.from(a[0]), Buffer.from(b[0])));

function rustStr(s) {
  return JSON.stringify(s)
    .replace(/\u2028/g, '\\u{2028}')
    .replace(/\u2029/g, '\\u{2029}');
}

const out = `//! Vietnamese UI localization.
//!
//! Generated by scripts/vi_extract.mjs. Keys are the exact English strings
//! shown by the UI; unknown strings pass through unchanged. Keep this file
//! sorted: \`tr\` relies on binary search.

/// Translate a known user-facing English UI string to Vietnamese.
pub fn tr(s: &str) -> &str {
    static TABLE: &[(&str, &str)] = &[
${entries.map(([k, v]) => `        (${rustStr(k)}, ${rustStr(v)}),`).join('\n')}
    ];
    match TABLE.binary_search_by(|(k, _)| (*k).cmp(s)) {
        Ok(i) => TABLE[i].1,
        Err(_) => s,
    }
}

/// Convenience wrapper for owned strings.
pub fn tr_owned(s: &str) -> String {
    tr(s).to_string()
}
`;

fs.writeFileSync(path.join(ROOT, 'crates/jcode-env/src/i18n.rs'), out);
console.error(`wrote crates/jcode-env/src/i18n.rs (${entries.length} entries)`);

// ---- wire up the module and hooks ----
function patch(file, from, to) {
  const p = path.join(ROOT, file);
  const text = fs.readFileSync(p, 'utf8');
  if (text.includes(to)) return;
  if (!text.includes(from)) {
    console.error(`PATCH MISS in ${file}: ${from.slice(0, 60)}`);
    return;
  }
  fs.writeFileSync(p, text.replace(from, to));
  console.error(`patched ${file}`);
}

patch(
  'crates/jcode-env/src/lib.rs',
  '#![allow(clippy::disallowed_methods)]\n',
  '#![allow(clippy::disallowed_methods)]\n\npub mod i18n;\n',
);

patch(
  'crates/jcode-tui/src/tui/app/conversation_state.rs',
  `    pub fn set_status_notice(&mut self, text: impl Into<String>) {
        self.status_notice = Some((text.into(), Instant::now()));
    }`,
  `    pub fn set_status_notice(&mut self, text: impl Into<String>) {
        let text = jcode_env::i18n::tr_owned(&text.into());
        self.status_notice = Some((text, Instant::now()));
    }`,
);

patch(
  'crates/jcode-tui/src/tui/ui_overlays.rs',
  '            Span::styled(desc.to_string(), desc_style),\n        ])\n    };\n\n    let alt = jcode_tui_core::keybind::alt_chord;',
  '            Span::styled(jcode_env::i18n::tr(desc).to_string(), desc_style),\n        ])\n    };\n\n    let alt = jcode_tui_core::keybind::alt_chord;',
);

patch(
  'crates/jcode-tui/src/tui/ui_overlays.rs',
  '            Span::styled(format!("{:<22}", key), key_style),\n            Span::styled(desc.to_string(), desc_style),',
  '            Span::styled(format!("{:<22}", key), key_style),\n            Span::styled(jcode_env::i18n::tr(desc).to_string(), desc_style),',
);
