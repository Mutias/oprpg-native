import {bookDescription} from './book-descriptions.mjs';

export const ROKUSHIKI='rokushiki';
export const LIVING_WEAPON={
 'tecnica-assassina':'Técnica Assassina', 'execucao-impecavel':'Execução Impecável',
 'folego-treinado':'Fôlego Treinado', 'oportunidade-traicoeira':'Ataque de Oportunidade Traiçoeiro',
 'reacao-defensiva':'Reação Defensiva', 'habilidades-dominadas':'Habilidades Dominadas'
};
export const SPECIALIZATIONS={soru:'Soru: Ikyaku',shigan:'Jusshigan',tekkai:'Tekkai Kenpo',rankyaku:'Rankyaku: Kiri Shigure',kamie:'Kamie: Slime',geppo:'Geppo: Moon'};
const flag={rokushikiReviewed:1};
const tags=['style:rokushiki'];
const step=(id,label,kind,level,count,options,extra={})=>({id,label,kind,level,count,options,scope:'style',amount:1,cap:20,allowRepeat:false,initialOnly:false,...extra});
function document(id,name,type,level,page,activity,resolution,description=''){
 return {
  id,name,type,img:'systems/oprpg-native/ui/official/classes/rokushiki.webp',
  system:{
   identifier:id.replace(/^(feature|auxiliary|technique|weapon)-/,'').replace(/-rokushiki$/,''),
   origin:'official',contentVersion:'2.1-rokushiki-1',source:`Jogador 2.1, p.${page}`,
   tags,levelRequirement:level,rulesReviewed:true,
   activity:{activation:'other',attribute:'strength',proficient:true,powerCost:0,damageFormula:'',range:'Pessoal',...activity},
   resolution:{kind:'utility',addAttributeToDamage:false,...resolution},description
  },
  flags:{'oprpg-native':{...flag}}
 };
}

// Keep the existing book text and identifiers; only replace the inaccurate inherited profiles.
export function rokushikiCatalog(base){
 const entries=base.filter(item=>item.id==='style-rokushiki'||item.system.tags?.includes(tags[0])).map(item=>structuredClone({...item,system:{...item.system,...bookDescription(item)}}));
 for(const item of entries){
  item.flags={...item.flags,'oprpg-native':{...item.flags?.['oprpg-native'],...flag}};
  Object.assign(item.system,{rulesReviewed:true,contentVersion:'2.1-rokushiki-1'});
 }
 const find=id=>entries.find(item=>item.system.identifier===id);
 const patch=(id,activity,resolution,variants=[])=>{const item=find(id);Object.assign(item.system,{activity:{...item.system.activity,...activity},resolution:{kind:'utility',addAttributeToDamage:false,...resolution},variants});};
 patch('tobu-shigan',{area:{shape:'none'}}, {kind:'attack',damageType:'piercing',addAttributeToAttack:true});
 patch('rankyaku-hakurai',{}, {kind:'save',saveAttribute:'dexterity',damageType:'slashing',onSave:'half'});
 patch('shigan-oren',{}, {kind:'attack',damageType:'piercing',addAttributeToAttack:true,secondarySaveAttribute:'constitution',techniqueTarget:true},[
  {id:'madara',name:'Shigan: Madara · nível 12',activity:{powerCost:10,damageFormula:'10d10'},resolution:{kind:'attack',damageType:'piercing',addAttributeToAttack:true,secondarySaveAttribute:'constitution',techniqueTarget:true}}
 ]);
 patch('rankyaku-amanedachi',{}, {kind:'save',saveAttribute:'dexterity',damageType:'slashing',onSave:'half',structureMultiplier:2});
 patch('rokushiki-ogi-rokuogan',{}, {kind:'attack',damageType:'thunder',addAttributeToAttack:true});
 patch('shugan',{}, {kind:'attack',damageType:'piercing',addAttributeToAttack:true,techniqueTarget:true});
 patch('rokushiki-ogi-sai-dai-rin-rokuogan',{}, {kind:'save',saveAttribute:'dexterity',damageType:'true',onSave:'half',structureMultiplier:2});
 patch('zanshin',{activation:'bonus',powerCost:2,range:'Pessoal',duration:'Até 10 minutos'},{});
 patch('kamisori',{activation:'bonus',powerCost:4,range:'Pessoal',duration:'Até o início do próximo turno'},{});
 patch('tekkai-utsugi',{activation:'reaction',powerCost:10,range:'Pessoal',duration:'Instantâneo'},{});
 const cores=[
  ['soru','Soru','auxiliary',1,{activation:'bonus',powerCost:2},{}],
  ['shigan','Shigan','technique',1,{activation:'powerful',powerCost:2,damageFormula:'2d10',range:'Toque'},{kind:'attack',damageType:'piercing',addAttributeToAttack:true,secondarySaveAttribute:'constitution',secondaryStatus:'bleeding',techniqueTarget:true}],
  ['tekkai','Tekkai','auxiliary',3,{activation:'reaction',powerCost:2},{}],
  ['rankyaku','Rankyaku','technique',3,{activation:'powerful',powerCost:4,damageFormula:'3d6',range:'15 metros · cone'},{kind:'save',saveAttribute:'dexterity',onSave:'half',damageType:'slashing',structureMultiplier:2}],
  ['kamie','Kamie','auxiliary',6,{activation:'reaction',powerCost:4},{}],
  ['geppo','Geppo','auxiliary',6,{activation:'bonus',powerCost:2},{}]
 ];
 for(const [key,name,type,level,activity,resolution]of cores){
  const item=document(`${type}-${key}-rokushiki`,name,type,level,102,{duration:type==='auxiliary'?'Até o início do próximo turno':'Instantâneo',...activity},resolution,
   `<p>${({soru:'Deslocamento +6 m; evita ataques de oportunidade e concede vantagem no próximo ataque comum.',shigan:'Ataque de toque; Constituição evita Sangramento.',tekkai:'6d10 PV Temporários contra danos físicos até o início do próximo turno; movimento zero até o fim do próximo turno.',rankyaku:'Destreza reduz o dano à metade; dano dobrado em estruturas.',kamie:'Contra cada ataque comum, d20 + Proficiência deve superar o d20 natural do atacante. Encerra ao sofrer dano.',geppo:'Voo igual ao deslocamento normal. Ao sofrer dano, Constituição CD 17 − modificador de Constituição evita a queda.'})[key]}</p>`);
  if(type==='technique')item.system.grade=key==='rankyaku'?2:1;
  item.flags['oprpg-native'].rokushikiCore=key;entries.push(item);
 }
 const variants={
  soru:{id:'ikyaku',name:'Soru: Ikyaku',activity:{activation:'bonus',powerCost:2,damageFormula:'4d8',range:'Criaturas atravessadas no movimento em linha reta'},resolution:{kind:'save',saveAttribute:'constitution',onSave:'none',damageType:'thunder',techniqueTarget:true}},
  tekkai:{id:'kenpo',name:'Tekkai Kenpo',activity:{activation:'bonus',powerCost:2},resolution:{kind:'utility'}},
  rankyaku:{id:'kiri',name:'Rankyaku: Kiri Shigure',activity:{activation:'powerful',powerCost:4,damageFormula:'4d8',range:'Uma criatura a até 15 metros'},resolution:{kind:'attack',autoHit:true,damageType:'slashing',structureMultiplier:1}},
  kamie:{id:'slime',name:'Kamie: Slime',activity:{activation:'bonus',powerCost:4,duration:'Até o final deste turno'},resolution:{kind:'utility'}}
 };
 for(const [key,variant]of Object.entries(variants))find(key).system.variants=[variant];
 const descriptions={
  'tecnica-assassina':'Gaste 1 PP para margem crítica 18–20 em uma técnica de combate do Rokushiki com jogada de ataque. Configure no item uma vez.',
  'execucao-impecavel':'Técnicas do Rokushiki custam 2 PP a menos, com mínimo de 1 PP.',
  'folego-treinado':'Recupere um nível adicional de exaustão ao concluir descanso longo; ao final de um descanso curto, gaste 6 PP para reduzir um nível.',
  'oportunidade-traicoeira':'Pode realizar ataque comum corpo a corpo como reação à entrada ou saída voluntária de uma criatura no alcance. Use o cartão normal da arma.',
  'reacao-defensiva':'Pode receber dano normal em vez do crítico usando sua reação. O Narrador aplica o dano normal no resolvedor de alvos.',
  'habilidades-dominadas':'Com PV e PP acima da metade e sem exaustão, pode usar as seis habilidades sem PP. Antes do nível 10, use somente o perfil original, sem outros benefícios.'
 };
 for(const [key,name]of Object.entries(LIVING_WEAPON))entries.push(document('feature-'+key+'-rokushiki',name,'feature',key==='habilidades-dominadas'?6:3,103,{activation:'passive'},{},`<p>${descriptions[key]}</p>`));
 entries.push(document('feature-pontos-de-rokushiki','Pontos de Rokushiki','feature',15,105,{activation:'passive'},{},'<p>Executar uma técnica do Rokushiki concede 1 PR, até metade do nível do estilo. Descanso longo zera os PR. Gaste 2 PR para um ataque comum adicional ou recuperar 30 PV; 1 PR dobra o movimento comum até o fim do turno, inclusive com Soru e Geppo.</p>'));
 entries.push(document('feature-mestre-rokushiki','Mestre Rokushiki','feature',18,105,{activation:'passive'},{},'<p>Distribua seis pontos de atributo; limite 24, com dois atributos escolhidos permitindo 30.</p>'));
 entries.push(document('feature-arma-de-massacre-rokushiki','Arma de Massacre','feature',19,105,{activation:'passive'},{},'<p>Técnicas e características de Rokushiki não gastam PP. Duas ações poderosas por turno. Uma vez por rodada, uma técnica/característica de reação ou ação bônus permite outra reação/ação bônus imediatamente, sem ataques ou dano nesse uso adicional. A mesa controla a sequência.</p>'));
 const style=find(ROKUSHIKI),adv=style.system.advancements;
 for(const entry of adv)if(entry.kind==='attribute'&&entry.level>=16)entry.cap=24;
 adv.push(step('rokushiki-primary','Atributo primário permanente','trait',1,1,['strength','dexterity'].map(key=>'Rokushiki · primário: '+key)));
 for(const item of entries.filter(item=>['technique','auxiliary'].includes(item.type)))adv.push(step('rokushiki-grant-'+item.system.identifier,'Aprender '+item.name,'item',item.system.levelRequirement,1,['catalog:'+item.id]));
 for(const level of [6,9,12,15])adv.push(step('rokushiki-physical-'+level,'Atributos Aperfeiçoados · dois pontos físicos','attribute',level,2,['strength','dexterity','constitution'],{allowRepeat:true,cap:30}));
 for(const [level,id]of [[15,'feature-pontos-de-rokushiki'],[18,'feature-mestre-rokushiki'],[19,'feature-arma-de-massacre-rokushiki']])adv.push(step(id,'Característica: '+entries.find(item=>item.id===id).name,'item',level,1,['catalog:'+id]));
 style.system.automationNotes='Escolhas e benefícios pelo nível do estilo. A mesa decide os gatilhos narrativos; a ficha controla custos e efeitos numéricos.';
 const knownResolution=new Set(['kind','attackBonus','addAttributeToAttack','saveAttribute','saveDC','damageType','onSave','addAttributeToDamage','criticalThreshold','ignoreBudget','countsAsTechnique','legendaryCost']);
 const schemaResolution=new Set([...knownResolution,'secondarySaveAttribute']);
 const pickKeys=(obj,allowed)=>Object.fromEntries(Object.entries(obj??{}).filter(([key])=>allowed.has(key)));
 for(const item of entries){
  if(item.type==='style')continue;
  if(item.id==='feature-pontos-de-rokushiki')item.system.identifier='pontos-de-rokushiki';
  if(item.id==='feature-mestre-rokushiki')item.system.identifier='mestre-rokushiki';
  const profiles={};
  for(const [id,resolution]of [['primary',item.system.resolution],...(item.system.variants??[]).map(v=>[v.id,v.resolution])]){
   profiles[id]={resolution:Object.fromEntries(Object.entries(resolution??{}).filter(([key])=>!knownResolution.has(key)))};
  }
  if(item.system.identifier==='shigan-oren'&&profiles.madara){
   profiles.madara.activity={rokushikiMinimumLevel:12};
  }
  item.flags['oprpg-native'].rokushikiProfiles=profiles;
  const primarySchema=pickKeys(item.system.resolution,schemaResolution);
  for(const variant of item.system.variants??[]){
   const varSchema=pickKeys(variant.resolution,schemaResolution);
   variant.activity={...item.system.activity,...variant.activity};
   variant.resolution=variant.resolution?.kind&&variant.resolution.kind!==item.system.resolution.kind
    ?{addAttributeToDamage:false,...varSchema}
    :{...primarySchema,...varSchema};
  }
  item.system.resolution=primarySchema;
 }
 return entries;
}
