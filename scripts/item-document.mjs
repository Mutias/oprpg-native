import {hasIndividuality} from './individuality-rules.mjs';
import {equipmentUpdate} from './equipment-state.mjs';
import {classEffectData} from './class-effects.mjs';
import {hakiEffectData} from './haki-rules.mjs';
import {validateRecovery} from './use-recovery.mjs';
import {defenseStyle} from './defense.mjs';
/** Race and style definitions are selected from the official library, not authored. */
export class OPRPGItem extends foundry.documents.Item {
 async _preDelete(options,user){
  if(this.actor&&this.type==='hakiTalent'&&this.system.identifier==='rei'&&this.actor.system.haki?.learned?.includes(this.uuid))throw new Error('O talento Rei é permanente e não pode ser removido.');
  return super._preDelete(options,user);
 }
 async _preCreate(data,options,user){
  if(await super._preCreate(data,options,user)===false)return false;
  if(this.actor&&['weapon','technique','auxiliary'].includes(this.type)){
   const primary=defenseStyle(this.actor).primary;
   if(primary){
    const defaults=this.getFlag('oprpg-native','useDefaults');
    this.updateSource({'system.activity.attribute':primary,'system.variants':(this.system.variants??[]).map(variant=>({...variant,activity:{...variant.activity,attribute:primary}})),...(defaults?{'flags.oprpg-native.useDefaults':foundry.data.operators.ForcedReplacement.create(Object.fromEntries(Object.entries(defaults).map(([key,{attributeOverride,...value}])=>[key,value])))}:{})});
   }
  }
  if(this.type==='hakiTalent'&&!this.getFlag('oprpg-native','hakiEffectsVersion'))this.updateSource({effects:[...(data.effects??[]),...hakiEffectData(this)],'flags.oprpg-native.hakiEffectsVersion':3});
  const effects=classEffectData(this);
  if(effects.length&&!this.getFlag('oprpg-native','classEffectsVersion'))this.updateSource({effects:[...(data.effects??[]),...effects], 'flags.oprpg-native.classEffectsVersion':1});
 }
 async _preUpdate(changes,options,user){
  const allowed=await super._preUpdate(changes,options,user);if(allowed===false)return false;
  if(this.actor&&this.type==='hakiTalent'&&this.system.identifier==='rei'&&this.actor.system.haki?.learned?.includes(this.uuid)&&((changes.system?.identifier??changes['system.identifier']??'rei')!=='rei'||changes.type&&changes.type!=='hakiTalent'))throw new Error('O talento Rei é permanente e não pode ser substituído.');
  if(this.type==='profession'&&hasIndividuality(this.actor,'ignorante')&&(changes.system?.profession?.rank||changes['system.profession.rank']))throw new Error('Ignorante não permite aumentar o grau da profissão.');
  equipmentUpdate(this,changes);
  if(this.system.uses&&(changes.system?.uses||Object.keys(changes).some(key=>key.startsWith('system.uses.')))){
   const next=foundry.utils.mergeObject(this.toObject(),foundry.utils.expandObject(changes),{inplace:false});
   validateRecovery(next.system.uses,this.actor?.getRollData?.());
  }
 }
 async _onUpdate(changed,options,userId){
  await super._onUpdate?.(changed,options,userId);
  if(userId!==globalThis.game?.user?.id||!this.actor?.isOwner||!this.system?.uses)return;
  const usesChanged=Boolean(changed?.system?.uses||Object.keys(changed??{}).some(k=>k==='system.uses'||k.startsWith('system.uses.')));
  if(!usesChanged)return;
  const max=Math.max(0,Math.trunc(Number(this.system.uses.max??0)));
  const val=Math.min(max,Math.max(0,Math.trunc(Number(this.system.uses.value??max))));
  const rec=this.system.uses.recovery??'none';
  const resId='item:'+this.id;
  const resources=structuredClone(this.actor.system?.resources??[]);
  const idx=resources.findIndex(r=>r.id===resId);
  if(max>0&&idx>=0){
   if(resources[idx].value!==val||resources[idx].max!==max||resources[idx].recovery!==rec){
    resources[idx]={...resources[idx],name:this.name,value:val,max,recovery:rec};
    await this.actor.update({'system.resources':resources});
   }
  }else if(max===0&&idx>=0){
   await this.actor.update({'system.resources':resources.filter(r=>r.id!==resId)});
  }
 }
 static async createDialog(data={},createOptions={},dialogOptions={},renderOptions={}){
  if(['species','style'].includes(data.type)){ui.notifications.warn('Escolha raças e estilos no catálogo oficial.');return null;}
  const types=(dialogOptions.types??Object.keys(CONFIG.Item.dataModels)).filter(type=>!['species','style'].includes(type));
  return super.createDialog(data,createOptions,{...dialogOptions,types},renderOptions);
 }
}
