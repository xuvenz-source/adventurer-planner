// Zero-dependency integrity audit of the bundled 2024 PHB character options.
// Run: node tests/character-options.test.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function embedded(prefix){const at=html.indexOf(prefix);assert.ok(at>=0,'Missing '+prefix);const from=at+prefix.length,end=html.indexOf(';\n',from);assert.ok(end>from,'Missing data terminator');return JSON.parse(html.slice(from,end));}
const d=embedded('window.PLANNER_DATA = ');
const refs=embedded('const BUNDLED_REFERENCE_ENTRIES=');
const unique=(xs,label)=>assert.equal(new Set(xs.map(x=>x.toLowerCase())).size,xs.length,'Duplicate '+label);
assert.equal(d.classes.length,12);
assert.equal(d.species.length,10);
assert.equal(d.backgrounds.length,16);
assert.ok(d.feats.length>=70);
assert.ok(d.spells.length>=390);
for(const type of ['classes','species','backgrounds','feats','spells'])unique(d[type].map(x=>x.name),type+' names');
const abilities=new Set(['str','dex','con','int','wis','cha']);
const skills=new Set(['acrobatics','animal handling','arcana','athletics','deception','history','insight','intimidation','investigation','medicine','nature','perception','performance','persuasion','religion','sleight of hand','stealth','survival']);
for(const species of d.species){assert.ok(species.traits?.length,'Missing species traits: '+species.name);assert.ok(Number.isFinite(species.speed),'Invalid species speed: '+species.name);}
for(const bg of d.backgrounds){assert.equal(bg.ability?.length,3,'Background abilities: '+bg.name);for(const a of bg.ability)assert.ok(abilities.has(a),'Unknown ability '+a);assert.ok(bg.feats?.length,'Background origin feat missing: '+bg.name);assert.ok(bg.equipment?.length,'Background starting equipment missing: '+bg.name);for(const s of bg.skills||[])for(const name of Object.keys(s))assert.ok(skills.has(name),'Unknown background skill '+name+' in '+bg.name);}
for(const feat of d.feats){assert.ok(feat.category,'Missing feat category: '+feat.name);if(feat.category==='O')assert.ok(!feat.ability?.some(a=>a.choose?.amount||a.choose?.count),'Origin feat grants ability increase: '+feat.name);}
const classNames=new Set(d.classes.map(c=>c.name));
for(const spell of d.spells){assert.ok(Number.isInteger(spell.level)&&spell.level>=0&&spell.level<=9,'Invalid spell level: '+spell.name);assert.ok(spell.school,'Missing spell school: '+spell.name);assert.ok(spell.time?.length,'Missing casting time: '+spell.name);for(const c of spell.classes||[])assert.ok(classNames.has(c),'Unknown spell class '+c+' in '+spell.name);}
for(const c of d.classes){assert.ok(c.skills?.length,'Missing class skill selection: '+c.name);assert.ok(c.profs,'Missing class proficiencies: '+c.name);}
// Every displayed spell and feat must have its bundled hover/reference description.
for(const spell of d.spells)assert.ok(Object.hasOwn(refs,'spell:'+spell.name.toLowerCase()),'Missing spell tooltip: '+spell.name);
for(const feat of d.feats)assert.ok(Object.hasOwn(refs,'feat:'+feat.name.toLowerCase()),'Missing feat tooltip: '+feat.name);
// Background origin feat grants must resolve to a real Origin feat (including Magic Initiate variants).
const origins=d.feats.filter(f=>f.category==='O').map(f=>f.name.toLowerCase());
for(const bg of d.backgrounds){
 for(const entry of bg.feats){for(const key of Object.keys(entry)){
  const name=key.split('|')[0].split(';')[0].toLowerCase();
  assert.ok(origins.includes(name),'Unknown origin feat '+name+' on '+bg.name);
 }}
}
// Cross-check spell subclasses against actual class and subclass identifiers.
for(const spell of d.spells)for(const entry of spell.subclasses||[]){
 const cls=d.classes.find(c=>c.name===entry.class);
 assert.ok(cls,'Unknown subclass class '+entry.class+' for '+spell.name);
 assert.ok(cls.subclasses.some(s=>s.id===entry.subclass||s.name===entry.subclass),'Unknown spell subclass '+entry.subclass+' for '+spell.name);
}
console.log('PASS: bundled PHB options integrity ('+[d.classes.length,d.species.length,d.backgrounds.length,d.feats.length,d.spells.length].join('/')+' classes/species/backgrounds/feats/spells; '+Object.keys(refs).length+' references)');
