// Dependency-free checks for 2024 subclass feature progression.
// Run: node tests/subclass-progression.test.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const begin=source.indexOf('function subclassFeaturesAtLevel(');
assert.ok(begin>=0);
const end=source.indexOf('\nfunction timeline()',begin);
assert.ok(end>begin);
const script=source.slice(begin,end);
const sub={id:'Assassin',name:'Assassin',features:[{name:'Assassinate',level:3}]};
const entries={
 'feature:Assassin':{entries:[
  {type:'refSubclassFeature',subclassFeature:'Assassinate|Rogue|XPHB|Assassin|XPHB|3'},
  {type:'refSubclassFeature',subclassFeature:'Assassin’s Tools|Rogue|XPHB|Assassin|XPHB|3'},
  {type:'refSubclassFeature',subclassFeature:'Infiltration Expertise|Rogue|XPHB|Assassin|XPHB|9'},
  {type:'refSubclassFeature',subclassFeature:'Unrelated|Rogue|XPHB|Thief|XPHB|3'},
  {type:'refSubclassFeature',subclassFeature:'Legacy Feature|Rogue|PHB|Assassin|PHB|3'}
 ]}};
const ctx=vm.createContext({subclassFeatureIndex:new Map(),BUNDLED_REFERENCE_ENTRIES:entries,refKey:(_,name)=>'feature:'+name});
vm.runInContext(script,ctx);
const at=l=>Array.from(ctx.subclassFeaturesAtLevel(sub,l),f=>f.name);
assert.deepEqual(at(3),['Assassinate','Assassin’s Tools'],'Include all level-three features without duplicates');
assert.deepEqual(at(9),['Infiltration Expertise'],'Include higher-level subclass features');
assert.deepEqual(at(6),[],'Do not invent subclass features');
assert.deepEqual(at(3),['Assassinate','Assassin’s Tools'],'Cached lookup remains stable');
// Exercise the real bundled 2024 class and reference data, not only fixtures.
function bundledJSON(prefix){const start=source.indexOf(prefix);assert.ok(start>=0,'Missing bundled data: '+prefix);const from=start+prefix.length;const end=source.indexOf(';\n',from);assert.ok(end>from);return JSON.parse(source.slice(from,end));}
const data=bundledJSON('window.PLANNER_DATA = ');
const refs=bundledJSON('const BUNDLED_REFERENCE_ENTRIES=');
const real=vm.createContext({subclassFeatureIndex:new Map(),BUNDLED_REFERENCE_ENTRIES:refs,refKey:(kind,name)=>kind+':'+name.toLowerCase()});
vm.runInContext(script,real);
const findSub=(classId,name)=>{const c=data.classes.find(c=>c.id===classId);assert.ok(c,'Missing class '+classId);const sub=c.subclasses.find(s=>s.name===name);assert.ok(sub,'Missing subclass '+name);return sub;};
const realAt=(sub,level)=>Array.from(real.subclassFeaturesAtLevel(sub,level),f=>f.name);
const assassin=realAt(findSub('rogue','Assassin'),3);
assert.ok(assassin.includes('Assassinate'),'Assassin must grant Assassinate at level 3');
assert.ok(assassin.includes('Assassin’s Tools'),'Assassin must grant Assassin’s Tools at level 3');
const shadow=realAt(findSub('monk','Warrior of Shadow'),3);
assert.ok(shadow.includes('Shadow Arts'),'Warrior of Shadow must grant Shadow Arts at level 3');
assert.equal(new Set(assassin).size,assassin.length,'Assassin feature names must be unique');
console.log('PASS: subclass feature reference and progression checks');
