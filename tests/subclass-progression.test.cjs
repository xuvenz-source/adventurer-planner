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
console.log('PASS: subclass feature reference and progression checks');
