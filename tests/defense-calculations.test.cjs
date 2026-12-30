// Execute the real armor class calculator against representative character configurations.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const begin=html.indexOf('function equipmentAC('),end=html.indexOf('\nfunction ironMindAlternativeRequired()',begin);
assert.ok(begin>=0&&end>begin,'Equipment AC function not found');
const code=html.slice(begin,end);
const armorBegin=html.indexOf('const ARMOR_AC='),armorEnd=html.indexOf(';',armorBegin);
assert.ok(armorBegin>=0&&armorEnd>armorBegin,'Armor metadata missing');
const ARMOR_AC=vm.runInNewContext(html.slice(armorBegin,armorEnd)+';ARMOR_AC');
function calculate({armor='',offhand='',plan=['fighter'],subclasses={},mageArmor=false,barkskin=false,spells=[]}={},m={dex:2,wis:3,con:3,cha:3}){
 const state={gearSlots:{armor,offhand},plan,mageArmor,barkskin};
 const context=vm.createContext({state,ARMOR_AC,levelCount:()=>Object.fromEntries(plan.map(x=>[x,3])),subOf:id=>subclasses[id]?{id:subclasses[id]}:null,hasMageArmor:()=>spells.includes('Mage Armor'),hasBarkskin:()=>spells.includes('Barkskin')});
 vm.runInContext(code,context);return context.equipmentAC(m);
}
assert.equal(calculate().ac,12,'Unarmored base AC');
assert.equal(calculate({armor:'Leather Armor'}).ac,13,'Light armor adds full Dexterity');
assert.equal(calculate({armor:'Half Plate Armor'}, {dex:4,wis:0,con:0,cha:0}).ac,17,'Medium armor caps Dexterity at +2');
assert.equal(calculate({armor:'Plate Armor'}, {dex:4,wis:0,con:0,cha:0}).ac,18,'Heavy armor ignores Dexterity');
assert.equal(calculate({armor:'Plate Armor',offhand:'Shield'}).ac,20,'Shield adds 2 AC');
assert.equal(calculate({plan:['monk']}).ac,15,'Monk Unarmored Defense uses Wisdom');
assert.equal(calculate({plan:['monk'],offhand:'Shield'}).ac,14,'Shield disables Monk Unarmored Defense');
assert.equal(calculate({plan:['barbarian']}).ac,15,'Barbarian Unarmored Defense uses Constitution');
assert.equal(calculate({plan:['barbarian'],offhand:'Shield'}).ac,17,'Barbarian defense permits shields');
assert.equal(calculate({plan:['sorcerer'],subclasses:{sorcerer:'Draconic'}}).ac,15,'Draconic Resilience uses Charisma');
assert.equal(calculate({mageArmor:true,spells:['Mage Armor']}).ac,15,'Mage Armor can replace unarmored base');
assert.equal(calculate({mageArmor:true}).ac,12,'Unavailable Mage Armor cannot be applied');
assert.equal(calculate({barkskin:true,spells:['Barkskin']}).ac,17,'Barkskin imposes minimum 17 AC');
assert.equal(calculate({armor:'Plate Armor',barkskin:true,spells:['Barkskin']}).ac,18,'Barkskin does not reduce stronger armor');
console.log('PASS: equipment AC, shields, class defenses, Mage Armor and Barkskin');
