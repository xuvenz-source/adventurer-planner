// Dependency-free multiclass spell slot calculation regression tests.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const begin=html.indexOf('function castingSources()'),end=html.indexOf('\nfunction speciesSpellProfile()',begin);
assert.ok(begin>=0&&end>begin,'Missing casting source/slot calculation functions');
const script=html.slice(begin,end);
const prefix='window.PLANNER_DATA = ';
const at=html.indexOf(prefix)+prefix.length;
assert.ok(at>=prefix.length,'Missing PHB data');
const data=JSON.parse(html.slice(at,html.indexOf(';\n',at)));
const slots=data.classes.find(c=>c.id==='wizard').tables.find(t=>t.slots).rows;
const rows=(max,levels=20)=>Array.from({length:levels},()=>Array.from({length:9},(_,i)=>i<max?2:0));
const fixtures={
 wizard:{id:'wizard',name:'Wizard',caster:'full',spellcastingAbility:'int',tables:[{slots:true,rows:rows(3)}],cantrips:Array(20).fill(3),prepared:Array(20).fill(4)},
 cleric:{id:'cleric',name:'Cleric',caster:'full',spellcastingAbility:'wis',tables:[{slots:true,rows:rows(3)}]},
 paladin:{id:'paladin',name:'Paladin',caster:'1/2',spellcastingAbility:'cha',tables:[{slots:true,rows:rows(2)}]},
 fighter:{id:'fighter',name:'Fighter',tables:[]},
 warlock:{id:'warlock',name:'Warlock',caster:'pact',spellcastingAbility:'cha',tables:[{rows:Array.from({length:20},()=>[0,0,0,2,2])}]}
};
function run(levels){const context=vm.createContext({state:{},levelCount:()=>levels,cl:id=>fixtures[id],subOf:()=>null,SLOTS:slots});vm.runInContext(script,context);return {sources:Array.from(context.castingSources()),totals:context.slotTotals()};}
let one=run({wizard:3});assert.equal(one.sources.length,1);assert.equal(one.totals.lvl,3);assert.equal(one.totals.slots.length,9);
let multi=run({wizard:3,cleric:2});assert.equal(multi.totals.lvl,5);assert.deepEqual(Array.from(multi.totals.slots),Array.from(slots[4]));
let half=run({wizard:3,paladin:3});assert.equal(half.totals.lvl,5,'Half caster rounds up for multiclass slots under 2024 rules');
let pact=run({wizard:3,warlock:2});assert.equal(pact.totals.lvl,3,'Pact Magic does not add to regular multiclass caster level');assert.equal(pact.totals.pact.count,2);assert.equal(pact.totals.pact.level,2);
let martial=run({fighter:4});assert.equal(martial.sources.length,0);assert.equal(martial.totals.lvl,0);
console.log('PASS: single, multiclass, half-caster, pact and noncaster slot calculations');

function actualBuild(levels,subclasses={},state={}){
 const context=vm.createContext({state,levelCount:()=>levels,cl:id=>data.classes.find(c=>c.id===id),subOf:id=>data.classes.find(c=>c.id===id)?.subclasses?.find(s=>s.name===subclasses[id]),SLOTS:slots});
 vm.runInContext(script,context);return {sources:Array.from(context.castingSources()),totals:context.slotTotals()};
}
for(const c of data.classes){
 for(let level=1;level<=20;level++){
  const result=actualBuild({[c.id]:level});
  assert.equal(result.sources.length,c.caster?1:0,c.name+' level '+level);
  if(c.caster==='full')assert.equal(result.totals.lvl,level);
  if(c.caster==='pact'){assert.equal(result.totals.lvl,0);assert.ok(result.totals.pact.count>0);}
  if(c.caster&&c.caster!=='pact')assert.deepEqual(Array.from(result.totals.slots),Array.from(c.tables.find(t=>t.slots).rows[level-1]));
 }
}
for(const [levels,expected] of [[{wizard:5,cleric:5},10],[{druid:5,ranger:5},8],[{paladin:5,sorcerer:5},8],[{bard:5,warlock:5},5],[{fighter:5,rogue:5},0],[{wizard:1,paladin:1,ranger:1},3]]){
 const result=actualBuild(levels);assert.equal(result.totals.lvl,expected,JSON.stringify(levels));
 if(expected)assert.deepEqual(Array.from(result.totals.slots),Array.from(slots[expected-1]));
}
console.log('PASS: real bundled class spellcasting across 240 class-level scenarios and six multiclass builds');

for(const level of [1,4,10,19]){
 const levels={cleric:level,druid:1};
 const baseline=actualBuild(levels,{}, {clericOrder:'Protector',druidOrder:'Warden'});
 for(const state of [{clericOrder:'Thaumaturge'},{druidOrder:'Magician'},{clericOrder:'Thaumaturge',druidOrder:'Magician'}]){
  const result=actualBuild(levels,{},state);
  assert.deepEqual(Array.from(result.totals.slots),Array.from(baseline.totals.slots));
  for(const source of result.sources){
   const original=baseline.sources.find(s=>s.id===source.id);
   assert.equal(source.cantrips,original.cantrips+Number(Boolean(state[source.id+'Order'])));
   assert.equal(source.prepared,original.prepared);
  }
 }
}
console.log('PASS: Divine and Primal Order cantrip allowances stay independent of prepared spells and slots');

// Independent 2024 multiclass slot expectations at third-caster rounding boundaries.
for(const [levels,subclasses,effective,expected] of [
 [{wizard:1,fighter:5},{fighter:'Eldritch Knight'},2,[3]],
 [{wizard:1,fighter:6},{fighter:'Eldritch Knight'},3,[4,2]],
 [{wizard:1,rogue:5},{rogue:'Arcane Trickster'},2,[3]],
 [{wizard:1,rogue:6},{rogue:'Arcane Trickster'},3,[4,2]],
 [{fighter:5,rogue:5},{fighter:'Eldritch Knight',rogue:'Arcane Trickster'},2,[3]],
 [{fighter:5,rogue:6,paladin:3},{fighter:'Eldritch Knight',rogue:'Arcane Trickster'},5,[4,3,2]],
 [{fighter:7,warlock:3},{fighter:'Eldritch Knight'},2,[4,2]],
 [{fighter:7,rogue:3},{fighter:'Eldritch Knight',rogue:'Assassin'},2,[4,2]]
]){
 const r=actualBuild(levels,subclasses);
 assert.equal(r.totals.lvl,effective,JSON.stringify(levels));
 assert.deepEqual(Array.from(r.totals.slots).filter(Boolean),expected,JSON.stringify(levels));
 if(levels.warlock)assert.deepEqual(JSON.parse(JSON.stringify(r.totals.pact)),{count:2,level:2});
}
console.log('PASS: 8 third-caster multiclass, martial and Pact Magic rounding scenarios');
