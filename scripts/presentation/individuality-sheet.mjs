import {INDIVIDUALITY_CATALOG} from '../individuality-catalog.mjs';
import {individualityMetadata,individualityState,individualitySelectionQuote,isIndividualityFree,individualityGrantBadge} from '../individuality-rules.mjs';
import {selectIndividualities,grantFreeIndividuality,toggleIndividualityFreeFlag,removeIndividualityItem} from '../individuality-services.mjs';
import {enrichedItemDescription} from '../item-description.mjs';
import {contentArtwork} from '../content-art.mjs';
import {nativePrompt} from '../dialog-ui.mjs';
import {SKILLS} from '../engine.mjs';
import {featureUseStatus} from '../feature-uses.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const tiers={soft:'Suave · 1 espaço',medium:'Mediana · 3 espaços',strong:'Forte · 4 espaços'};

export async function individualitySheetContext(actor){
 const state=individualityState(actor);
 const allItems=[...actor.items].filter(item=>item.type==='personalization'&&individualityMetadata(item));
 const ownedItems=allItems.filter(item=>!item.getFlag?.('oprpg-native','masteryGift'));
 const ids=ownedItems.map(item=>item.system.identifier);
 let quote;
 try{
  quote=individualitySelectionQuote(actor,ids,{mode:state.mode??'paired',cloneExemption:state.cloneExemption??'none'});
 }catch{
  quote={capacity:5,used:0,flawSpaces:0,freeCount:0,singularities:{soft:0,medium:0,strong:0},flaws:{soft:0,medium:0,strong:0},valid:true};
 }
 const cards=await Promise.all(allItems.map(async item=>{
  const meta=individualityMetadata(item);
  const badge=individualityGrantBadge(item);
  const free=isIndividualityFree(item);
  const gmGranted=Boolean(item.getFlag?.('oprpg-native','gmGranted'));
  const masteryGift=Boolean(item.getFlag?.('oprpg-native','masteryGift'));
  const note=String(item.getFlag?.('oprpg-native','individualityGrantNote')??'').trim();
  const useStatus=featureUseStatus(item,actor);
  const useRow=actor.system.resources?.find?.(row=>row.id==='item:'+item.id);
  const usesSummary=useStatus?.label??(useRow?`${useRow.value}/${useRow.max} usos`:(item.system?.uses?.max>0?`${item.system.uses.value}/${item.system.uses.max} usos`:''));
  return {
   id:item.id,
   identifier:item.system.identifier,
   name:item.name,
   img:contentArtwork(item)||item.img,
   kind:meta.kind,
   tier:meta.tier,
   tierLabel:tiers[meta.tier]??meta.tier,
   source:item.system.source,
   descriptionHTML:await enrichedItemDescription(item,{secrets:actor.isOwner}),
   isFree:free,
   isGmGranted:gmGranted,
   grantBadge:badge,
   grantNote:note,
   isMasteryGift:masteryGift,
   hasAction:Boolean(meta.action),
   usesLimited:Boolean(useStatus?.limited),
   usesValue:useStatus?.value??null,
   usesMax:useStatus?.max??null,
   usesDepleted:Boolean(useStatus?.depleted),
   usesSummary,
   canRemove:Boolean(actor.isOwner&&!masteryGift&&(!gmGranted||game.user?.isGM))
  };
 }));
 return {
  singularities:cards.filter(card=>card.kind==='singularity'),
  flaws:cards.filter(card=>card.kind==='flaw'),
  totalCount:cards.length,
  normalSingularityCount:cards.filter(card=>card.kind==='singularity'&&!card.isFree&&!card.isMasteryGift).length,
  normalFlawCount:cards.filter(card=>card.kind==='flaw'&&!card.isFree&&!card.isMasteryGift).length,
  freeCount:cards.filter(card=>card.isFree).length,
  used:quote.used,
  capacity:quote.capacity,
  flawSpaces:quote.flawSpaces,
  valid:quote.valid,
  modeLabel:state.mode==='spaces'?'Defeitos variáveis (espaços)':'Mesma categoria',
  notes:state.notes??'',
  canUse:Boolean(actor.isOwner),
  isGM:Boolean(game.user?.isGM&&actor.isOwner)
 };
}

export async function grantFreeIndividualityDialog(actor){
 if(!game.user?.isGM||!actor?.isOwner)throw new Error('Somente o Narrador pode conceder Singularidades ou Defeitos gratuitos.');
 const ownedIds=new Set([...actor.items].filter(item=>item.type==='personalization'&&individualityMetadata(item)).map(item=>item.system.identifier));
 const options=INDIVIDUALITY_CATALOG.filter(item=>!ownedIds.has(item.system.identifier));
 if(!options.length)throw new Error('Todas as Singularidades e Defeitos do catálogo já estão nesta ficha.');
 const singularities=options.filter(item=>individualityMetadata(item).kind==='singularity');
 const flaws=options.filter(item=>individualityMetadata(item).kind==='flaw');
 const optionHTML=list=>list.map(item=>`<option value="${esc(item.system.identifier)}">${esc(item.name)} (${tiers[individualityMetadata(item).tier]})</option>`).join('');
 const skilled=['history','investigation','medicine','nature','survival'].filter(key=>actor.system.skills?.[key]?.proficient);
 const result=await nativePrompt({
  classes:['oprpg-native','op-dialog','op-flow'],
  window:{title:'Conceder Singularidade / Defeito Gratuito'},
  position:{width:520},
  content:`<fieldset class="op-choice"><legend>Concessão fora dos limites da criação</legend><label>Escolha do catálogo<select name="identifier">${singularities.length?`<optgroup label="Singularidades">${optionHTML(singularities)}</optgroup>`:''}${flaws.length?`<optgroup label="Defeitos">${optionHTML(flaws)}</optgroup>`:''}</select></label><label>Selo de identificação<select name="badge"><option value="gmGranted">Concedido pelo Mestre</option><option value="free">Gratuito</option></select></label><label>Observação (opcional)<input type="text" name="note" maxlength="500" placeholder="Ex.: recompensa de missão ou evento em mesa"></label><label data-study-wrap hidden>Estudioso · perícia já proficiente<select name="skill"><option value="">Selecione</option>${skilled.map(key=>`<option value="${key}">${esc(SKILLS[key].label)}</option>`).join('')}</select></label><p class="op-hint">Itens gratuitos ou concedidos pelo Mestre não consomem espaços de Singularidades nem alteram o equilíbrio normal com Defeitos.</p></fieldset>`,
  render:(_e,app)=>{
   const sel=app.element.querySelector('[name="identifier"]'),studyWrap=app.element.querySelector('[data-study-wrap]');
   const sync=()=>{if(studyWrap)studyWrap.hidden=sel.value!=='estudioso';};
   sel.addEventListener('change',sync);sync();
  },
  ok:{
   label:'Conceder à ficha',
   callback:(_e,_b,app)=>{
    const f=app.element.querySelector('form').elements;
    return {identifier:f.identifier.value,gmGranted:f.badge.value==='gmGranted',free:true,note:f.note.value,skill:f.skill?.value??''};
   }
  }
 });
 if(!result)return null;
 return grantFreeIndividuality(actor,result.identifier,{free:true,gmGranted:result.gmGranted,note:result.note,skill:result.skill});
}

export const INDIVIDUALITY_SHEET_ACTIONS={
 grantFreeIndividuality:async function(){
  try{await grantFreeIndividualityDialog(this.actor);return this.render({force:true});}
  catch(error){ui.notifications.error(error.message);}
 },
 toggleIndividualityFree:async function(_event,target){
  try{await toggleIndividualityFreeFlag(this.actor,target.dataset.itemId);return this.render({force:true});}
  catch(error){ui.notifications.error(error.message);}
 },
 removeIndividuality:async function(_event,target){
  try{
   const item=this.actor.items.get(target.dataset.itemId);
   if(!item)return;
   const yes=await foundry.applications.api.DialogV2.confirm({classes:['oprpg-native','op-dialog'],window:{title:'Remover item'},content:`<p>Remover <strong>${esc(item.name)}</strong> desta ficha?</p>`});
   if(!yes)return;
   await removeIndividualityItem(this.actor,item.id);
   return this.render({force:true});
  }catch(error){ui.notifications.error(error.message);}
 }
};
