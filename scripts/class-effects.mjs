import {validateDamageFormula} from './damage-formula.mjs';

export const AUTOMATED_STYLES=['espadachim-careca','black-leg','guerrilheiro','ciborgue','carateca-homem-peixe','rokushiki'];
const p=(key,label,formula,hint='',dice=false)=>({key,label,formula:String(formula),hint,dice});
export const CLASS_EFFECTS={
 'basic-defense':{
  'aprimoramento-de-atributo':[p('points','Pontos de atributo',2),p('maximum','Limite do atributo',20)],
  'dificuldade-inefavel':[p('difficulty','Acréscimo nas CDs','floor(@prof / 2) + @dificuldadeNivel')],
  'gerenciamento-de-energia':[p('dice','Quantidade de dados','@energiaDados'),p('faces','Faces do dado',8),p('uses','Usos por descanso longo','@energiaUsos')],
  'mente-e-corpo':[p('uses','Usos por descanso longo',3),p('seconds','Duração em segundos',600)],
  'mira-treinada':[p('enabled','Aumento de passo de dano',1)],
  'perito-em-tecnicas':[p('refundUses','Isenções por descanso longo','@prof')],
  'preparacao-para-a-batalha':[p('uses','Usos por descanso longo',1),p('seconds','Duração em segundos',60),p('dice','Dados auxiliares da técnica',3)],
  'primeiros-socorros':[p('healing','Cura por nível do alvo',10),p('temporary','PV temporários','4d10','',true)],
  'prodigio-do-combate':[p('critical','Margem de crítico',19)],
  'quebrador-de-regras':[p('choices','Escolhas disponíveis','@quebradorEscolhas')],
  'recuo-estrategico':[p('uses','Usos por descanso longo',3)],
  'reflexo-afiado':[],
  'retomar-o-folego':[p('dice','Quantidade de dados','@folegoDados'),p('faces','Faces do dado',10),p('uses','Usos por descanso longo',3)],
  'robusto':[],
  'sortudo':[p('uses','Usos por descanso longo',3)],
  'superando-limites':[p('uses','Usos por descanso longo',1),p('recovery','PP recuperados','@nivel + floor(@prof / 2)')],
  'superioridade-absoluta':[p('increment','Acréscimo por derrota',5),p('maximum','Acréscimo máximo',15)],
  'concentracao-inabalavel':[p('uses','Usos por descanso longo',1),p('secondBonus','Bônus no segundo teste',2),p('concentrationCap','CD máxima de concentração a partir do nível 10',25)],
  'corpo-de-guerreiro':[p('unarmedDie','Faces do dado desarmado','2 + 2 * ceil(@nivel / 5)'),p('base','CR base',10),p('primaryMinimum','Mínimo do atributo primário',1),p('constitutionCap','Limite da parcela de Constituição','max(1, floor(@nivel / 2))')],
  'defesa-ofensiva':[p('base','CR base',10),p('guard','Em Guarda','floor(@prof / 2)'),p('parry','Aparar','@prof'),p('improvedGuard','Guarda Aprimorada','@guardaAprimorada')],
 },
 'espadachim-careca':{
  ittoryu:[p('attack','Acerto de ataque comum',2,'Com a postura ativa e arma cortante empunhada.'),p('damage','Dano Cortante de ataque comum',3)],
  santoryu:[p('defense','CR da postura','1 + @inimigos','Até dois inimigos próximos, conforme o painel da postura.')],
  empunhadura:[p('strong','Dano da Lâmina Forte','@laminaForte'),p('gentleDie','Dado mínimo da Lâmina Gentil',10)],
  'aura-gaviao':[p('attack','Acerto de técnicas com arma cortante',3)],
  'aura-demoniaca':[p('damage','Dano adicional com arma cortante','1d10','Somente durante Aura Demoníaca.',true)],
  'aura-touro':[p('vitality','PV máximos adicionais','@touro','Acompanha o nível de aquisição da aura.')],
  'roubar-tecnicas':[p('power','PP máximos por técnica roubada',2)],
  'honra-de-um-espadachim':[p('reduction','Redução do primeiro ataque frontal',10)],
 },
 'black-leg':{
  godspeed:[p('movement','Deslocamento mínimo','@godspeed')],
  'diable-jambe':[p('kick','Dano de Fogo dos chutes','1d@diable','d4; d6 no nível 7; d8 no nível 11; d12 durante Ifrit.',true),p('technique','Dados de Fogo das técnicas','@meioGrau','Quantidade de dados do mesmo tamanho da técnica.')],
  'ifrit-jambe':[p('damage','Dano fixo de Fogo dos chutes',5)],
  'hell-memories':[p('technique','Dados de Fogo das técnicas do estilo','@grau')],
 },
 guerrilheiro:{
  'mestre-das-armas':[p('orderAttack','Acerto por Ponto de Ordem',1),p('orderDamage','Dano comum por Ponto de Ordem',1),p('orderDice','Dados da técnica por Ponto de Ordem',1)],
  'guerrilheiro-apt-arqueiro':[p('attack','Acerto de Ataque Preciso',3),p('damage','Dano de Ataque Preciso',1)],
  'guerrilheiro-apt-atirador':[p('attack','Acerto de Passo Seguro',2),p('defense','CR de Passo Seguro',1)],
  'guerrilheiro-apt-barbaro':[p('attack','Acerto de Ataque Bruto',1),p('damage','Dano de Ataque Bruto',3),p('recklessAttack','Acerto de Lunático',-5),p('recklessDamage','Dano de Lunático',10)],
  'guerrilheiro-apt-espadachim':[p('attack','Acerto de Ataque Estável',2),p('damage','Dano de Ataque Estável',2)],
  'guerrilheiro-apt-ardiloso':[p('defense','CR de Postura Defensiva',2)],
  'guerrilheiro-apt-lanceiro':[p('defense','CR de Arma Longa',1)],
  'doutrinamento':[p('attacks','Ataques por ação',2)],
  'super-soldado':[p('defense','CR final',30),p('attribute','Testes de atributo e salvaguardas',5),p('movement','Deslocamento',18),p('regenerationHP','PV recuperados no início do turno','12d10','Enquanto Super Soldado estiver ativo e o personagem tiver PV.',true),p('regenerationPP','PP recuperados no início do turno','4d6','Enquanto Super Soldado estiver ativo.',true)],
 },
 ciborgue:{
  'cyborg-tech-giga-arm':[p('defense','CR adicional',1),p('multiplier','Proficiência de Força',1.5),p('attacks','Ataques por ação',2)],
  'escudo-metalico':[p('defense','CR adicional',2)],
  'cyborg-mod-pernas-adaptaveis':[p('movement','Deslocamento mínimo',12)],
  'cyborg-mod-pele-de-aco':[p('defense','CR base','@peleAco')],
  'cyborg-mod-strong-hammer':[p('normalDie','Dado do ataque corporal',10),p('gigaDie','Dado com Giga Arm',12)],
  overclock:[p('movement','Deslocamento mínimo',15),p('damage','Dano Elétrico dos ataques comuns','1d6','Enquanto Overclock estiver ativo.',true)],
  'protocolo-de-combate-avancado':[p('attack','Acerto do Protocolo Ofensivo',3),p('damage','Dano do Protocolo Ofensivo',5),p('reduction','Redução do Protocolo Defensivo','@estilo')],
  'hard-armor':[p('defense','CR final',25),p('damage','Dano corporal','2d12','Durante Hard Armor ou Piloto Automático.',true)],
  'arma-assimilada':[p('physical','Dano físico','2d6','Tipo da arma.',true),p('elemental','Dano elemental','1d6','Tipo escolhido na arma.',true)],
 },
 'carateca-homem-peixe':{
  mizugokoro:[p('ultramarine','Dados adicionais de Ultramarine',2)],
  'gyojin-karate-giganteum':[p('reduction','Redução de dano recebido',5)],
  'dai-uzu':[p('defense','CR adicional',6)],
  'gentileza-do-mar':[p('reduction','Redução de PP por grau',1)],
 },
 rokushiki:{
  'analise-aprofundada':[p('damage','Dano contra o alvo analisado','3d8','Somente contra o alvo registrado em Análise Aprofundada.',true)],
  tekkai:[p('kenpo','Dano desarmado de Tekkai Kenpo','1d8','Enquanto a reserva de Tekkai e Kenpo estiverem ativos.',true)],
  'execucao-impecavel':[p('reduction','Redução de custo em PP',2)],
 }
};
export const itemStyle=item=>item?.system?.tags?.find(tag=>AUTOMATED_STYLES.some(style=>tag==='style:'+style))?.slice(6)??(item?.type==='feature'&&item.system.tags?.includes('basic-ability')&&CLASS_EFFECTS['basic-defense'][item.system.identifier]?'basic-defense':undefined);
export function classEffectData(item){
 const style=itemStyle(item),parameters=CLASS_EFFECTS[style]?.[item.system.identifier]??[],rules=item.system.rules??[];
 if(!style||!parameters.length&&!rules.length)return [];
 return [{_id:'OPClassEffect001',name:item.name+' · automação',img:item.img??'icons/svg/lightning.svg',transfer:true,system:{changes:[]},flags:{'oprpg-native':{classAutomation:{version:1,style,identifier:item.system.identifier,parameters:structuredClone(parameters),rules:structuredClone(rules)}}}}];
}
export function classEffectRollData(actor,style,extra={}){
 const level=actor?.system?.progression?.styles?.find(row=>row.identifier===style)?.levels??0;
 const attributes=Object.fromEntries(Object.entries(actor?.system?.attributes??{}).map(([key,value])=>[key,{...value,modifier:actor.system._opAttributesPrepared===false?Math.floor((value.base-10)/2):value.modifier??Math.floor((value.base-10)/2)}]));
 const aliases=Object.fromEntries(Object.entries({for:'strength',des:'dexterity',con:'constitution',sab:'wisdom',von:'will',pre:'presence'}).map(([key,id])=>[key,attributes[id]?.modifier??0]));
 const characterLevel=actor?.system?.progression?.level??1;
 return {energiaDados:characterLevel>=10?3:1,energiaUsos:characterLevel>=10?2:1,folegoDados:characterLevel>=12?6:2,dificuldadeNivel:characterLevel>=9?3:characterLevel>=6?2:0,quebradorEscolhas:characterLevel>=6?2:1,armDie:characterLevel>=16?12:characterLevel>=11?10:characterLevel>=6?8:6,lightCR:characterLevel>=14?3:characterLevel>=8?2:1,heavyPV:[0,42,64,86,103,120,142,164,186,203,220,242,264,286,303,320,342,364,386,403,420][Math.min(20,characterLevel)],grau:1,observacao:actor?.system?.haki?.observation??0,...aliases,attributes,nivel:characterLevel,prof:actor?.system?.proficiency?.bonus??2,guardaAprimorada:characterLevel>=13?2:characterLevel>=5?1:0,estilo:level,laminaForte:Math.min(5,Math.floor(level/2)),godspeed:level>=12?18:level>=8?15:level>=3?12:0,peleAco:level>=13?21:level>=6?19:17,inimigos:Math.min(2,Math.max(0,actor?.getFlag?.('oprpg-native','swordsman')?.nearbyHostiles??0)),...extra};
}
export function classParameter(actor,style,identifier,key,fallback,extra={}){
 const item=[...(actor?.items??[])].find(item=>itemStyle(item)===style&&item.system.identifier===identifier);
 if(!item?.getFlag?.('oprpg-native','classEffectsVersion'))return fallback;
 const activeAuto=[...(item.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.classAutomation&&!effect.disabled&&effect.transfer!==false&&!effect.isSuppressed);
 const effect=[...(item.effects??[])].find(effect=>effect.flags?.['oprpg-native']?.classAutomation?.parameters?.some(parameter=>parameter.key===key));
 if(!effect)return activeAuto?fallback:(typeof fallback==='string'?'0':0);
 if(effect.disabled||effect.transfer===false||effect.isSuppressed)return typeof fallback==='string'?'0':0;
 const parameter=effect.flags['oprpg-native'].classAutomation.parameters.find(parameter=>parameter.key===key),data=classEffectRollData(actor,style,extra);
 validateDamageFormula(parameter.formula,data,{deterministic:!parameter.dice});
 return parameter.dice?Roll.replaceFormulaData(parameter.formula,data):new Roll(parameter.formula,data).evaluateSync().total;
}
export function classEffectRules(item){
 if(!item.getFlag?.('oprpg-native','classEffectsVersion'))return item.system.rules??[];
 return [...(item.effects??[])].filter(effect=>!effect.disabled&&effect.transfer!==false&&!effect.isSuppressed).flatMap(effect=>effect.flags?.['oprpg-native']?.classAutomation?.rules??[]);
}
const synchronizingEffects=new WeakMap();
export function synchronizeClassEffects(item){
 if(synchronizingEffects.has(item))return synchronizingEffects.get(item);
 const pending=(async()=>{
  if(!item.isOwner||item.getFlag('oprpg-native','classEffectsVersion'))return;
  const data=classEffectData(item);if(!data.length)return;
  if(![...item.effects].some(effect=>effect.flags?.['oprpg-native']?.classAutomation))await item.createEmbeddedDocuments('ActiveEffect',data,{keepId:true});
  await item.update({'flags.oprpg-native.classEffectsVersion':1});
 })();
 synchronizingEffects.set(item,pending);void pending.finally(()=>synchronizingEffects.delete(item)).catch(()=>{});return pending;
}
