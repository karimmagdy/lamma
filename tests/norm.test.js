/* Answer-matching rules (K.norm / K.same in js/kit.js).  Run: node tests/norm.test.js */
const assert = require('assert');
global.window = global;
require('../js/kit.js');
const K = global.Lamma;

const same = [
  ['اتنين', '2'], ['اثنان', 'اثنين'], ['٢', 'two'], ['تمانية وتلاتين', '38'], ['two hundred six', '206'],
  ['أحمر', 'احمر'], ['مدرسة', 'مدرسه'], ['مستشفى', 'مستشفي'], ['كُرَة', 'كرة'],
  ['الأسد', 'أسد'], ['كرة القدم', 'كرة قدم'],          // "ال" dropped at the start of every word (the old quiz bug)
  ['The Beatles', 'beatles'], ['Brasília', 'brasilia'], ['  Mars! ', 'mars'],
];
const differ = [['الف', 'ف'], ['3', '4'], ['قطة', 'كلب'], ['', '']];

for (const [a, b] of same) assert.ok(K.same(a, b), `expected "${a}" = "${b}"  (${K.norm(a)} vs ${K.norm(b)})`);
for (const [a, b] of differ) assert.ok(!K.same(a, b), `expected "${a}" ≠ "${b}"`);
console.log(`ok: ${same.length + differ.length} answer-matching checks`);
