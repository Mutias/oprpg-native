import {fruitImmunities} from './fruit-effects.mjs';
import {equippedCount} from './equipment-state.mjs';
import {individualityImmunities,ignoresIndividualityFlaws} from './individuality-rules.mjs';
import {fruitItemEnabled,fruitSuppressed} from './fruit-rules.mjs';
import {timerExpired} from './lifecycle.mjs';
import {providedEffectArtwork} from './content-art.mjs';
export class OPRPGActiveEffect extends foundry.documents.ActiveEffect {
  isExpiryEvent(event,context){
    // Rokushiki's lifecycle removes these effects; native expiry must not race that removal.
    if(this.flags?.['oprpg-native']?.rokushiki||this.flags?.['oprpg-native']?.individuality||this.flags?.['oprpg-native']?.haki||this.flags?.['oprpg-native']?.fruit)return false;
    return super.isExpiryEvent(event,context);
  }
  async _preCreate(data,options,user){
    if(await super._preCreate(data,options,user)===false)return false;
    const img=providedEffectArtwork(this);if(img)this.updateSource({img});
    if(this.parent?.documentName==='Actor'){
      const immune=[...individualityImmunities(this.parent),...fruitImmunities(this.parent)],statuses=[...this.statuses].filter(id=>!immune.includes(id));
      if(this.statuses.size&&!statuses.length&&immune.length&&!this.system.changes.length)return false;
      if(statuses.length!==this.statuses.size)this.updateSource({statuses});
    }
    if(this.parent?.getFlag?.('oprpg-native','cyborgProtoOwner')){const statuses=[...this.statuses].filter(id=>!['frightened','charmed','poisoned','paralyzed'].includes(id));if(this.statuses.size&&!statuses.length&&!this.flags?.['oprpg-native']&&!this.system.changes.length)return false;this.updateSource({statuses});}
  }
  async _preUpdate(data,options,user){
    if(await super._preUpdate(data,options,user)===false)return false;
    if(this.parent?.documentName==='Actor'&&data.statuses)data.statuses=data.statuses.filter(id=>![...individualityImmunities(this.parent),...fruitImmunities(this.parent)].includes(id));
    if(this.parent?.getFlag?.('oprpg-native','cyborgProtoOwner')&&data.statuses)data.statuses=data.statuses.filter(id=>!['frightened','charmed','poisoned','paralyzed'].includes(id));
  }
  get isSuppressed(){
    if(super.isSuppressed)return true;
    const own=this.flags?.['oprpg-native'],individuality=own?.individuality;
    if(own?.haki?.until!==undefined&&own.haki.until<=(globalThis.game?.time?.worldTime??0))return true;
    const actor=this.parent?.documentName==='Actor'?this.parent:this.parent?.actor;
    const fruit=own?.fruit;if(fruit&&(!fruit.sourceUUID&&fruitSuppressed(actor)||fruit.until!==undefined&&fruit.until<=(globalThis.game?.time?.worldTime??0)||fruit.boundary&&timerExpired(fruit.boundary,globalThis.game?.combat)))return true;
    if(this.parent?.documentName==='Item'&&!fruitItemEnabled(this.parent))return true;
    if(this.statuses.size&&!this.system.changes.length&&[...this.statuses].every(status=>individualityImmunities(actor).includes(status)))return true;
    if((own?.individualityKind==='flaw'||individuality?.category==='flaw')&&ignoresIndividualityFlaws(actor))return true;
    if(individuality?.until!==undefined&&individuality.until<=(globalThis.game?.time?.worldTime??0))return true;
    if(individuality?.endRound!==undefined&&globalThis.game?.combat?.round>individuality.endRound)return true;
    if(own?.concentrationSource&&globalThis.fromUuidSync){const source=fromUuidSync(own.concentrationSource);if(source?.getFlag('oprpg-native','lifecycle')?.pendingConcentrations?.some(entry=>entry.id===own.concentrationId))return true;}
    const item=this.parent;
    if(item?.type==='hakiTalent'&&item.actor&&!item.actor.system.haki?.learned?.includes(item.uuid))return true;
    return item?.documentName==='Item'&&this.getFlag('oprpg-native','requiresEquipped')===true&&!equippedCount(item);
  }
}
