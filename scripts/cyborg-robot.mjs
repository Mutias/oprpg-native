import {actorCommand} from './services.mjs';
import {cyborgLevel,cyborgTechnology,cyborgPrimary,cyborgState} from './cyborg-rules.mjs';
import {CATALOG} from './catalog.mjs';
import {actorNumbers} from './actor-numbers.mjs';
const clone=value=>JSON.parse(JSON.stringify(value));
export function assimilateCyborgWeapon(actor,id,element){return actorCommand(actor,async()=>{
 if(!actor.isOwner||cyborgLevel(actor.system)<6)throw new Error('Arma Assimilada exige nível 6 de Ciborgue.');
 const original=CATALOG.find(i=>i.id===id&&i.type==='weapon'&&!i.system.tags?.some(t=>t.startsWith('style:')));if(!original||!['lightning','energy','fire','cold','thunder'].includes(element))throw new Error('Arma ou elemento inválido.');
 const source=clone(original);delete source.id;source.name='Arma Assimilada · '+source.name;source.system.equipment={...source.system.equipment,quantity:1,equipped:true};source.system.activity={...source.system.activity,ammunitionCost:0,ammunitionItem:'',proficient:true};source.flags={...source.flags,'oprpg-native':{...source.flags?.['oprpg-native'],cyborgAssimilated:{element}}};
 const existing=actor.items.find(i=>i.flags?.['oprpg-native']?.cyborgAssimilated);if(existing)return existing.update(source);return (await actor.createEmbeddedDocuments('Item',[source]))[0];
});}
export function createCyborgRobot(actor){return actorCommand(actor,async()=>{
 if(!actor.isOwner||!cyborgTechnology(actor,'proto-body'))throw new Error('Proto-Body não aprendido.');
 const existing=game.actors.find(a=>a.getFlag('oprpg-native','cyborgProtoOwner')===actor.uuid);if(existing){await synchronizeCyborgRobot(actor,existing);return existing;}
 const movement=(actor.system.progression.receipts??[]).flatMap(r=>r.benefits??[]).find(b=>b.key.startsWith('Ciborgue · movimento do robô: '))?.key.split(': ').at(-1);if(!['flying','swimming','climbing'].includes(movement))throw new Error('Escolha o movimento permanente na progressão do Proto-Body.');
 const items=CATALOG.filter(i=>['metralhadora-portatil','lanca-chamas'].includes(i.system.identifier)&&i.flags?.['oprpg-native']?.cyborgReviewed).map(i=>{const d=clone(i);delete d.id;return d;});
 items.push({name:'Ataque do Proto-Body',type:'weapon',img:'icons/skills/trades/electronics-tech-circuit-blue.webp',system:{identifier:'cyborg-proto-attack',activity:{activation:'action',attribute:'strength',proficient:true,damageFormula:'1d12 + 3',range:'Toque'},resolution:{kind:'attack',damageType:'lightning',addAttributeToAttack:true,addAttributeToDamage:false}}});
 const robot=await Actor.create({name:'Proto-Body · '+actor.name,type:'npc',img:'icons/skills/trades/electronics-tech-circuit-blue.webp',ownership:clone(actor.ownership),system:{vitality:{value:20,max:20},power:{value:0,max:0},defense:{rating:12},movement:{automatic:false,distance:12,[movement]:9},environment:{sizeCategory:'small',breathesUnderwater:true},damageMitigation:{immunities:['poison','psychic']},senses:'Visão no escuro 18 m; percepção passiva 15. Sentidos compartilhados com o Ciborgue.',description:'Age após seu criador. Vantagem em Furtividade. Ataques e salvaguardas que não o tenham como alvo específico não o afetam. Imune a Amedrontado, Enfeitiçado, Envenenado, Exaustão e Paralisado. Não precisa respirar, comer, beber ou dormir. Anexe ao corpo por 8 h para reparar e recuperar as três cargas.',resources:[{id:'cyborg:proto-weapons',name:'Armas do Proto-Body',value:3,max:3,recovery:'none',source:'ciborgue'}]},items,flags:{'oprpg-native':{cyborgProtoOwner:actor.uuid,cyborgProtoPrimary:cyborgPrimary(actor.system)}}});
 try{await synchronizeCyborgRobot(actor,robot);return robot;}catch(error){await robot.delete();throw error;}
});}
export async function synchronizeCyborgRobot(owner,robot){
 if(!owner.isOwner||!robot.isOwner||robot.getFlag('oprpg-native','cyborgProtoOwner')!==owner.uuid)throw new Error('Robô ou criador indisponível.');
 const updates={'system.proficiencyOverride':owner.system.proficiency.bonus,'flags.oprpg-native.cyborgProtoPrimary':cyborgPrimary(owner.system)},numbers=actorNumbers(owner.system,owner.type);
 for(const [key,attribute]of Object.entries(owner.system.attributes)){updates['system.attributes.'+key+'.base']=attribute.base;updates['system.attributes.'+key+'.saveOverride']=numbers.attributes[key].saveTotal;}
 for(const [key,skill]of Object.entries(owner.system.skills))updates['system.skills.'+key+'.override']=skill.total;
 await robot.update(updates);
}
export function attachCyborgRobot(robot){return actorCommand(robot,()=>robot.update({'flags.oprpg-native.cyborgProtoAttachedAt':game.time.worldTime}));}
export function recoverCyborgRobot(robot){return actorCommand(robot,async()=>{
 const start=robot.getFlag('oprpg-native','cyborgProtoAttachedAt');if(!Number.isFinite(start)||game.time.worldTime-start<28800)throw new Error('Registre oito horas de inatividade anexado ao criador antes de recuperar o robô.');
 await robot.update({'system.vitality.value':20,'system.vitality.negative':0,'system.vitalityState.dead':false,'system.resources':robot.system.resources.map(r=>r.id==='cyborg:proto-weapons'?{...r,value:3}:r),'flags.oprpg-native.cyborgProtoAttachedAt':null});
});}
