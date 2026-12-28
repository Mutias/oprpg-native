import {hasIndividuality} from './individuality-rules.mjs';
import {filterAvailableSkillOptions} from './advancement.mjs';
import {classEffectRollData} from './class-effects.mjs';
import {validateDamageFormula} from './damage-formula.mjs';
import {professionMeta} from './profession-features.mjs';
export function professionParameter(item,key,fallback=0,{dice=false}={}){
 const effect=[...(item?.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.classAutomation?.parameters?.some(parameter=>parameter.key===key));
 if(!effect)return fallback;
 if(effect.disabled||effect.parent?.documentName!=='Actor'&&effect.transfer===false||effect.isSuppressed)return dice?'0':0;
 const parameter=effect.flags['oprpg-native'].classAutomation.parameters.find(parameter=>parameter.key===key),data=classEffectRollData(item.actor,'profession');
 validateDamageFormula(parameter.formula,data,{deterministic:!dice});
 return dice?Roll.replaceFormulaData(parameter.formula,data):new Roll(parameter.formula,data).evaluateSync().total;
}
export const professionParent=item=>item?.type==='profession'?item:[...(item?.actor?.items??[])].find(parent=>parent.type==='profession'&&parent.system.identifier===professionMeta(item)?.profession);
export function professionQuote(item,{variant=0,cost,difficulty,die,restoration=false,costMultiplier=1}={}){
 const parent=professionParent(item),meta=professionMeta(item)??{},preset=meta.presets?.[variant]??meta;
 const rank=parent?.system.profession?.rank??'professional',fixed=rank!=='professional',prefix=rank==='grandMaster'?'grandMaster':rank;
 const reduction=fixed?professionParameter(parent,prefix+'CD',{specialist:1,master:2,grandMaster:3}[rank]):0;
 const discount=fixed?professionParameter(parent,prefix+'Discount',{specialist:10,master:20,grandMaster:50}[rank]):0;
 const minimum=fixed?professionParameter(parent,prefix+'Die',{specialist:8,master:10,grandMaster:12}[rank]):0;
 const baseCost=cost??professionParameter(item,meta.presets?'cost-'+variant:'cost',preset.cost??0),baseCD=difficulty??professionParameter(item,meta.presets?'difficulty-'+variant:'difficulty',preset.difficulty??0),baseDie=die??professionParameter(item,'die',0);
 const mult=Number.isFinite(Number(costMultiplier))&&Number(costMultiplier)>0?Number(costMultiplier):1;
 if(![baseCost,baseCD,baseDie,discount,reduction,minimum].every(Number.isFinite)||baseCost<0||baseCD<0||discount<0||discount>100||baseDie<0)throw new Error('Confira os valores nos efeitos da profissão.');
 const profFlags=item.actor?.getFlag?.('oprpg-native','professions')??{};
 const retry=Boolean(meta.materials&&profFlags.projects?.[item.id+':'+variant]);
 const retryCount=Math.max(0,Math.trunc(Number(profFlags.retries?.[item.id+':'+variant]??0)));
 const retryReduction=meta.retryReduction?retryCount*Number(meta.retryReduction):0;
 return {rank,baseCost,baseCD,cost:Math.floor(baseCost*mult*(1-discount/100)*(retry?0.1:1)),retry,retryCount,retryReduction,difficulty:Math.max(0,baseCD-(meta.dynamicCD?0:reduction)-retryReduction),die:restoration&&baseDie?Math.max(baseDie,minimum):baseDie,discount,reduction};
}
export function professionRollTotal(total,natural,rank){return total+(['master','grandMaster'].includes(rank)&&natural<10?10-natural:0);}
export function recoveredResource(resource){
 const amount=resource.recoveryAmount??resource.max;
 return {...resource,value:Math.min(resource.max,resource.value+amount)};
}
export function professionReserve(resources,item,kind){
 const id=`profession:${item.id}:${kind}`;
 let reserve=resources.find(resource=>resource.id===id);
 if(!reserve){reserve={id,name:`${item.name} · ${kind==='advantage'?'vantagem':'sucesso'}`,value:3,max:3,recovery:'long',recoveryAmount:kind==='success'?1:null,source:item.uuid};resources.push(reserve);}
 if(reserve.value<1)throw new Error('Não há usos profissionais restantes.');
 reserve.value--;return reserve;
}
export function professionPlan(actor,source,skills=[],{trainingConfirmed=false}={}){
 const existing=[...(actor.items??[])].filter(item=>item.type==='profession');
 const without=source.system.identifier==='sem-profissao';
 if(without&&skills.some(skill=>['haki','supernatural','luck'].includes(skill)))throw new Error('Foco não permite Haki, Sobrenatural ou Sorte.');
 if(existing.some(item=>item.system.identifier==='sem-profissao'))throw new Error('Sem Profissão impede aprender profissões.');
 if(without&&existing.length)throw new Error('A escolha Sem Profissão exige não possuir profissões.');
 const level=actor.system.progression.level;
 if(source.type!=='profession')throw new Error('Selecione uma profissão.');
 if(existing.some(item=>item.system.identifier&&item.system.identifier===source.system.identifier))throw new Error('Esta profissão já está na ficha.');
 const extra=hasIndividuality(actor,'pau-para-toda-obra')?1:0;
 if(hasIndividuality(actor,'ignorante')&&existing.length)throw new Error('Ignorante mantém apenas a profissão escolhida na criação.');
 const maximum=actor.type==='npc'?1:1+extra+Math.floor(level/5);
 if(existing.length>=maximum)throw new Error('Não há uma escolha de profissão disponível neste nível.');
 const initial=actor.type==='character'&&existing.length===0;
 const count=initial||without?(source.system.profession?.initialSkillCount??0):0;
 const rawOptions=(source.system.profession?.skillOptions??[]).filter(skill=>!without||!['haki','supernatural','luck'].includes(skill));
 const options=filterAvailableSkillOptions(actor.system,{kind:'skill',count,options:rawOptions}).options.filter(skill=>!without||!['haki','supernatural','luck'].includes(skill));
 if(skills.length!==count||new Set(skills).size!==skills.length||skills.some(skill=>!options.includes(skill)))throw new Error(`Escolha ${count} perícia(s) inicial(is) válidas, distintas e ainda sem proficiência.`);
 return {initial,benefits:skills.map(key=>({kind:'skill',key,amount:1}))};
}
