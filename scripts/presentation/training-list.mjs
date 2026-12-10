import {navigationDialog} from '../dialog-ui.mjs';
import {contentLibrary} from '../content-library.mjs';
import {GENIALIDADE_TABLE,trainingQuote,validateChoices,repeatableTraining} from '../advancement.mjs';
import {learnTraining,resolveContent,removeTraining,trainingRemovalQuote} from '../progression-services.mjs';
import {additionalTrainingPoints,availableTrainingPoints,trainingSourceRows,awardAdditionalTrainingPoints,removeAdditionalTrainingSource,additionalTrainingDialog} from '../training-sources.mjs';
import {trainingDialog} from '../progression-ui.mjs';
import {enrichedItemDescription} from '../item-description.mjs';
import {ATTRIBUTES} from '../rules.mjs';
import {normalizedText} from './item-lists.mjs';

const SPECIES_GROUPS=[['anoes','Anões'],['celestiais','Celestiais'],['gigantes','Gigantes'],['humanos','Humanos'],['lunarianos','Lunarianos'],['minks','Minks'],['povo-do-mar','Povo do Mar']];
const SPECIES_LABELS={
 anoes:'Anões',celestiais:'Celestiais',gigantes:'Gigantes',
 humanos:'Humanos','humanos-humanozarroes':'Humanos (Humanozarrões)','humanos-bracos-longos':'Humanos (Braços Longos)',
 'humanos-pernas-longas':'Humanos (Pernas Longas)','humanos-kujas':'Humanos (Kujas)','humanos-pescoco-de-cobra':'Humanos (Pescoço de Cobra)',
 'humanos-tres-olhos':'Humanos (Três Olhos)',lunarianos:'Lunarianos',minks:'Minks','povo-do-mar':'Povo do Mar',
 'povo-do-mar-homem-peixe':'Povo do Mar (Homem-Peixe)','povo-do-mar-sireno':'Povo do Mar (Sireno)'
};
const speciesFamilyId=id=>SPECIES_GROUPS.find(([root])=>id===root||String(id).startsWith(root+'-'))?.[0]??String(id||'other');
function resolveSpeciesGroupKey(species){
 if(!species?.length)return 'other';
 const families=[...new Set(species.map(speciesFamilyId))];
 return families.length===1?families[0]:'multi';
}
const categories=[['special','Aprendizado especial'],['general','Treinamentos gerais'],['weapon','Treinamentos com armas'],...SPECIES_GROUPS.map(([key,label])=>[`species:${key}`,`Treinamentos de espécie — ${label}`]),['species:multi','Treinamentos de espécie — Múltiplas'],['species:other','Treinamentos de espécie — Outros'],['custom','Outros treinamentos']];
const stateOf=sheet=>sheet._trainingState??={search:'',category:'all',complexity:'all',status:'all',subtab:'catalog',options:new Map()};
function selections(source,system,options){
 return Object.fromEntries((source.system.advancements??[]).map(step=>[step.id,options.choices?.[step.id]??[step.options.find(id=>step.kind!=='attribute'||(system.attributes[id]?.base??0)+step.amount<=step.cap)??step.options[0]]]));
}
function effectiveTrainingOptions(source,stored={}){
 const tutorRequired=Boolean(source.system?.training?.tutorRequired);
 if(!tutorRequired||stored.assistanceSet)return stored;
 return {...stored,tutor:true,partner:false,creation:false};
}
export async function trainingListContext(sheet){
 const actor=sheet.actor,state=stateOf(sheet),owned=[...actor.items].filter(item=>item.type==='training');
 const unique=new Map();for(const source of contentLibrary('training'))if(!unique.has(source.system.identifier||source.uuid))unique.set(source.system.identifier||source.uuid,source);
 const rows=await Promise.all([...unique.values()].map(async source=>{
  const t={...source.system.training,repeatable:repeatableTraining(source)},stored=state.options.get(source.uuid)??{},options=effectiveTrainingOptions(source,stored),choice=selections(source,actor.system,options);
  const copies=owned.filter(item=>item.system.identifier===source.system.identifier),progress=copies.find(item=>item.system.training.state==='inProgress'),learned=copies.filter(item=>item.system.training.state==='learned');
  const advanced=(source.system.advancements??[]).some(step=>step.kind!=='attribute'||step.count!==1);
  const isGenialidade=source.system.identifier==='genialidade-inusitada';
  const genialidadeKind=options.genialidadeKind==='point'?'point':'technique';
  const maxGenialidadeGrade=genialidadeKind==='point'?5:7;
  const genialidadeGrade=Math.max(1,Math.min(maxGenialidadeGrade,Number(options.genialidadeGrade)||1));
  const genialidadeKindChoices=isGenialidade?[{id:'technique',label:'Técnica de Combate / Akuma',selected:genialidadeKind==='technique'},{id:'point',label:'Point (Zoan)',selected:genialidadeKind==='point'}]:[];
  const genialidadeGradeChoices=isGenialidade?Array.from({length:maxGenialidadeGrade},(_,i)=>i+1).map(g=>({id:String(g),label:`${g}º ${genialidadeKind==='point'?'Point':'Grau'} · ${GENIALIDADE_TABLE[g].cost} PT · ${GENIALIDADE_TABLE[g].days}d`,selected:g===genialidadeGrade})):[];
  let quote,reason='',status=progress?'progress':learned.length&&!t.repeatable?'learned':'available';
  if(status==='available')try{quote=trainingQuote(actor.system,source,owned,{...options,...(isGenialidade?{genialidadeKind,genialidadeGrade}:{})});if(!advanced)validateChoices(source.system.advancements??[],choice,actor.system);}catch(error){reason=error.message;status='blocked';}
  const page=Number(source.system.source?.match(/p\.(\d+)/)?.[1]);
  const category=['autoaperfeicoamento','genialidade-inusitada'].includes(source.system.identifier)?'special':(t.species?.length||page>=187&&page<=188)?`species:${resolveSpeciesGroupKey(t.species)}`:page>=183&&page<=186?'weapon':page>=177&&page<=182?'general':'custom';
  const requirements=(t.requirements??[]).map(group=>`${Object.keys(ATTRIBUTES).every(id=>group.attributes.includes(id))?'Qualquer atributo':group.attributes.map(id=>ATTRIBUTES[id]).join(' ou ')} ${group.minimum}`);
  if(t.species?.length)requirements.push('Espécie: '+t.species.map(id=>SPECIES_LABELS[id]??id).join(', '));if(t.manualRequirement)requirements.push(t.manualRequirement);
  const effectiveAssistance=options.creation?'creation':options.partner?'partner':options.tutor?'tutor':'none';
  return {reference:source.uuid,name:source.name,category,complexity:[1,3,5].includes(t.cost)?String(t.cost):'custom',source:source.system.source,descriptionHTML:await enrichedItemDescription(source,{secrets:actor.isOwner}),requirements:requirements.join(' · '),cost:quote?.cost??(isGenialidade?GENIALIDADE_TABLE[genialidadeGrade].cost:t.cost),days:quote?.days??(isGenialidade?GENIALIDADE_TABLE[genialidadeGrade].days:t.days),tutorRequired:t.tutorRequired,repeatable:t.repeatable,isGenialidade,genialidadeKindChoices,genialidadeGradeChoices,assistance:effectiveAssistance,assistanceChoices:[{id:'none',label:'Sem assistência'},{id:'tutor',label:t.tutorRequired?'Tutor (obrigatório)':'Tutor · reduzir prazo'},...(!t.tutorRequired?[{id:'partner',label:'Parceiro de Treino'}]:[]),...(actor.system.progression.level===1?[{id:'creation',label:'Dispensa cultural da criação'}]:[])].map(option=>({...option,selected:option.id===effectiveAssistance})),choices:advanced?[]:(source.system.advancements??[]).map(step=>({id:step.id,label:step.label,options:step.options.map(id=>({id,label:ATTRIBUTES[id]??id,value:actor.system.attributes[id]?.base,selected:choice[step.id]?.includes(id)}))})),advanced,reason,status,available:status==='available',learned:status==='learned',inProgress:Boolean(progress),itemId:progress?.id,completedDays:progress?.system.training.completedDays,requiredDays:progress?.system.training.requiredDays,progressPercent:progress?100*progress.system.training.completedDays/(progress.system.training.requiredDays||1):0,recordedToday:progress?.system.training.lastTrainingDay===Math.floor(game.time.worldTime/86400),learnedCount:learned.length};
 }));
 const knownIds=new Set(categories.map(([id])=>id));
 const extraSpecies=[...new Set(rows.map(r=>r.category).filter(c=>c.startsWith('species:')&&!knownIds.has(c)))].map(c=>[c,`Treinamentos de espécie — ${SPECIES_LABELS[c.slice(8)]??c.slice(8)}`]);
 const orderedCategories=[...categories.slice(0,-1),...extraSpecies,categories.at(-1)];
 return {subtab:state.subtab==='extra'?'extra':'catalog',isExtraTab:state.subtab==='extra',points:availableTrainingPoints(actor.system.training),commonPoints:actor.system.training.points,additionalRemaining:additionalTrainingPoints(actor.system.training),additionalGranted:actor.system.training.additionalGranted??0,additionalSpent:actor.system.training.additionalSpent??0,additionalRows:trainingSourceRows(actor),canAwardExtra:Boolean(game.user?.isGM&&actor.isOwner),spent:owned.reduce((sum,item)=>sum+(item.system.training.paidCost??0),0),total:rows.length,learned:owned.filter(item=>item.system.training.state==='learned').length,inProgress:owned.filter(item=>item.system.training.state==='inProgress').length,groups:orderedCategories.map(([id,label])=>{const entries=rows.filter(row=>row.category===id).sort((a,b)=>((Number(a.complexity)||99)-(Number(b.complexity)||99))||a.name.localeCompare(b.name,'pt-BR'));return {id,label,rows:entries.map((row,index)=>({...row,complexityHeading:id!=='special'&&(index===0||entries[index-1].complexity!==row.complexity)?({'1':'Simples','3':'Intermediários','5':'Complexos',custom:'Personalizados'}[row.complexity]):''}))};}).filter(group=>group.rows.length)};
}
export async function startCatalogTraining(sheet,target){
 const reference=target.dataset.trainingReference;if(sheet._trainingBusy)return;sheet._trainingBusy=true;
 try{
  const source=await resolveContent(reference),options=effectiveTrainingOptions(source,stateOf(sheet).options.get(reference)??{});
  if((source.system.advancements??[]).some(step=>step.kind!=='attribute'||step.count!==1))return await trainingDialog(sheet.actor,reference);
  const timing=await navigationDialog('Iniciar treinamento',[{id:'normal',name:'Cumprir os dias de treino'},{id:'immediate',name:'Pular os dias e concluir agora'}],'<p>Time skip ou personagem já treinado: concluir agora mantém o custo em PT e os requisitos.</p>');if(!timing)return;
  const result=await learnTraining(sheet.actor,source,selections(source,sheet.actor.system,options),{...options,immediate:timing==='immediate'});
  ui.notifications.info(result.item.system.training.state==='inProgress'?`${source.name}: iniciado · ${result.quote.days} dias de treino.`:`${source.name}: aprendido.`);
  return await sheet.render({force:true});
 }finally{sheet._trainingBusy=false;}
}
export function setTrainingSubtab(sheet,subtab){
 if(!['catalog','extra'].includes(subtab))return;
 stateOf(sheet).subtab=subtab;
 return sheet.render({force:true});
}
export async function addAdditionalTrainingFromSheet(sheet,target){
 const root=target?.closest?.('[data-training-catalog]')??sheet.element.querySelector('[data-training-catalog]');
 const originEl=root?.querySelector('[data-training-extra-origin]');
 const amountEl=root?.querySelector('[data-training-extra-amount]');
 const noteEl=root?.querySelector('[data-training-extra-note]');
 const amount=Number(amountEl?.value);
 if(!Number.isSafeInteger(amount)||amount<1)throw new Error('Informe uma quantidade inteira positiva de PT adicionais.');
 await awardAdditionalTrainingPoints(sheet.actor,amount,{origin:originEl?.value??'',note:noteEl?.value??''});
 return sheet.render({force:true});
}
export async function removeAdditionalTrainingFromSheet(sheet,target){
 const id=target?.dataset?.sourceId;
 if(!id)throw new Error('Registro de PT adicional não selecionado.');
 await removeAdditionalTrainingSource(sheet.actor,id);
 return sheet.render({force:true});
}
export async function openAdditionalTrainingDialog(sheet){
 await additionalTrainingDialog(sheet.actor);
 return sheet.render({force:true});
}
export function bindTrainingList(sheet){
 sheet._trainingController?.abort();sheet._trainingController=new AbortController();
 const root=sheet.element.querySelector('[data-training-catalog]');if(!root)return;
 const signal=sheet._trainingController.signal;
 for(const control of root.querySelectorAll('[data-training-extra-origin],[data-training-extra-amount],[data-training-extra-note]')){
  control.disabled=!(game.user?.isGM&&sheet.actor.isOwner);
  control.addEventListener('change',event=>event.stopPropagation(),{signal});
 }
 const countEl=root.querySelector('[data-training-count]');
 if(!countEl)return;
 const state=stateOf(sheet),rows=[...root.querySelectorAll('[data-training-row]')];
 const refresh=()=>{
  let count=0;
  for(const row of rows){const catMatch=state.category==='all'||(state.category==='species'?Boolean(row.dataset.category?.startsWith('species:')):row.dataset.category===state.category);row.hidden=!normalizedText(row.dataset.name).includes(normalizedText(state.search))||!catMatch||state.complexity!=='all'&&row.dataset.complexity!==state.complexity||state.status!=='all'&&row.dataset.status!==state.status;if(!row.hidden)count++;}
  for(const group of root.querySelectorAll('[data-training-group]'))group.hidden=![...group.querySelectorAll('[data-training-row]')].some(row=>!row.hidden);
  countEl.textContent=`${count} de ${rows.length} treinamentos`;root.querySelector('[data-training-empty]').hidden=count>0;
 };
 for(const control of root.querySelectorAll('[data-training-filter]')){const key=control.dataset.trainingFilter;control.disabled=false;control.value=state[key];control.addEventListener(control.tagName==='INPUT'?'input':'change',event=>{event.stopPropagation();state[key]=control.value;refresh();},{signal});}
 for(const control of root.querySelectorAll('[data-training-assistance],[data-training-choice],[data-training-genialidade-kind],[data-training-genialidade-grade]'))control.disabled=!sheet.actor.isOwner;
 for(const button of root.querySelectorAll('[data-training-clear]'))button.addEventListener('click',()=>{Object.assign(state,{search:'',category:'all',complexity:'all',status:'all'});for(const control of root.querySelectorAll('[data-training-filter]'))control.value=state[control.dataset.trainingFilter];refresh();},{signal});
 root.addEventListener('change',event=>{
  const control=event.target,reference=control.dataset?.trainingReference;if(!reference)return;
  event.stopPropagation();
  const options={...(state.options.get(reference)??{})};
  if(control.dataset.trainingAssistance!==undefined){options.assistanceSet=true;options.creation=control.value==='creation';options.tutor=control.value==='tutor';options.partner=control.value==='partner';}
  if(control.dataset.trainingChoice){options.choices={...(options.choices??{})};options.choices[control.dataset.trainingChoice]=[control.value];}
  if(control.dataset.trainingGenialidadeKind!==undefined){options.genialidadeKind=control.value==='point'?'point':'technique';const max=options.genialidadeKind==='point'?5:7;options.genialidadeGrade=Math.min(max,Math.max(1,Number(options.genialidadeGrade)||1));}
  if(control.dataset.trainingGenialidadeGrade!==undefined){options.genialidadeGrade=Number(control.value)||1;}
  state.options.set(reference,options);void sheet.render({force:true});
 },{signal});refresh();
}

export async function removeCatalogTraining(sheet,target){
 if(sheet._trainingBusy)return;sheet._trainingBusy=true;
 try{const source=await resolveContent(target.dataset.trainingReference),copies=sheet.actor.items.filter(i=>i.type==='training'&&i.system.identifier===source.system.identifier&&['learned','inProgress'].includes(i.system.training.state));if(!copies.length)throw new Error('Nenhuma ocorrência aprendida para remover.');let item=copies[0];
 if(copies.length>1){const entries=copies.map((i,index)=>{const benefits=i.getFlag('oprpg-native','trainingBenefits')??[],detail=benefits.map(b=>ATTRIBUTES[b.key]??b.key).join(', ');return {id:i.id,name:`${index+1}ª ocorrência · ${i.name}${detail?' · '+detail:''} · ${i.system.training.paidCost} PT${i._stats?.createdTime?' · '+new Date(i._stats.createdTime).toLocaleString('pt-BR'):''}`};});const id=await navigationDialog('Qual ocorrência remover?',entries,'<p>Somente a ocorrência escolhida e seus benefícios serão removidos. Os PT pagos serão devolvidos.</p>');if(!id)return;item=copies.find(i=>i.id===id);}
 trainingRemovalQuote(item);const result=await removeTraining(item);ui.notifications.info(`${item.name}: removido · ${result.refunded} PT devolvidos.`);return await sheet.render({force:true});
 }finally{sheet._trainingBusy=false;}
}
