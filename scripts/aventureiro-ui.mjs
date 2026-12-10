import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {
  AVENTUREIRO_RESOURCES,
  aventureiroLevel,
  aventureiroDiceMax,
  aventureiroDieFaces,
  isAventureiroWhip,
  isAventureiroFirearm
} from './aventureiro-rules.mjs';
import {performAventureiro} from './aventureiro-services.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const fieldOf=(fields,name)=>fields?.namedItem?.(name)??fields?.[name]??null;

export function aventureiroSheetContext(actor){
  const level=aventureiroLevel(actor?.system);
  if(!level)return null;
  const resources=actor.system?.resources??[];
  const diceMax=aventureiroDiceMax(level);
  const diceVal=resources.find(r=>r.id===AVENTUREIRO_RESOURCES.dice)?.value??diceMax;
  const faces=aventureiroDieFaces(level);
  const diceLabel=level>=5?`Dados de Aventura ${diceVal}/${diceMax} (d${faces})`:'Pronto para a Aventura';
  const extras=[];
  if(level>=3){
    const tc=resources.find(r=>r.id===AVENTUREIRO_RESOURCES.tameCourage)?.value??5;
    extras.push(`Domador ${tc}/5`);
  }
  if(level>=10){
    const ir=resources.find(r=>r.id===AVENTUREIRO_RESOURCES.immediateReaction)?.value??3;
    extras.push(`Reação Imediata ${ir}/3`);
  }
  return {
    level,
    diceLabel,
    extras:extras.join(' · ')
  };
}

export async function aventureiroDialog(actor){
  if(!actor?.isOwner)throw new Error('Sem permissão sobre esta ficha.');
  const level=aventureiroLevel(actor.system);
  if(!level)throw new Error('Adquira o estilo Aventureiro primeiro.');

  const entries=[];
  if(level>=2){
    entries.push({id:'combat-start',name:'Pronto para o Perigo · iniciar combate (½ PP)'});
    entries.push({id:'short-rest-exhaustion',name:'Descanso Curto · gastar 6 PP (−1 Exaustão)'});
  }
  if(level>=3)entries.push({id:'tame-courage',name:'Domador da Coragem · reduzir ataques inimigos (9 m)'});
  if(level>=5){
    entries.push({id:'spend-move',name:'Dado de Aventura · +3 m por dado no turno'});
    entries.push({id:'spend-defense',name:'Dado de Aventura · +1 CR por dado (1 rodada)'});
    entries.push({id:'spend-heal',name:'Dado de Aventura · curar PV'});
    entries.push({id:'spend-reroll',name:`Dado de Aventura (2 dados) · refazer teste com +${level}`});
    entries.push({id:'recover-die',name:'Recuperar 1 Dado de Aventura (1×/turno ao errar/desviar)'});
  }
  if(level>=6)entries.push({id:'aggressive-reaction',name:'Reação Agressiva · chicote (3d6 fixo)'});
  if(level>=10){
    entries.push({id:'second-wind',name:'Caminho da Aventura · gastar 6 dados ao cair a 0 PV'});
    entries.push({id:'immediate-reaction',name:'Reação Imediata · turno especial sem dano'});
  }
  if(level>=15)entries.push({id:'frenzy-attack',name:'Aventura Frenética · +1/+2 ataques (chicote/pistola)'});
  if(level>=19)entries.push({id:'lightning-interrupt',name:'Interrupção Relâmpago · gastar 6 dados (anular técnica)'});

  const action=await navigationDialog('Aventureiro',entries,'<p>Gerencie Dados de Aventura, Wha-Pah, reações e recuperação em combate.</p>');
  if(!action)return null;

  if(['combat-start','short-rest-exhaustion','tame-courage','recover-die','aggressive-reaction','second-wind','immediate-reaction','lightning-interrupt'].includes(action)){
    return performAventureiro(actor,action);
  }
  if(action==='spend-reroll'){
    return performAventureiro(actor,'spend-reroll',{dice:2});
  }

  const maxDice=action==='frenzy-attack'?2:aventureiroDiceMax(level);
  return nativePrompt({
    classes:['oprpg-native','op-dialog','op-flow'],
    window:{title:entries.find(e=>e.id===action)?.name??'Dados de Aventura'},
    content:`<label>Quantidade de Dados de Aventura<input name="dice" type="number" min="1" max="${maxDice}" value="1"></label>`,
    ok:{label:'Aplicar',callback:(_e,_b,app)=>performAventureiro(actor,action,{dice:Number(app.element.querySelector('[name=dice]').value)})}
  });
}

export function aventureiroActivityFields(item){
  const actor=item?.actor,level=aventureiroLevel(actor?.system);
  if(!level||!actor||item?.type!=='weapon')return '';
  const parts=[];
  if(level>=3&&isAventureiroFirearm(item)){
    const left=actor.system?.resources?.find(r=>r.id===AVENTUREIRO_RESOURCES.impatientShot)?.value??1;
    parts.push(`<label class="op-checkbox"><input name="aventureiroImpatientShot" type="checkbox"${left<1?' disabled':''}> Tiro Sem Paciência (Ação Poderosa · +1 dado por rodada · ${left}/1 restante)</label>`);
  }
  if(level>=6&&isAventureiroWhip(item)){
    parts.push('<label>Wha-Pah (2 PP + Ação Bônus ao acertar)<select name="aventureiroWhapah"><option value="">Nenhum</option><option value="disarm">Desarmar</option><option value="restrain">Restringir</option><option value="unpredictability">Imprevisibilidade (Crítico forçado)</option></select></label>');
  }
  return parts.join('');
}

export function hasAventureiroTechniqueModifications(item,selected=null){
  const actor=item?.actor,level=aventureiroLevel(actor?.system);
  if(!actor||level<2||!['technique','auxiliary'].includes(item?.type))return false;
  if(item.system?.tags?.includes?.('style:aventureiro'))return true;
  const act=selected?.activity??item.system?.activity??{};
  return level>=5&&item.type==='technique'&&/instant/i.test(act.duration??'')&&Boolean(act.damageFormula?.trim());
}

export function aventureiroTechniqueModFields(item,selected=null,options={}){
  if(!hasAventureiroTechniqueModifications(item,selected))return '';
  const actor=item.actor,level=aventureiroLevel(actor.system);
  const act=selected?.activity??item.system?.activity??{};
  const saved=options?.aventureiro??{};
  const parts=[];
  if(level>=2&&item.system?.tags?.includes?.('style:aventureiro')){
    parts.push(`<label class="op-checkbox"><input name="aventureiroOutOfCombatFree" type="checkbox"${saved.outOfCombatFree?' checked':''}> Pronto para o Perigo · uso fora de combate sem impacto (0 PP)</label>`);
  }
  if(level>=5&&item.type==='technique'&&/instant/i.test(act.duration??'')&&act.damageFormula?.trim()){
    const grade=Math.max(1,Number(item.system?.grade)||1);
    const maxDice=aventureiroDiceMax(level);
    const avail=actor.system?.resources?.find(r=>r.id===AVENTUREIRO_RESOURCES.dice)?.value??maxDice;
    const faces=aventureiroDieFaces(level);
    parts.push(`<label>Dados de Aventura no dano (0–${grade}d${faces} · ${avail}/${maxDice} disp.)<input name="aventureiroDamageDice" type="number" min="0" max="${Math.min(grade,avail)}" value="${Number(saved.damageDice)||0}"></label>`);
    parts.push(`<label class="op-checkbox"><input name="aventureiroSplitTarget" type="checkbox"${saved.splitTarget?' checked':''}${avail<1?' disabled':''}> Dividir Dano (1 dado · metade em 2º alvo no alcance)</label>`);
  }
  return parts.length?`<fieldset class="op-choice op-tech-mod-group" data-op-tech-mod="aventureiro"><legend>Aventureiro · Caminho da Aventura</legend>${parts.join('')}</fieldset>`:'';
}

export function readAventureiroTechniqueMod(fields,fallback={}){
  const f=fieldOf(fields,'aventureiroOutOfCombatFree');
  const d=fieldOf(fields,'aventureiroDamageDice');
  const s=fieldOf(fields,'aventureiroSplitTarget');
  return {
    outOfCombatFree:f?Boolean(f.checked):Boolean(fallback?.outOfCombatFree),
    damageDice:d?Math.max(0,Math.trunc(Number(d.value)||0)):Math.max(0,Math.trunc(Number(fallback?.damageDice)||0)),
    splitTarget:s?Boolean(s.checked&&!s.disabled):Boolean(fallback?.splitTarget)
  };
}
