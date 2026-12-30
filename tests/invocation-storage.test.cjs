// Run with: node tests/invocation-storage.test.cjs
// Dependency-free regression checks against the actual planner functions.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function extract(name){
 const start=source.indexOf('function '+name+'(');
 assert.ok(start>=0,'Missing '+name);
 const brace=source.indexOf('{',start),end=(()=>{let depth=0,quote='',escaped=false;for(let i=brace;i<source.length;i++){const c=source[i];if(quote){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c===quote)quote='';continue;}if(c==='"'||c==="'"||c==='`'){quote=c;continue;}if(c==='{')depth++;if(c==='}'&&!--depth)return i+1;}throw Error('Unclosed '+name);})();
 return source.slice(start,end);
}
const ctx=vm.createContext({state:{invocationLevels:[]},normalizeInvocationLevels:null});
for(const name of ['normalizeInvocationLevels','editInvocationLevels','lessonFeatSlots','pruneLessonFeatChoices'])vm.runInContext(extract(name),ctx);
const norm=(levels,names)=>Array.from(ctx.normalizeInvocationLevels(levels,names));
const edit=(levels,names,index,adding)=>Array.from(ctx.editInvocationLevels(levels,names,index,adding));
const names=['Lessons of the First Ones','Agonizing Blast','Lessons of the First Ones'];
assert.deepEqual(norm([2,3,5],names),[2,3,5],'JSON roundtrip levels');
assert.deepEqual(norm(JSON.parse(JSON.stringify([2,3,5])),names),[2,3,5],'Serialized levels');
assert.deepEqual(norm(undefined,names),[0,0,0],'Legacy saves without acquisition levels');
assert.deepEqual(norm([2,99,-1],names),[2,0,0],'Invalid acquisition levels');
assert.deepEqual(edit([2,3,5],names,1,false),[2,5],'Removing a middle invocation');
assert.deepEqual(edit([2,3,5],names,-1,true),[2,3,5,0],'Adding a repeatable invocation');
const warlock=[{l:1,i:1},{l:2,i:4},{l:3,i:6},{l:4,i:7},{l:5,i:9}];
ctx.state.invocationLevels=[2,3,5];
let slots=Array.from(ctx.lessonFeatSlots(names,warlock));
assert.deepEqual(slots.map(x=>({key:x.key,i:x.i,l:x.l})),[{key:'invocation:lesson:0',i:4,l:2},{key:'invocation:lesson:1',i:9,l:5}],'Multiclass feat timing');
ctx.state.invocationLevels=[0,3,5];
slots=Array.from(ctx.lessonFeatSlots(names,warlock));
assert.equal(slots[0].key,'invocation:lesson:0','Stable feat slot key on legacy load');
assert.match(slots[0].label,/review acquisition level/);
ctx.state.feats={'invocation:lesson:0':{name:'Alert'},'invocation:lesson:1':{name:'Lucky'}};
ctx.state.magicInitiate={'invocation:lesson:1':{list:'Wizard'}};
ctx.state.skilledChoices={'invocation:lesson:1':['skill:arcana']};
ctx.pruneLessonFeatChoices(['Lessons of the First Ones']);
assert.equal(ctx.state.feats['invocation:lesson:0'].name,'Alert','Keep surviving lesson feat');
assert.equal(ctx.state.feats['invocation:lesson:1'],undefined,'Remove orphaned feat');
assert.equal(ctx.state.magicInitiate['invocation:lesson:1'],undefined,'Remove orphaned Magic Initiate choices');
assert.equal(ctx.state.skilledChoices['invocation:lesson:1'],undefined,'Remove orphaned Skilled choices');
console.log('PASS: invocation storage and progression regression assertions');
