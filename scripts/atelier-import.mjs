import {ATTRIBUTES} from './rules.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {CONDITIONS} from './conditions.mjs';

const ACTIONS = Object.freeze({power:'powerful',bonus:'bonus',reaction:'reaction'});
const AREA_SHAPES = Object.freeze({sphere:'circle',cylinder:'circle',cone:'cone',line:'line',emanation:'emanation'});
const TRANSFER_SHAPES = ['touch','personal',...Object.keys(AREA_SHAPES)];
const DESCRIPTION_FIELDS = Object.freeze({
  effects:'Efeitos', reductions:'Reduções', costBreakdown:'Cálculo do custo', notes:'Observações', warnings:'Avisos do Ateliê'
});

function check(valid, message){
  if(!valid)throw new Error(message);
}

function boundedText(value, limit, label){
  check(typeof value==='string'&&value.length<=limit,`${label} inválido.`);
  return value;
}

function textList(value, label){
  check(Array.isArray(value)&&value.length<=100,`${label} inválido.`);
  return value.map(entry=>boundedText(entry,20000,label));
}

function normalize(value){
  return String(value??'').normalize('NFD').replace(/\p{M}+/gu,'').trim().toLowerCase();
}

function lookup(options,value){
  const normalized=normalize(value);
  return Object.entries(options).find(([id,name])=>id===normalized||normalize(name)===normalized)?.[0];
}

function escapeHTML(value){
  return value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
}

function legacyConditions(effects){
  return effects.flatMap(effect=>{
    // Match the exact line format emitted by the Ateliê before conditions became structured.
    const match=effect.match(/^([^\r\n]+?) — Salvaguarda de ([\p{L}]+)\./u);
    if(!match||!lookup(CONDITIONS,match[1]))return [];
    return [{
      name:match[1],
      save:match[2],
      area:effect.endsWith(' Aplicada em área.')||effect.endsWith(' Aplicada em área. Repete a Salvaguarda ao final de cada turno por até 1 minuto.'),
      repeatEndTurn:effect.endsWith(' Repete a Salvaguarda ao final de cada turno por até 1 minuto.')
    }];
  });
}

function convertConditions(form,effects,hasArea,warnings){
  const conditions=form.conditions===undefined?legacyConditions(effects):form.conditions;
  check(Array.isArray(conditions)&&conditions.length<=3,'Condições inválidas. O Ateliê permite até três por atividade.');
  const seen=new Set();
  const automated=[];
  const manual=[];
  for(const condition of conditions){
    const status=lookup(CONDITIONS,boundedText(condition?.name,300,'Condição'));
    const saveAttribute=lookup(ATTRIBUTES,boundedText(condition?.save,300,'Salvaguarda da condição'));
    check(status&&status!=='weakened'&&!seen.has(status)&&saveAttribute&&typeof condition.area==='boolean'&&typeof condition.repeatEndTurn==='boolean','Condição ou salvaguarda de condição inválida.');
    check(!condition.area||hasArea,'Uma condição em área precisa de uma atividade em área.');
    seen.add(status);
    if(hasArea&&!condition.area){
      const warning=`${CONDITIONS[status]} requer escolher um único alvo da área e será resolvida manualmente.`;
      warnings.push(warning);
      manual.push(warning);
    }else{
      automated.push({status,saveAttribute,seconds:condition.repeatEndTurn?60:0,area:condition.area});
    }
  }
  return {automated,manual};
}

function convertForm(form,attribute){
  const name=boundedText(form?.name,300,'Nome').trim();
  check(name,'Informe o nome da técnica.');
  check(['combat','aux','awakenedAux'].includes(form.kind),'Tipo de técnica inválido.');
  check(Number.isInteger(form.grade)&&form.grade>=1&&form.grade<=7,'Grau da técnica inválido.');
  check(['fruit','style'].includes(form.origin),'Origem da técnica inválida.');
  check(Number.isInteger(form.ppCost)&&form.ppCost>=1&&form.ppCost<=100,'O custo de PP deve ser um número inteiro entre 1 e 100.');
  check(Object.hasOwn(ACTIONS,form.action),'Tipo de ação inválido.');
  const description=boundedText(form.description,20000,'Descrição');
  const source=boundedText(form.originName??'',300,'Origem');
  const duration=boundedText(form.duration?.label,300,'Duração');
  check(form.duration.concentration===undefined||typeof form.duration.concentration==='boolean','Concentração inválida.');
  const sections=Object.fromEntries(Object.keys(DESCRIPTION_FIELDS).map(key=>[key,textList(form[key],DESCRIPTION_FIELDS[key])]));
  check(!textList(form.errors,'Pendências do Ateliê').length,`${name} possui pendências no Ateliê. Corrija o JSON na origem e exporte novamente.`);

  const range=form.range;
  check(['single','area'].includes(range?.target)&&TRANSFER_SHAPES.includes(range.shape)&&range.units==='m','Tipo de alcance inválido.');
  const rangeLabel=boundedText(range.label,300,'Alcance');
  const width=range.width??0;
  const height=range.height??0;
  check([range.distance,width,height].every(value=>Number.isFinite(value)&&value>=0&&value<=10000),'Medidas de alcance inválidas.');
  const hasArea=range.target==='area';
  const shape=hasArea?AREA_SHAPES[range.shape]:'none';
  check(shape&&(!hasArea||range.distance>0&&(shape!=='line'||width>0)),'Área sem formato ou dimensões suficientes para o grid.');

  const warnings=[...sections.warnings];
  if(hasArea&&range.shape==='cylinder'&&height>0)warnings.push(`O grid usa a área circular do cilindro. Confira a altura de ${height} m na cena.`);
  const conditions=convertConditions(form,sections.effects,hasArea,warnings);
  const kind=form.resolution?.mode;
  const saveAttribute=kind==='save'?lookup(ATTRIBUTES,form.resolution.save):undefined;
  check(['attack','save','utility'].includes(kind),'Tipo de resolução inválido.');
  check(kind!=='save'||saveAttribute&&['half','none'].includes(form.resolution.onSave),'Salvaguarda de dano inválida.');
  check(kind!=='attack'||['melee','ranged'].includes(form.resolution.attackType),'Tipo de ataque inválido.');
  check(Array.isArray(form.damage)&&form.damage.length<=12,'Componentes de dano inválidos.');
  const damage=form.damage.map(die=>{
    check(Number.isInteger(die?.number)&&die.number>=1&&die.number<=100&&[4,6,8,10,12,20].includes(die.denomination),'Dados de dano inválidos.');
    const type=lookup(DAMAGE_TYPES,boundedText(die.type,300,'Tipo de dano'));
    check(type,'Tipo de dano inválido.');
    return {formula:`${die.number}d${die.denomination}`,type};
  });
  const [main,...extraDamage]=damage;
  check(!main||kind!=='utility','Uma técnica utilitária com dano precisa de ataque ou salvaguarda.');
  check(!hasArea||kind!=='attack','Uma técnica de área precisa de salvaguarda ou resolução utilitária.');
  const activity={
    attribute, activation:ACTIONS[form.action], proficient:true,
    powerCost:form.ppCost, costMode:'final', costFamily:form.origin==='fruit'?'fruit':'combat',
    damageFormula:main?.formula??'', duration, concentration:form.duration.concentration===true,
    range:rangeLabel, targetLabel:hasArea?'Área':range.shape==='personal'?'Pessoal':'1 alvo',
    area:{shape,distance:hasArea?range.distance:0,width:hasArea?width:0}
  };
  // Area placement in Foundry rolls the primary save, even for a condition-only activity.
  const conditionSave=kind==='utility'&&hasArea?conditions.automated[0]?.saveAttribute:null;
  const resolution={
    kind:conditionSave?'save':kind, damageType:main?.type??'bludgeoning', addAttributeToAttack:kind==='attack',
    ...(kind==='save'?{saveAttribute,onSave:form.resolution.onSave}:conditionSave?{saveAttribute:conditionSave,onSave:'none'}:{}),
    targetConditions:conditions.automated
  };
  const describedConditions=new Set(legacyConditions(sections.effects).map(condition=>lookup(CONDITIONS,condition.name)));
  const conditionText=conditions.automated.filter(condition=>!describedConditions.has(condition.status)).map(condition=>
    `${CONDITIONS[condition.status]} · Salvaguarda de ${ATTRIBUTES[condition.saveAttribute]}${condition.seconds?' · até 1 minuto, salvaguarda ao final de cada turno':''}`
  );
  const details={
    ...sections,
    effects:[...sections.effects,...(form.conditions!==undefined?conditionText:[]),...conditions.manual]
  };
  const content=Object.entries(DESCRIPTION_FIELDS).map(([key,label])=>{
    if(!details[key].length)return '';
    return `<h4>${label}</h4><ul>${details[key].map(entry=>`<li>${escapeHTML(entry)}</li>`).join('')}</ul>`;
  }).join('');
  const descriptionHTML=`<p>${escapeHTML(description).replace(/\r?\n/g,'<br>')}</p>${source?`<p>Origem: ${escapeHTML(source)}</p>`:''}${content}`;
  return {name,activity,resolution,extraDamage,descriptionHTML,warnings};
}

export function convertAtelierTechnique(payload,{attribute='strength'}={}){
  check(payload?.format==='grand-line-foundry-technique'&&payload.version===1&&payload.source?.app==='grand-line-atelier','Selecione um JSON v1 exportado pelo Grand Line Ateliê.');
  check(['oprpg-system','oprpg-native'].includes(payload.target?.systemId)&&payload.target.foundryGeneration===14,'O arquivo precisa ter como destino o OP-RPG no Foundry VTT 14.');
  check(Array.isArray(payload.forms)&&payload.forms.length>=1&&payload.forms.length<=2,'O arquivo deve conter uma técnica principal e, opcionalmente, uma forma alternativa.');
  check(Object.hasOwn(ATTRIBUTES,attribute),'Atributo principal da ficha inválido.');
  const [primary,alternative]=payload.forms.map(form=>convertForm(form,attribute));
  const [mainForm,altForm]=payload.forms;
  check(!altForm||altForm.kind===mainForm.kind&&altForm.origin===mainForm.origin,'A forma alternativa precisa ter o mesmo tipo e origem da técnica principal.');
  const type=mainForm.kind==='combat'?'technique':'auxiliary';
  const warnings=[...primary.warnings,...(alternative?.warnings??[])];
  if(altForm&&type==='technique'&&altForm.grade!==mainForm.grade)warnings.push(`A forma alternativa informa grau ${altForm.grade}, mas modificadores que consultam o grau do item usam o grau ${mainForm.grade} da técnica principal.`);
  if(mainForm.kind==='awakenedAux')warnings.push('Confira o requisito de Estágio Desperto para a técnica auxiliar.');
  const item={
    name:primary.name,type,
    system:{
      source:'Grand Line Ateliê',origin:'homebrew',rulesReviewed:false,
      description:primary.descriptionHTML+(alternative?`<h3>${escapeHTML(alternative.name)}${type==='technique'?` · ${altForm.grade}º grau`:''}</h3>${alternative.descriptionHTML}`:''),
      ...(type==='technique'?{grade:mainForm.grade}:{}),
      ...(mainForm.kind==='awakenedAux'?{prerequisite:'Estágio Desperto'}:{}),
      activity:primary.activity,resolution:primary.resolution,
      variants:alternative?[{id:'alternative',name:alternative.name,activity:alternative.activity,resolution:alternative.resolution}]:[]
    },
    flags:{'oprpg-native':{damageComponents:{
      primary:primary.extraDamage,
      ...(alternative?{alternative:alternative.extraDamage}:{})
    }}}
  };
  return {item,warnings:[...new Set(warnings)]};
}
