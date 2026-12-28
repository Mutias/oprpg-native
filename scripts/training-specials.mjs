import {ambitionSourceChanges} from './ambition-sources.mjs';
import {actorCommand} from './services.mjs';
import {TRAINING_SPECS} from './training-catalog-rules.mjs';
export async function syncKujaTraining(actor){
  if((actor.system.training?.kujaStartedLevel??-1)<0)return;
  const start=actor.system.training.kujaStartedLevel,level=actor.system.progression.level;
  const due=Math.min(10,start+2*(Math.floor(level/2)-Math.floor(start/2)));
  const previous=actor.system.training.kujaGranted??0,grant=Math.max(0,due-previous);
  const changes=ambitionSourceChanges(actor,'kuja','Iniciada em Haki',Math.max(due,previous),{previous});if(grant)changes['system.training.kujaGranted']=due;if(Object.keys(changes).length)await actor.update(changes);
}
export async function applySpecialTraining(actor,item){
  if(item.system.training?.state!=='learned')return;
  const key=item.system.identifier;
  if(['iniciada-em-haki','iniciada-em-haki-apenas-para-a-variante-da-especie-kuja'].includes(key)&&(actor.system.training.kujaStartedLevel??-1)<0){await actor.update({'system.training.kujaStartedLevel':actor.system.progression.level});await syncKujaTraining(actor);}
  if(key==='genialidade-inusitada'&&!item.getFlag?.('oprpg-native','genialidadeGranted')){
    const plan=item.getFlag?.('oprpg-native','genialidade')??{kind:'technique',grade:1,family:'combat'};
    const grantReceipt=item.getFlag?.('oprpg-native','grantReceipt');
    if(!actor.items.some(existing=>existing.getFlag?.('oprpg-native','fromGenialidade')===item.id)){
      const originMeta=plan.originFruitId?{originFruitId:plan.originFruitId,originFruitName:plan.originFruitName||''}:{};
      const originNote=plan.originFruitName?` Origem: <strong>${foundry.utils.escapeHTML(plan.originFruitName)}</strong>.`:'';
      const grantData=plan.kind==='point'
        ?{name:`Point Zoan · ${plan.grade}º Point (Genialidade)`,type:'feature',img:item.img,system:{origin:'homebrew',source:'Treinamento: Genialidade Inusitada',identifier:`genialidade-point-${item.id}`,description:`<p>Novo Point Zoan adquirido via <strong>Genialidade Inusitada</strong> (${plan.grade}º Point).${originNote} Personalize o nome e os traços na ficha deste item.</p>`},flags:{'oprpg-native':{grantReceipt,fromGenialidade:item.id,fruit:{kind:'point',grade:plan.grade,category:plan.category||'zoan',...originMeta}}}}
        :{name:`Técnica · ${plan.grade}º Grau (Genialidade)`,type:'technique',img:item.img,system:{origin:'homebrew',grade:plan.grade,source:'Treinamento: Genialidade Inusitada',identifier:`genialidade-tecnica-${item.id}`,description:`<p>Nova Técnica de ${plan.grade}º Grau adquirida via <strong>Genialidade Inusitada</strong>.${originNote} Configure a atividade e o dano na ficha deste item.</p>`,activity:{activation:'powerful',costFamily:plan.family==='fruit'?'fruit':'combat',powerCost:Math.min(20,plan.grade*2),...(plan.originFruitName?{requirements:plan.originFruitName}:{})}},flags:{'oprpg-native':{grantReceipt,fromGenialidade:item.id,...(plan.family==='fruit'?{fruit:{kind:'technique',grade:plan.grade,category:plan.category||actor.system.fruit?.category||'none',...originMeta}}:{})}}};
      const [created]=await actor.createEmbeddedDocuments('Item',[grantData]);
      if(created){
        await item.setFlag('oprpg-native','genialidadeGranted',created.id);
        const currentReceipts=structuredClone(actor.toObject().system.progression?.receipts??[]);
        const idx=currentReceipts.findIndex(r=>r.id===grantReceipt);
        if(idx>=0){
          currentReceipts[idx].items=[...new Set([...(currentReceipts[idx].items??[]),created.id])];
          await actor.update({'system.progression.receipts':currentReceipts});
        }
      }
    }
  }
  if(key==='resistencia-dos-gigantes'&&actor.system.training.forcedHitDie!==12){
    const raw=actor.toObject().system,receipts=structuredClone(raw.progression.receipts);
    for(const receipt of receipts.filter(value=>value.kind==='level'))receipt.hpRoll=(await new Roll('1d12').evaluate()).total;
    const legacy=receipts.find(value=>value.kind==='legacy');if(legacy){let sum=0;for(let i=0;i<legacy.level;i++)sum+=(await new Roll('1d12').evaluate()).total;legacy.baseHP=sum;}
    if(!item.getFlag('oprpg-native','trainingReversal'))await item.setFlag('oprpg-native','trainingReversal',{forcedHitDie:raw.training.forcedHitDie,spentHitDice:raw.training.spentHitDice,hp:raw.progression.receipts.filter(r=>['level','legacy'].includes(r.kind)).map(r=>({id:r.id,hpRoll:r.hpRoll,baseHP:r.baseHP})),styles:raw.progression.styles.map(style=>({key:style.key,hitDie:style.hitDie}))});
    const spent=Object.values(raw.training.spentHitDice).reduce((sum,value)=>sum+value,0);
    await actor.update({'system.training.forcedHitDie':12,'system.training.spentHitDice':{6:0,8:0,10:0,12:spent},'system.progression.styles':raw.progression.styles.map(style=>({...style,hitDie:12})),'system.progression.receipts':receipts});
  }
  const spec=TRAINING_SPECS[key];
  const grantReceipt=item.getFlag?.('oprpg-native','grantReceipt');
  if(spec?.grantAuxiliary){
    const {CATALOG}=await import('./catalog.mjs');
    const source=CATALOG.find(entry=>entry.type==='auxiliary'&&entry.system?.identifier===spec.grantAuxiliary&&(entry.system?.tags?.includes('style:rokushiki')||entry.name?.toLowerCase()===spec.grantAuxiliary));
    if(source&&!actor.items.some(existing=>existing.type==='auxiliary'&&existing.system?.identifier===source.system.identifier)){
      const copy=structuredClone(source);delete copy.id;delete copy._id;
      copy.flags={...(copy.flags??{}),'oprpg-native':{...(copy.flags?.['oprpg-native']??{}),grantReceipt,fromTraining:item.id}};
      const [created]=await actor.createEmbeddedDocuments('Item',[copy]);
      if(created&&grantReceipt){
        const currentReceipts=structuredClone(actor.toObject().system.progression?.receipts??[]);
        const idx=currentReceipts.findIndex(r=>r.id===grantReceipt);
        if(idx>=0){currentReceipts[idx].items=[...new Set([...(currentReceipts[idx].items??[]),created.id])];await actor.update({'system.progression.receipts':currentReceipts});}
      }
    }
  }
  if(spec?.grantTechnique){
    const gt=spec.grantTechnique;
    if(!actor.items.some(existing=>existing.type==='technique'&&existing.system?.identifier===gt.identifier)){
      const data={name:gt.name,type:'technique',img:item.img||'icons/svg/sword.svg',system:{identifier:gt.identifier,origin:'official',rulesReviewed:true,grade:gt.grade,source:item.system.source||'OP RPG — Treinamentos',description:`<p>${foundry.utils.escapeHTML(gt.description??'')}</p>`,activity:{activation:'powerful',attribute:'strength',proficient:true,costFamily:'combat',powerCost:gt.powerCost,damageFormula:gt.damageFormula,range:gt.range,duration:'Instantâneo'},resolution:{kind:gt.kind,addAttributeToAttack:true,damageType:gt.damageType,saveAttribute:gt.saveAttribute||'strength',onSave:'half'}},flags:{'oprpg-native':{grantReceipt,fromTraining:item.id}}};
      const [created]=await actor.createEmbeddedDocuments('Item',[data]);
      if(created&&grantReceipt){
        const currentReceipts=structuredClone(actor.toObject().system.progression?.receipts??[]);
        const idx=currentReceipts.findIndex(r=>r.id===grantReceipt);
        if(idx>=0){currentReceipts[idx].items=[...new Set([...(currentReceipts[idx].items??[]),created.id])];await actor.update({'system.progression.receipts':currentReceipts});}
      }
    }
  }
}
