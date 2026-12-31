// Run with: node tests/qa-feat-progression.mjs (Node.js 18+, no dependencies).
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function extract(name){
 const start=html.indexOf('function '+name+'(');
 assert.ok(start>=0,'Missing function '+name);
 const open=html.indexOf('{',start);
 let depth=0,quote='',escape=false;
 for(let i=open;i<html.length;i++){
  const c=html[i];
  if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote='';}
  else if(c==='"'||c==="'"||c==='`')quote=c;
  else if(c==='{')depth++;
  else if(c==='}'&&!--depth)return html.slice(start,i+1);
 }
 throw Error('Unclosed function '+name);
}
const context=vm.createContext({
 A:['str','dex','con','int','wis','cha'],
 state:{clericOrder:'',druidOrder:'',scores:{str:13,dex:14,con:12,int:10,wis:10,cha:8},bonuses:{}},
 background:()=>({ability:[]}),
 timeline:()=>[{i:1,c:{},features:[]},{i:4,c:{},features:[]},{i:8,c:{},features:[]}],
 selectedFeats:()=>[]
});
vm.runInContext(['checkFeatPrereq','classArmorAtLevel','abilityTotals'].map(extract).join('\n'),context);
const check=context.checkFeatPrereq;
const scores={str:13,dex:14,con:12,int:10,wis:10,cha:8};
assert.equal(check({prerequisite:[{level:4}]},3,scores),false,'Level gate');
assert.equal(check({prerequisite:[{level:4}]},4,scores),true,'Level attained');
assert.equal(check({prerequisite:[{ability:[{str:15}]}]},8,scores),false,'Ability gate');
assert.equal(check({prerequisite:[{ability:[{str:13}]}]},8,scores),true,'Ability attained');
assert.equal(check({prerequisite:[{proficiency:[{armor:'heavy'}]}]},8,scores,new Set(['medium'])),false,'Heavy armor required');
assert.equal(check({prerequisite:[{proficiency:[{armor:'heavy'}]}]},8,scores,new Set(['heavy'])),true,'Heavy armor available');
assert.equal(check({prerequisite:[{level:20},{ability:[{dex:14}]}]},8,scores),true,'Alternative prerequisite groups');
const ASI={name:'Ability Score Improvement',ability:[{choose:{from:['str','dex','con','int','wis','cha']},max:20}]};
context.state.scores.str=19;
context.selectedFeats=()=>[{slot:{i:4},entry:{a:'str',b:'str'},feat:ASI}];
assert.equal(context.abilityTotals(4).str,20,'Repeated ASI respects cap');
context.selectedFeats=()=>[{slot:{i:4},entry:{a:'bogus',b:'dex'},feat:ASI}];
assert.equal(context.abilityTotals(4).str,19,'Invalid ASI ability excluded');
assert.equal(context.abilityTotals(4).dex,15,'Valid second ASI ability retained');
context.selectedFeats=()=>[{slot:{i:4},entry:{a:'str',b:'dex'},feat:{...ASI,prerequisite:[{ability:[{str:20}]}]}}];
assert.equal(context.abilityTotals(4).str,19,'Unmet feat prerequisite prevents increase');
// Chronological class and feat fixtures.
const heavyMaster={name:'Heavy Armor Master',prerequisite:[{level:4,proficiency:[{armor:'heavy'}]}],ability:[{choose:{from:['str','con'],amount:1}}]};
const light={name:'Lightly Armored',prerequisite:[{level:4}]};
const medium={name:'Moderately Armored',prerequisite:[{level:4,proficiency:[{armor:'light'}]}]};
const heavy={name:'Heavily Armored',prerequisite:[{level:4,proficiency:[{armor:'medium'}]}]};
const pick=(i,feat,a)=>({slot:{i},feat,entry:{a}});
let rows=[],picks=[];
context.timeline=()=>rows;
context.selectedFeats=max=>picks.filter(p=>p.slot.i<=max);
context.state.scores.str=13;
rows=[{i:1,id:'wizard',c:{profs:{armor:[]}},features:[]},{i:8,id:'fighter',c:{mcProfs:{armor:['light','medium','heavy']}},features:[]}];
picks=[pick(4,heavyMaster,'str')];
assert.equal(context.abilityTotals(20).str,13,'Later class training cannot qualify earlier feat');
picks=[pick(8,heavyMaster,'str')];
assert.equal(context.abilityTotals(20).str,14,'Training available at acquisition qualifies feat');
rows=[{i:1,id:'wizard',c:{profs:{armor:[]}},features:[]}];
picks=[pick(4,medium),pick(8,heavy),pick(12,heavyMaster,'str')];
assert.equal(context.abilityTotals(20).str,13,'Invalid armor chain cannot grant ability bonus');
picks=[pick(4,light),pick(8,medium),pick(12,heavy),pick(16,heavyMaster,'str')];
assert.equal(context.abilityTotals(20).str,14,'Valid armor chain grants ability bonus');
console.log('PASS: executable prerequisite and ability progression fixtures.');
