// Run with: node tests/qa-data.mjs (Node.js 18+, no dependencies).
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
function jsonObjectAfter(marker) {
  const start = html.indexOf(marker);
  assert.ok(start >= 0, 'Missing embedded data: ' + marker);
  const from = start + marker.length;
  let depth = 0, quoted = false, escaped = false;
  for (let i = from; i < html.length; i++) {
    const ch = html[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return JSON.parse(html.slice(from, i + 1));
  }
  throw new Error('Unterminated JSON object: ' + marker);
}
const data = jsonObjectAfter('window.PLANNER_DATA = ');
const references = jsonObjectAfter('const BUNDLED_REFERENCE_ENTRIES=');
const subclasses = data.classes.flatMap(c => c.subclasses.map(sub => ({c, sub})));
assert.equal(data.classes.length, 12);
assert.equal(subclasses.length, 48);
let recovered = 0;
for (const {c, sub} of subclasses) {
  const found = [];
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(walk);
    if (node.type === 'refSubclassFeature' && typeof node.subclassFeature === 'string') {
      const [name, , , owner, , rawLevel] = node.subclassFeature.split('|');
      const level = Number(rawLevel);
      if (owner === sub.name && Number.isInteger(level) && level >= 3 && level <= 20 && name)
        found.push({name, level});
    }
    Object.values(node).forEach(walk);
  }
  walk(references['feature:' + sub.name.toLowerCase()]);
  if (found.length) recovered++;
  const combined = [...sub.features.filter(f => f.name !== sub.name), ...found];
  const keys = new Set(combined.map(f => f.level + ':' + f.name));
  assert.equal(keys.size, combined.filter((f,i,a) => a.findIndex(x => x.level === f.level && x.name === f.name) === i).length);
  for (const f of found) assert.ok(keys.has(f.level + ':' + f.name), c.name + ' ' + sub.name + ' ' + f.name);
  if (sub.name === 'Assassin') {
    assert.ok(keys.has('3:Assassinate'));
    assert.ok(keys.has("3:Assassin's Tools"));
    assert.ok(keys.has('17:Death Strike'));
  }
}
assert.equal(recovered, 16);
const ritual = data.feats.find(f => f.name === 'Ritual Caster');
assert.ok(ritual, 'Ritual Caster feat missing');
assert.ok(html.includes("caster==='ritual-caster'"), 'Ritual Caster spellbook integration missing');
assert.ok(html.includes("sp.level===1&&!!sp.ritual"), 'Ritual Caster eligibility filter missing');
assert.ok(html.includes("prepared:pb(),max:1"), 'Ritual Caster proficiency allowance missing');
assert.ok(html.includes('if(/^feature:[^:]+:\\d+:/.test(key)'), 'Contextual feature key normalization pattern missing');
assert.ok(html.includes("main:['','Staff','Wooden Staff','Club'"), 'Wooden Staff missing from main-hand equipment');
assert.ok(html.includes('"Wooden Staff":{"mastery":"Topple","category":"simple","melee":true,"props":["V"]}'), 'Wooden Staff not classified as a melee weapon');
assert.ok(html.includes('function ownedGearOptions(slot)'), 'Owned equipment filter missing');
// Regression guards for feat prerequisites and chronological armor-training chains.
assert.ok(html.includes('function checkFeatPrereq(feat,at,scores,armor=null)'), 'Shared prerequisite checker missing');
assert.ok(html.includes('if(armor&&g.proficiency?.some(p=>p.armor&&!armor.has(p.armor)))return false;'), 'Armor prerequisites are not enforced');
assert.ok(html.includes('if(!checkFeatPrereq(prior.feat,prior.slot.i,abilityTotals(prior.slot.i-1),training))continue;'), 'Earlier invalid armor feats can affect later ability bonuses');
assert.ok(html.includes('if(!checkFeatPrereq(feat,slot.i,abilityTotals(slot.i-1),profs))continue;'), 'Invalid feats can grant armor training');
assert.ok(html.includes('if(allowed.includes(a)&&A.includes(a)&&scores[a]<(increase.max||20))scores[a]++'), 'ASI selections are not capped and validated');
console.log('PASS: 12 classes, 48 subclasses, 16 reference-backed subclasses, Assassin features, Ritual Caster integration, Wooden Staff equipment, tooltip key pattern.');
