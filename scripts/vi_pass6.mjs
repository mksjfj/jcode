#!/usr/bin/env node
// Vietnamese pass 6: login picker action labels that are display-only.
import fs from 'node:fs';

const file = 'crates/jcode-tui/src/tui/app/inline_interactive/openers.rs';
let s = fs.readFileSync(file, 'utf8');
const before = s;
const reps = [
  ['provider: "auto-detect".to_string()', 'provider: "tự nhận diện".to_string()'],
  ['api_method: "API key".to_string()', 'api_method: "khóa API".to_string()'],
  ['provider: "all".to_string()', 'provider: "tất cả".to_string()'],
  ['api_method: "expand".to_string()', 'api_method: "mở rộng".to_string()'],
  ['name: "All providers".to_string()', 'name: "Tất cả nhà cung cấp".to_string()'],
  ['detail: "Log out of every provider with a saved session".to_string()', 'detail: "Đăng xuất khỏi mọi nhà cung cấp có phiên đã lưu".to_string()'],
];
for (const [from, to] of reps) {
  const parts = s.split(from);
  const n = parts.length - 1;
  if (n === 0) { console.log('missing:', from); continue; }
  s = parts.join(to);
  console.log('replaced', n, from);
}
fs.writeFileSync(file, s);
console.log('changed', before !== s);
