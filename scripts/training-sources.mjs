export const trainingSources=actor=>structuredClone(actor?.getFlag?.('oprpg-native','trainingSources')??{});

export const additionalTrainingPoints=training=>Math.max(0,(training?.additionalGranted??0)-(training?.additionalSpent??0));

export const availableTrainingPoints=training=>Math.max(0,Number(training?.points??0))+additionalTrainingPoints(training);

export function trainingSourceChanges(actor,id,name,total,{previous=0,note='',changes={}}={}){
  if(!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(previous)||previous<0)throw new Error('Total de PT da origem inválido.');
  const sources=changes['flags.oprpg-native.trainingSources']??trainingSources(actor);
  const old=sources[id];
  const baseline=Math.max(previous,old?.granted??0);
  const granted=Math.max(total,baseline);
  const increment=granted-baseline;
  const row={name:String(name||'Concessão manual').trim().slice(0,120)||'Concessão manual',granted,legacy:old?.legacy??previous,note:old?.note??String(note??'').trim().slice(0,1000)};
  if(JSON.stringify(row)!==JSON.stringify(old)){
    sources[id]=row;
    changes['flags.oprpg-native.trainingSources']=sources;
  }
  if(increment){
    const value=(changes['system.training.additionalGranted']??actor.system.training?.additionalGranted??0)+increment;
    if(!Number.isSafeInteger(value))throw new Error('Total de PT adicionais acima do limite numérico.');
    changes['system.training.additionalGranted']=value;
  }
  return changes;
}

export function trainingSourceRows(actor){
  const training=actor.system.training??{};
  const sources=trainingSources(actor);
  const availableExtra=additionalTrainingPoints(training);
  const isGM=Boolean(globalThis.game?.user?.isGM);
  const rows=Object.entries(sources)
    .filter(([,row])=>Number(row?.granted)>0)
    .map(([id,row])=>{
      const manual=id.startsWith('manual-');
      const removable=Boolean(isGM&&actor.isOwner&&manual&&row.granted<=availableExtra);
      return {
        id,
        ...row,
        restriction:'Livre',
        historical:Number(row.legacy??0)>0,
        manual,
        removable,
        blockedRemoveReason:manual&&!removable&&isGM?'Parte destes PT extras já foi investida em treinamentos.':''
      };
    });
  const recorded=Object.values(sources).reduce((sum,row)=>sum+(Number(row?.granted)||0)-(Number(row?.legacy)||0),0);
  const unrecorded=Math.max(0,(training.additionalGranted??0)-recorded);
  if(unrecorded){
    rows.push({
      id:'previous',
      name:'PT adicionais anteriores',
      granted:unrecorded,
      restriction:'Livre',
      note:'Origem não registrada anteriormente.',
      historical:false,
      manual:false,
      removable:false
    });
  }
  return rows;
}

export async function awardAdditionalTrainingPoints(actor,amount,{origin='Concessão manual',note=''}={}){
  if(!globalThis.game?.user?.isGM||!actor?.isOwner)throw new Error('O mestre concede PT adicionais a uma ficha sob seu controle.');
  if(!Number.isSafeInteger(amount)||amount<1)throw new Error('Informe uma quantidade inteira positiva de PT adicionais.');
  const {actorCommand}=await import('./services.mjs');
  return actorCommand(actor,async()=>{
    const total=(actor.system.training?.additionalGranted??0)+amount;
    if(!Number.isSafeInteger(total))throw new Error('Total de PT adicionais acima do limite numérico.');
    const uid=globalThis.foundry?.utils?.randomID?.()??(Date.now().toString(36)+Math.random().toString(36).slice(2,10));
    const sourceId='manual-'+uid;
    const changes=trainingSourceChanges(actor,sourceId,String(origin||'').trim().slice(0,120)||'Concessão manual',amount,{note});
    await actor.update(changes);
    return {id:sourceId,awarded:amount,total};
  });
}

export async function removeAdditionalTrainingSource(actor,sourceId){
  if(!globalThis.game?.user?.isGM||!actor?.isOwner)throw new Error('Somente o mestre pode remover concessões de PT adicionais.');
  const sources=trainingSources(actor);
  const row=sources[sourceId];
  if(!row)throw new Error('Registro de PT adicional não encontrado.');
  if(!sourceId.startsWith('manual-'))throw new Error('Esta origem automática não pode ser removida manualmente.');
  const available=additionalTrainingPoints(actor.system.training);
  if(row.granted>available)throw new Error('Cancele ou remova o treinamento financiado por estes PT extras antes de remover a concessão.');
  const {actorCommand}=await import('./services.mjs');
  return actorCommand(actor,async()=>{
    const nextGranted=Math.max(0,(actor.system.training?.additionalGranted??0)-row.granted);
    await actor.update({
      'system.training.additionalGranted':nextGranted,
      [`flags.oprpg-native.trainingSources.-=${sourceId}`]:null
    });
    return {removed:row.granted,total:nextGranted};
  });
}

export async function additionalTrainingDialog(actor){
  if(!actor?.isOwner)throw new Error('Abra uma ficha sob seu controle.');
  const {nativePrompt}=await import('./dialog-ui.mjs');
  const training=actor.system.training??{};
  const canAward=Boolean(globalThis.game?.user?.isGM);
  const rows=trainingSourceRows(actor);
  const esc=v=>foundry.utils.escapeHTML(String(v??''));
  const result=await nativePrompt({
    classes:['oprpg-native','op-dialog','op-pa-sources'],
    window:{title:'PT adicional · Treinamentos'},
    position:{width:620},
    content:`<section class="op-pa-origin-list" aria-label="PT adicionais por origem">${rows.map(row=>`<article><header><strong>${esc(row.name)}</strong><b>${row.granted} PT</b></header><p>${esc(row.restriction)}${row.note?` · ${esc(row.note)}`:''}</p></article>`).join('')||'<p>Nenhum PT adicional registrado.</p>'}</section><dl class="op-rule-facts"><div><dt>Adicionais disponíveis</dt><dd>${additionalTrainingPoints(training)} PT</dd></div><div><dt>Investidos da reserva adicional</dt><dd>${training.additionalSpent??0} PT</dd></div><div><dt>PT comuns disponíveis</dt><dd>${training.points??0} PT</dd></div><div><dt>Total disponível</dt><dd>${availableTrainingPoints(training)} PT</dd></div></dl><p class="op-hint">PT adicionais somam ao saldo disponível nos Treinamentos e são consumidos automaticamente após os PT comuns.</p>${canAward?'<fieldset><legend>Registrar ganho manual</legend><label>Origem<input name="origin" maxlength="120" placeholder="Ex.: recompensa do mestre"></label><label>PT ganhos<input name="amount" type="number" min="1" step="1" required></label><label>Observação<textarea name="note" rows="2" maxlength="1000" placeholder="Ex.: mentoria especial entre arcos"></textarea></label></fieldset>':''}`,
    ok:{
      label:canAward?'Adicionar PT':'Fechar',
      callback:(_e,_b,app)=>{
        if(!canAward)return null;
        const f=app.element.querySelector('form').elements;
        return {amount:Number(f.amount.value),origin:f.origin.value,note:f.note.value};
      }
    },
    validate:value=>{
      if(value&&canAward&&(!Number.isSafeInteger(value.amount)||value.amount<1))throw new Error('Informe uma quantidade inteira positiva.');
    }
  });
  if(result)await awardAdditionalTrainingPoints(actor,result.amount,result);
}
