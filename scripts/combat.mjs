import {hakiEnabled} from './haki-rules.mjs';
import {finishChaseTurn} from './exploration.mjs';
import {hasIndividuality,individualityEffect,individualityRestProfile} from './individuality-rules.mjs';
export class OPRPGCombatant extends foundry.documents.Combatant {
  _getInitiativeFormula(){
    const formula=hakiEnabled(this.actor,'premonicao')?'0':super._getInitiativeFormula(),advantage=Boolean(individualityEffect(this.actor,'hero')),disadvantage=individualityRestProfile(this.actor).initiativeDisadvantage;
    return advantage===disadvantage?formula:formula.replace(/\b1d20\b/i,advantage?'2d20kh':'2d20kl');
  }
}
export class OPRPGCombat extends foundry.documents.Combat {
  _sortCombatants(a,b){
    const prophecy=actor=>hakiEnabled(actor,'premonicao');if(prophecy(a.actor)!==prophecy(b.actor))return prophecy(a.actor)?-1:1;
    const scared=actor=>hasIndividuality(actor,'medroso');
    if(scared(a.actor)!==scared(b.actor))return scared(a.actor)?1:-1;
    const heroLast=c=>Boolean(individualityEffect(c.actor,'hero')&&Number.isFinite(c.initiative)&&[...c.parent.combatants].filter(other=>other.id!==c.id&&Number.isFinite(other.initiative)).every(other=>c.initiative<=other.initiative));
    if(heroLast(a)!==heroLast(b))return heroLast(a)?-1:1;
    return super._sortCombatants(a,b);
  }
  async nextTurn() {
    if(!game.user.isGM||!this.started||!this.combatant?.actor)return super.nextTurn();
    await finishChaseTurn(this.combatant.actor,this);
    const current=this.combatant;
    if(!this.turns.some(turn=>turn.id!==current.id&&(turn.actor?.system.legendaryActions?.max??0)>0))return super.nextTurn();
    await this.setFlag("oprpg-native","endTurnWindow",{round:this.round,turn:this.turn,actorUUID:current.actor.uuid});
    const advance=await foundry.applications.api.DialogV2.confirm({classes:['oprpg-native','op-dialog'],window:{title:"Fim do turno"},content:"<p>A janela de ações lendárias está aberta. Use as fichas dos NPCs que podem agir e confirme para avançar.</p>",modal:false,yes:{label:"Avançar turno"},no:{label:"Continuar no turno"}});
    await this.unsetFlag("oprpg-native","endTurnWindow");
    if(advance)return super.nextTurn();
    return this;
  }
}
