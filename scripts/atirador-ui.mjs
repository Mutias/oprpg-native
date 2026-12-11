import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {weaponProperties} from './weapon-mechanics.mjs';
import {
  ATIRADOR_PATHS,
  ATIRADOR_RESOURCES,
  atiradorLevel,
  atiradorState,
  atiradorChosenPath,
  atiradorEffect,
  isAtiradorMasterwork,
  atiradorHasGunFuDefense
} from './atirador-rules.mjs';
import {performAtirador} from './atirador-services.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const fieldOf=(fields,name)=>fields?.namedItem?.(name)??fields?.[name]??null;

export function atiradorSheetContext(actor){
  const level=atiradorLevel(actor?.system);
  if(!level)return null;
  const state=atiradorState(actor);
  const chosen=atiradorChosenPath(actor.system,actor);
  const pathLabel=level>=11?'Duelista + Sniper (Rei Atirador)':(ATIRADOR_PATHS[chosen]??'Escolher caminho');
  const resources=actor.system?.resources??[];
  const resCount=(id,max)=>{const r=resources.find(row=>row.id===id);return `${r?.value??max}/${r?.max??max}`;};
  const masterwork=state.masterworkWeaponId?actor.items.get(state.masterworkWeaponId)?.name??'Configurada':'Nenhuma';
  const extras=[];
  if(level>=5)extras.push(`Adrenalina ${resCount(ATIRADOR_RESOURCES.adrenaline,3)}`);
  if(level>=10)extras.push(`Balas ${resCount(ATIRADOR_RESOURCES.bulletCount,10)}`);
  if(state.improvedAmmo)extras.push('Munição 1d10');
  if(atiradorEffect(actor,'adrenalina'))extras.push('Adrenalina ativa (+3 CR)');
  if(atiradorHasGunFuDefense(actor))extras.push('Gun-Fu · Corpo de Guerreiro');
  return {
    level,
    pathLabel,
    extras:extras.join(' · '),
    masterwork:level>=11?masterwork:''
  };
}

export async function atiradorDialog(actor){
  if(!actor?.isOwner)throw new Error('Sem permissão sobre esta ficha.');
  const level=atiradorLevel(actor.system);
  if(!level)throw new Error('Adquira o estilo Atirador primeiro.');
  const state=atiradorState(actor);
  const chosen=atiradorChosenPath(actor.system,actor);
  const entries=[{id:'set-path',name:`Caminho do Atirador (${ATIRADOR_PATHS[chosen]??'não definido'})`}];
  if(level>=3&&(chosen==='sniper'||level>=11))entries.push({id:'aim-range',name:'Alvo na Mira · dobrar alcance normal no turno'});
  if(level>=5){
    entries.push({id:'adrenaline',name:atiradorEffect(actor,'adrenalina')?'Carga de Adrenalina (já ativa)':'Carga de Adrenalina · +3 CR (1 min)'});
    entries.push({id:atiradorEffect(actor,'alvo-travado')?'end-lock':'lock-target',name:atiradorEffect(actor,'alvo-travado')?'Encerrar Alvo Travado':'Alvo Travado · marcar criatura (1 min)'});
    entries.push({id:'toggle-improved-ammo',name:state.improvedAmmo?'Desativar Munição Melhorada':'Ativar Munição Melhorada (1d10, piso 5)'});
  }
  if(level>=6)entries.push({id:'emissary-trigger',name:'Emissário da Morte · reduzir alvo surpreso à metade dos PV'});
  if(level>=11)entries.push({id:'masterwork-weapon',name:'Rei Atirador · vincular Arma Modificada'});
  if(level>=14)entries.push({id:'storm-bonus',name:'Tempestade de Balas · +2 ataques ao zerar alvo'});

  const action=await navigationDialog('Atirador',entries,'<p>Gerencie caminho, recursos, munição melhorada e Arma Modificada.</p>');
  if(!action)return null;
  if(['adrenaline','end-lock','toggle-improved-ammo','aim-range','storm-bonus'].includes(action)){
    return performAtirador(actor,action);
  }
  if(action==='set-path'){
    return nativePrompt({
      classes:['oprpg-native','op-dialog','op-flow'],
      window:{title:'Caminho do Atirador'},
      content:`<label>Especialização<select name="path"><option value="duelista"${chosen==='duelista'?' selected':''}>Caminho do Duelista</option><option value="sniper"${chosen==='sniper'?' selected':''}>Caminho do Sniper</option></select></label>`,
      ok:{label:'Salvar',callback:(_e,_b,app)=>performAtirador(actor,'set-path',{path:app.element.querySelector('[name=path]').value})}
    });
  }
  if(action==='masterwork-weapon'){
    const weapons=actor.items.filter(i=>i.type==='weapon');
    if(!weapons.length)throw new Error('Adicione uma arma à ficha primeiro.');
    return nativePrompt({
      classes:['oprpg-native','op-dialog','op-flow'],
      window:{title:'Rei Atirador · Arma Modificada'},
      content:`<label>Arma modificada<select name="weaponId"><option value="">Nenhuma</option>${weapons.map(w=>`<option value="${esc(w.id)}"${state.masterworkWeaponId===w.id?' selected':''}>${esc(w.name)}</option>`).join('')}</select></label>`,
      ok:{label:'Vincular',callback:(_e,_b,app)=>{
        const id=app.element.querySelector('[name=weaponId]').value;
        return performAtirador(actor,id?'masterwork-weapon':'clear-masterwork',{weaponId:id});
      }}
    });
  }
  const targets=[...(globalThis.game?.user?.targets??[])].map(t=>t.actor).filter(Boolean);
  const allActors=(globalThis.game?.actors??[]).filter(a=>a.type!=='ship'&&a.uuid!==actor.uuid);
  const list=targets.length?targets:allActors;
  if(!list.length)throw new Error('Marque um alvo na cena para aplicar.');
  return nativePrompt({
    classes:['oprpg-native','op-dialog','op-flow'],
    window:{title:entries.find(e=>e.id===action)?.name??'Atirador'},
    content:`<label>Alvo<select name="targetUUID">${list.map(t=>`<option value="${esc(t.uuid)}">${esc(t.name)}</option>`).join('')}</select></label>`,
    ok:{label:'Aplicar',callback:(_e,_b,app)=>performAtirador(actor,action,{targetUUID:app.element.querySelector('[name=targetUUID]').value})}
  });
}

export function atiradorActivityFields(item){
  const actor=item?.actor,level=atiradorLevel(actor?.system);
  if(!level||!actor)return '';
  const props=item.type==='weapon'?weaponProperties(item):{};
  if(item.type==='weapon'&&props.ranged){
    const parts=[];
    if(level>=3&&item.system?.activity?.proficient){
      parts.push('<label class="op-checkbox"><input name="atiradorPowerShot" type="checkbox"> Disparo Preciso (Atirador de Elite · −5 acerto / +10 dano)</label>');
    }
    if(level>=10){
      const left=actor.system?.resources?.find(r=>r.id===ATIRADOR_RESOURCES.bulletCount)?.value??10;
      parts.push(`<label class="op-checkbox"><input name="atiradorBulletCount" type="checkbox"${left<1?' disabled':''}> Contagem de Balas (acerto automático, dados ×2 · ${left}/10 restantes)</label>`);
    }
    return parts.join('');
  }
  return '';
}

export function hasAtiradorTechniqueModifications(item,selected=null){
  const actor=item?.actor,level=atiradorLevel(actor?.system);
  if(!actor||level<11||!['technique','auxiliary'].includes(item?.type))return false;
  const mwId=atiradorState(actor).masterworkWeaponId;
  if(!mwId)return false;
  const act=selected?.activity??item.system?.activity??{};
  return Boolean(act.damageFormula?.trim());
}

export function atiradorTechniqueModFields(item,selected=null,options={}){
  if(!hasAtiradorTechniqueModifications(item,selected))return '';
  const actor=item.actor;
  const mwName=actor.items.get(atiradorState(actor).masterworkWeaponId)?.name??'Arma Modificada';
  const execLeft=actor.system?.resources?.find(r=>r.id===ATIRADOR_RESOURCES.perfectExec)?.value??3;
  const saved=options?.atirador??{};
  return `<fieldset class="op-choice op-tech-mod-group" data-op-tech-mod="atirador"><legend>Rei Atirador · ${esc(mwName)}</legend><label class="op-checkbox"><input name="atiradorPerfectExecution" type="checkbox"${execLeft<1?' disabled':''}${saved.perfectExecution?' checked':''}> Execução Perfeita · rolar dano 2× e escolher maior (${execLeft}/3 usos)</label><label class="op-checkbox"><input name="atiradorMaxPotential" type="checkbox"${saved.maxPotential?' checked':''}> Máximo Aproveitamento · +3 dados (teto no máximo da técnica)</label></fieldset>`;
}

export function readAtiradorTechniqueMod(fields,fallback={}){
  const p=fieldOf(fields,'atiradorPerfectExecution');
  const m=fieldOf(fields,'atiradorMaxPotential');
  return {
    perfectExecution:p?Boolean(p.checked&&!p.disabled):Boolean(fallback?.perfectExecution),
    maxPotential:m?Boolean(m.checked):Boolean(fallback?.maxPotential)
  };
}
