import {actorCommand} from './services.mjs';

export const NPC_HAKI_STAGES=Object.freeze({
  none:'Nenhum',
  inexperiente:'Inexperiente',
  treinado:'Treinado',
  perito:'Perito'
});

export const NPC_HAKI_STAGE_EFFECTS=Object.freeze({
  armament:{
    inexperiente:{extraDice:2,summary:'+2 dados de dano em jogadas de ataque (comum ou Técnica)'},
    treinado:{extraDice:3,summary:'+3 dados de dano em jogadas de ataque (comum ou Técnica)'},
    perito:{extraDice:4,summary:'+4 dados de dano em jogadas de ataque (comum ou Técnica)'}
  },
  observation:{
    inexperiente:{summary:'Jogadas de ataque (comum) da criatura recebem vantagem'},
    treinado:{summary:'Ataques comuns da criatura têm vantagem e ataques comuns contra ela sofrem desvantagem'},
    perito:{summary:'Ataques (comuns/Técnicas) da criatura têm vantagem e ataques (comuns/Técnicas) contra ela sofrem desvantagem'}
  },
  king:{
    inexperiente:{maxPcLevel:6,summary:'PJs de nível 6 ou menor têm PV reduzidos a 0 ao sofrer qualquer dano da criatura'},
    treinado:{maxPcLevel:8,summary:'PJs de nível 8 ou menor têm PV reduzidos a 0 ao sofrer qualquer dano da criatura'},
    perito:{maxPcLevel:10,summary:'PJs de nível 10 ou menor têm PV reduzidos a 0 ao sofrer qualquer dano da criatura'}
  }
});

export const NPC_HAKI_FEATURES=Object.freeze([
  // Armamento (Guia do Narrador p. 140)
  {id:'destruicao-interior',branch:'armament',branchLabel:'Haki do Armamento',name:'Destruição Interior',activation:'Aspecto',summary:'As jogadas de dano do detentor se tornam dano Verdadeiro.'},
  {id:'emissao',branch:'armament',branchLabel:'Haki do Armamento',name:'Emissão',activation:'Ação Poderosa',summary:'Ataque comum corpo a corpo com +2 dados de dano extra e alcance +1,5 m.'},
  {id:'fortalecer',branch:'armament',branchLabel:'Haki do Armamento',name:'Fortalecer',activation:'Aspecto',summary:'Ataques comuns ignoram resistências, invulnerabilidades e intangibilidade de Akuma no Mi.'},
  {id:'imbuir',branch:'armament',branchLabel:'Haki do Armamento',name:'Imbuir',activation:'Aspecto',summary:'Ataques comuns e Técnicas físicas ignoram resistências, invulnerabilidades e intangibilidade de Akuma no Mi.'},
  {id:'protecao',branch:'armament',branchLabel:'Haki do Armamento',name:'Proteção',activation:'Reação',summary:'Ao sofrer dano, reduz o dano final em 10 pontos.'},
  {id:'revestimento-absoluto',branch:'armament',branchLabel:'Haki do Armamento',name:'Revestimento Absoluto (Recarga 4-6)',activation:'Ação Bônus',summary:'Por 1 minuto, ganha resistência a todos os danos (exceto Verdadeiro) e imunidade a efeitos de Akuma no Mi.'},

  // Observação (Guia do Narrador p. 140)
  {id:'percepcao-espiritual',branch:'observation',branchLabel:'Haki da Observação',name:'Percepção Espiritual',activation:'Aspecto',summary:'Percebe tudo a até 15 m mesmo sem visão e enxerga criaturas vivas como auras.'},
  {id:'percepcao-expandida',branch:'observation',branchLabel:'Haki da Observação',name:'Percepção Expandida',activation:'Reação',summary:'Ao sofrer um acerto crítico comum, usa a reação para sofrer apenas o dano de um acerto normal.'},
  {id:'sentir-emocoes',branch:'observation',branchLabel:'Haki da Observação',name:'Sentir Emoções',activation:'Aspecto',summary:'Detecta emoções a até 15 m e fica imune à condição Surpreso.'},
  {id:'visao-do-futuro',branch:'observation',branchLabel:'Haki da Observação',name:'Visão do Futuro (5/dia)',activation:'Ação Bônus',summary:'Garante sucesso automático em um ataque/Salvaguarda ou força falha de um alvo sem Ver o Futuro.'},

  // Rei (Guia do Narrador p. 140)
  {id:'infusao',branch:'king',branchLabel:'Haki do Rei',name:'Infusão (Recarga 4-6)',activation:'Aspecto',summary:'Resultados 15–19 no d20 corpo a corpo (não-críticos) causam dano máximo.'},
  {id:'dominacao',branch:'king',branchLabel:'Haki do Rei',name:'Dominação',activation:'Ação Poderosa',summary:'Intimida animal (Salv. Vontade), impedindo-o de atacar até ser agredido.'},
  {id:'incapacitacao',branch:'king',branchLabel:'Haki do Rei',name:'Incapacitação',activation:'Ação',summary:'Desmaia criaturas hostis à escolha a até 30 m (Salv. Vontade).'},
  {id:'intimidacao',branch:'king',branchLabel:'Haki do Rei',name:'Intimidação',activation:'Ação Bônus',summary:'Impõe condição Amedrontado a até 30 m (Salv. Vontade).'},
  {id:'liberacao-magnifica',branch:'king',branchLabel:'Haki do Rei',name:'Liberação Magnífica (Recarga 3-6)',activation:'Ação Poderosa',summary:'Aura de 18 m por 1 min impede/interrompe Técnicas, Manifestações e Aspectos de Akuma no Mi hostis.'}
]);

import {postNauticalNotice} from './nautical-chat-card.mjs';

const NON_TRUE_TYPES=['slashing','piercing','bludgeoning','fire','cold','lightning','acid','poison','psychic','necrotic','radiant','thunder','force'];
const esc=v=>foundry.utils.escapeHTML(String(v??''));

async function postNpcHakiCard(actor,title,text){
  return postNauticalNotice(actor,{title,text,category:'haki'});
}

export function npcHakiState(actor){
  const raw=actor?.system?.npcHaki??{};
  const valid=v=>Object.hasOwn(NPC_HAKI_STAGES,v)?v:'none';
  return {
    armamentStage:valid(raw.armamentStage),
    observationStage:valid(raw.observationStage),
    kingStage:valid(raw.kingStage),
    features:Array.isArray(raw.features)?raw.features.filter(id=>NPC_HAKI_FEATURES.some(f=>f.id===id)):[],
    coatingActive:Boolean(raw.coatingActive),
    visionUses:Math.max(0,Math.trunc(Number(raw.visionUses??5)))
  };
}

export function npcHakiSummary(actor){
  const st=npcHakiState(actor);
  const featSet=new Set(st.features);
  const activeFeatures=NPC_HAKI_FEATURES.filter(f=>featSet.has(f.id));
  const stageOptions=(selected)=>Object.entries(NPC_HAKI_STAGES).map(([value,label])=>({value,label,selected:value===selected}));
  const branches=[
    {id:'armament',label:'Haki do Armamento',stage:st.armamentStage,stageLabel:NPC_HAKI_STAGES[st.armamentStage],stageSummary:NPC_HAKI_STAGE_EFFECTS.armament[st.armamentStage]?.summary??''},
    {id:'observation',label:'Haki da Observação',stage:st.observationStage,stageLabel:NPC_HAKI_STAGES[st.observationStage],stageSummary:NPC_HAKI_STAGE_EFFECTS.observation[st.observationStage]?.summary??''},
    {id:'king',label:'Haki do Rei',stage:st.kingStage,stageLabel:NPC_HAKI_STAGES[st.kingStage],stageSummary:NPC_HAKI_STAGE_EFFECTS.king[st.kingStage]?.summary??''}
  ].map(b=>({
    ...b,
    stageOptions:stageOptions(b.stage),
    features:NPC_HAKI_FEATURES.filter(f=>f.branch===b.id).map(f=>({
      ...f,
      enabled:featSet.has(f.id),
      isCoating:f.id==='revestimento-absoluto',
      isVision:f.id==='visao-do-futuro'
    }))
  }));
  const hasHaki=st.armamentStage!=='none'||st.observationStage!=='none'||st.kingStage!=='none'||activeFeatures.length>0;
  const badges=[];
  if(st.armamentStage!=='none')badges.push(`Armamento: ${NPC_HAKI_STAGES[st.armamentStage]}`);
  if(st.observationStage!=='none')badges.push(`Observação: ${NPC_HAKI_STAGES[st.observationStage]}`);
  if(st.kingStage!=='none')badges.push(`Rei: ${NPC_HAKI_STAGES[st.kingStage]}`);
  if(st.coatingActive&&featSet.has('revestimento-absoluto'))badges.push('Revestimento Absoluto ativo');
  return {
    hasHaki,
    ...st,
    armamentLabel:NPC_HAKI_STAGES[st.armamentStage],
    observationLabel:NPC_HAKI_STAGES[st.observationStage],
    kingLabel:NPC_HAKI_STAGES[st.kingStage],
    armamentEffect:NPC_HAKI_STAGE_EFFECTS.armament[st.armamentStage]?.summary??'',
    observationEffect:NPC_HAKI_STAGE_EFFECTS.observation[st.observationStage]?.summary??'',
    kingEffect:NPC_HAKI_STAGE_EFFECTS.king[st.kingStage]?.summary??'',
    activeFeatures,
    branches,
    badges
  };
}

export function npcHakiItemRules(system){
  const actor=system?.parent;
  if(!actor||actor.type!=='npc')return [];
  const st=npcHakiState(actor);
  const rules=[];
  if(st.features.includes('sentir-emocoes')){
    rules.push({kind:'conditionImmunity',key:'Surpreso',value:1,source:'Haki da Observação · Sentir Emoções'});
  }
  if(st.coatingActive&&st.features.includes('revestimento-absoluto')){
    for(const type of NON_TRUE_TYPES){
      rules.push({kind:'resistance',key:type,value:1,source:'Revestimento Absoluto · Haki NPC'});
    }
  }
  return rules;
}

const BESTIARY_IMMEDIATE_SAVES=Object.freeze({
  'laser-palm':{attribute:'constitution',status:'burned'},
  'golpe-covarde':{attribute:'constitution',status:'bleeding'},
  'tiro-covarde':{attribute:'constitution'},
  'shigan-oren':{attribute:'constitution'},
  'power-thrust':{attribute:'strength'}
});

function bestiaryTechnique(item,activity,resolution){
  if(item.system?.origin!=='official'||item.system.source!=='OP RPG — Manual dos Inimigos'||!['technique','auxiliary'].includes(item.type))return {activity,resolution};
  const {identifier,description=''}=item.system;
  const text=description.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  if(!activity.area?.shape||activity.area.shape==='auto'){
    if(/Efeito alvo [úu]nico|alcance [^.]+, um alvo/i.test(text)){
      activity={...activity,area:{...activity.area,shape:'none'}};
    }else{
      const lineWidth=text.match(/(?:\(Linha\)\s*e\s*|comprimento\s*e\s*)(\d+(?:[,.]\d+)?)\s*metros?\s+de largura/i);
      if(lineWidth)activity={...activity,area:{...activity.area,shape:'line',width:Number(lineWidth[1].replace(',','.'))}};
    }
  }
  if(identifier==='geppo'&&resolution.kind==='save'&&!activity.damageFormula&&/Ao receber dano/i.test(text)){
    resolution={...resolution,kind:'utility'};
  }
  const immediateSave=BESTIARY_IMMEDIATE_SAVES[identifier];
  if(immediateSave&&resolution.kind==='attack'&&!resolution.secondarySaveAttribute&&!resolution.secondarySaveDisabled){
    const dc=text.match(/Salvaguarda de (?:Constitui[çc][ãa]o|For[çc]a)\s+CD\s+(\d+)/i);
    if(dc)resolution={...resolution,saveDC:resolution.saveDC??Number(dc[1]),secondarySaveAttribute:immediateSave.attribute,...(immediateSave.status?{secondaryStatus:immediateSave.status}:{})};
  }
  return {activity,resolution};
}

export function npcHakiActivity(item,activity,resolution){
  const actor=item?.actor;
  if(!actor||actor.type!=='npc'||!resolution)return {activity,resolution,components:[]};
  ({activity,resolution}=bestiaryTechnique(item,activity,resolution));
  const st=npcHakiState(actor);
  const components=[];
  const notes=[...(resolution.npcHakiNotes??[])];
  const isAttack=resolution.kind==='attack'&&(item.type==='weapon'||item.type==='technique');

  const armMeta=NPC_HAKI_STAGE_EFFECTS.armament[st.armamentStage];
  if(armMeta&&isAttack&&activity?.damageFormula){
    const faces=String(activity.damageFormula).match(/\d+d(\d+)/i)?.[1]??'8';
    components.push({
      formula:`${armMeta.extraDice}d${faces}`,
      type:resolution.damageType||'bludgeoning',
      label:`Haki do Armamento (${NPC_HAKI_STAGES[st.armamentStage]})`
    });
    notes.push(`Haki do Armamento (${NPC_HAKI_STAGES[st.armamentStage]}): +${armMeta.extraDice}d${faces}`);
  }

  if(st.features.includes('destruicao-interior')&&activity?.damageFormula){
    resolution={...resolution,damageType:'true'};
    notes.push('Destruição Interior (dano convertido para Verdadeiro)');
  }
  if(isAttack&&((item.type==='weapon'&&st.features.includes('fortalecer'))||st.features.includes('imbuir'))){
    resolution={...resolution,ignoreNonHakiResistance:true};
    notes.push('Haki Armamento (ignora resistências, invulnerabilidades e intangibilidade de Akuma no Mi)');
  }
  if(isAttack&&st.features.includes('emissao')&&item.type==='weapon'&&activity.activation==='powerful'){
    const faces=String(activity.damageFormula||'1d8').match(/\d+d(\d+)/i)?.[1]??'8';
    components.push({formula:`2d${faces}`,type:resolution.damageType||'bludgeoning',label:'Emissão · Haki NPC'});
    notes.push('Emissão (+2 dados de dano extra e alcance +1,5 m)');
  }
  if(st.observationStage!=='none'&&isAttack){
    notes.push(`Observação (${NPC_HAKI_STAGES[st.observationStage]}): ${NPC_HAKI_STAGE_EFFECTS.observation[st.observationStage].summary}`);
  }
  if(st.kingStage!=='none'&&isAttack){
    notes.push(`Haki do Rei (${NPC_HAKI_STAGES[st.kingStage]}): PJs nv. ≤ ${NPC_HAKI_STAGE_EFFECTS.king[st.kingStage].maxPcLevel} caem a 0 PV ao sofrer dano`);
  }
  if(st.features.includes('infusao')&&item.type==='weapon'){
    notes.push('Infusão do Rei: resultados 15–19 (não-críticos) causam dano máximo');
  }

  if(notes.length)resolution={...resolution,npcHakiNotes:notes};
  return {activity,resolution,components};
}

export async function toggleNpcHakiFeature(actor,featureId){
  if(!actor?.isOwner||actor.type!=='npc')throw new Error('Operação exclusiva de ficha de NPC.');
  if(!NPC_HAKI_FEATURES.some(f=>f.id===featureId))throw new Error('Característica de Haki inválida.');
  return actorCommand(actor,async()=>{
    const st=npcHakiState(actor);
    const list=new Set(st.features);
    if(list.has(featureId))list.delete(featureId);
    else list.add(featureId);
    await actor.update({'system.npcHaki.features':[...list]});
    return {features:[...list]};
  });
}

export async function toggleNpcHakiCoating(actor){
  if(!actor?.isOwner||actor.type!=='npc')throw new Error('Operação exclusiva de ficha de NPC.');
  return actorCommand(actor,async()=>{
    const st=npcHakiState(actor);
    const next=!st.coatingActive;
    await actor.update({'system.npcHaki.coatingActive':next});
    await postNpcHakiCard(actor,'Haki · Revestimento Absoluto',next?'Ativo: resistência a todos os tipos de dano (exceto Verdadeiro) e imunidade a efeitos de Akuma no Mi por 1 minuto.':'Revestimento Absoluto encerrado.');
    return {coatingActive:next};
  });
}

export async function useNpcHakiFeature(actor,featureId){
  if(!actor?.isOwner||actor.type!=='npc')throw new Error('Operação exclusiva de ficha de NPC.');
  const feat=NPC_HAKI_FEATURES.find(f=>f.id===featureId);
  if(!feat)throw new Error('Característica de Haki inválida.');
  return actorCommand(actor,async()=>{
    if(featureId==='revestimento-absoluto'){
      const st=npcHakiState(actor);
      const next=!st.coatingActive;
      await actor.update({'system.npcHaki.coatingActive':next});
      await postNpcHakiCard(actor,feat.name,next?feat.summary:'Revestimento Absoluto desativado.');
      return {coatingActive:next};
    }
    if(featureId==='visao-do-futuro'){
      const st=npcHakiState(actor);
      if(st.visionUses<1)throw new Error('Visão do Futuro sem usos restantes (0/5).');
      const remaining=st.visionUses-1;
      await actor.update({'system.npcHaki.visionUses':remaining});
      await postNpcHakiCard(actor,`${feat.name} (${remaining}/5 restantes)`,feat.summary);
      return {visionUses:remaining};
    }
    await postNpcHakiCard(actor,`${feat.branchLabel} · ${feat.name}`,feat.summary);
    return {used:featureId};
  });
}
