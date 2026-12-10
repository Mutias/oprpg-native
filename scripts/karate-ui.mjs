import {DAMAGE_TYPES} from './engine.mjs';
import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {tokenFromSheetSession} from './chat-auth.mjs';
import {TRAITS,PC_ID,karateLevel,karateTrait,karateFeature,karateEffect,reviewedKarate} from './karate-rules.mjs';
import {performKarate,updateKarateContent} from './karate-services.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const select=(name,label,entries)=>`<label>${label}<select name="${name}">${entries.map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')}</select></label>`;
const check=(name,label)=>`<label class="op-checkbox"><input type="checkbox" name="${name}">${label}</label>`;
const number=(name,label,value=0,min=0,max='')=>`<label>${label}<input name="${name}" type="number" value="${value}" min="${min}" ${max!==''?`max="${max}"`:''} required></label>`;
const attackers=actor=>[...new Map([...game.actors,...(game.combat?.turns??[]).map(turn=>turn.actor).filter(Boolean)].filter(value=>value.uuid!==actor.uuid).map(value=>[value.uuid,value])).values()].map(value=>[value.uuid,value.name]);
const counterFields=actor=>select('attacker','Atacante original',attackers(actor))+check('incomingHit','O ataque original acertou (primeiro uso por atacante gratuito; repetições: 3 PP)');
export function karateSheetContext(actor){
  const level=karateLevel(actor.system);if(!level)return null;
  const resource=actor.system.resources.find(value=>value.id===PC_ID);
  return {level,value:resource?.value??0,max:level>=5?5+level:0,submerged:actor.system.environment.submerged,
    active:Object.keys(TRAITS).filter(key=>karateTrait(actor,key)).map(key=>TRAITS[key].name).join(' · ')||'Nenhum traço submerso ativo',
    needsUpdate:actor.items.some(item=>item.system.tags?.includes('style:carateca-homem-peixe')&&!reviewedKarate(item))||!karateFeature(actor,'seiken',1)};
}
export async function karateDialog(actor,{feature=null,sheetSession=null}={}){
  if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
  const mintToken=()=>tokenFromSheetSession(sheetSession);
  const level=karateLevel(actor.system),entries=[];
  const add=(id,name)=>entries.push({id,name});
  if(!feature||feature==='seiken')add('seiken','Seiken — cone ou alvo único');
  if(level>=2&&(!feature||feature==='samehada-shotei'))add('samehada','Samehada Shotei — redirecionar');
  if(level>=3&&(!feature||feature==='jujutsu-homem-peixe'))add('jujutsu','Jujutsu — movimentos e melhorias');
  if(level>=5&&(!feature||['manipulacao-da-agua','filho-do-mar','mizugokoro','gentileza-do-mar'].includes(feature)))add('trait','Ativar um traço por 2 PC · sem ação · 1 minuto');
  if(level>=5&&(!feature||feature==='manipulacao-da-agua'))add('strength','Vantagem em Força — 1 PC');
  if(level>=6&&(!feature||feature==='filho-do-mar'))add('blessing','Usar Bênção do Mar — ação adicional');
  if(level>=6&&!feature)add('secondary','Samegawara Seiken — alvo adicional em linha');
  if(level>=10&&(!feature||feature==='umidaiko'))add('wave','Umidaiko — onda a até 1,5 m após acertar');
  if(level>=5&&(!feature||feature==='manipulacao-da-agua'))add('dragBoost','Hinowara — +1,5 m de deslocamento por PC');
  if(level>=11&&(!feature||feature==='ataque-atordoante'))add('stun','Ataque Atordoante — após acertar');
  if(level>=14&&(!feature||feature==='mizugokoro'))add('atmosphere','Escudo Atmosférico — reação · 2 PP');
  if(level>=19&&(!feature||feature==='kaikyo'))add('kaikyo','Kaikyo — ação bônus · recuperar 40 PP');
  if(!feature){add('settings','Ambiente e atributo das técnicas');add('update','Atualizar conteúdo deste estilo na ficha');}
  const pc=actor.system.resources.find(value=>value.id===PC_ID);
  const action=entries.length===1?entries[0].id:await navigationDialog('Carateca Homem-Peixe',entries,`<p>Nível ${level} · <strong>${pc?.value??0} / ${level>=5?5+level:0} PC</strong></p>`);
  if(!action)return null;
  if(action==='update'){
    return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Atualizar Carateca nesta ficha'},content:'<p>Atualiza as características e técnicas existentes deste estilo pela revisão das páginas 61–65 e acrescenta características que faltam para o nível registrado. As configurações anteriores são guardadas na cópia de segurança da ficha. Atributos, níveis e escolhas anteriores de progressão são preservados.</p>',ok:{label:'Atualizar conteúdo',callback:()=>updateKarateContent(actor)}});
  }
  if(action==='settings')return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Combate do Carateca'},content:select('attribute','Atributo das jogadas de ataque das técnicas',[['strength','Força'],['dexterity','Destreza']])+`<label class="op-checkbox"><input name="submerged" type="checkbox" ${actor.system.environment.submerged?'checked':''}> Totalmente submerso em água</label><p>As CDs usam Força, o atributo primário deste estilo. Marque a submersão conforme a cena. Kaikyo e traços comprados funcionam em terra sem alterar o ambiente.</p>`,render:(_event,app)=>{app.element.querySelector('[name="attribute"]').value=actor.getFlag('oprpg-native','karateAttribute')??'strength';},ok:{label:'Salvar',callback:(_e,_b,app)=>{const fields=app.element.querySelector('form').elements;return actor.update({'system.environment.submerged':fields.submerged.checked,'flags.oprpg-native.karateAttribute':fields.attribute.value});}}});
  let fields='';
  if(action==='trait'){
    const eligible=Object.entries(TRAITS).filter(([key,trait])=>level>=trait.level&&(!feature||feature==='manipulacao-da-agua'||trait.feature===feature));
    fields=select('trait','Escolha um traço',eligible.map(([key,trait])=>[key,`${trait.name}${karateTrait(actor,key)?' — já ativo':''}`]))+'<p>Gasta 2 PC para um único traço durante 1 minuto. Bênção e Escudo Atmosférico mantêm seus próprios limites de usos, ações e PP.</p>';
  }
  if(action==='seiken')fields=select('mode','Forma',[['cone','Cone de 6 m — usos iguais à Proficiência / descanso longo'],['single','Um alvo a 6 m — dados d10, 1 / descanso longo']])+'<p>Uma jogada de ataque e dano para todos os alvos. No próprio turno, exige não ter se movido e impede deslocamento após o uso.</p>';
  if(action==='seiken'&&actor.getFlag('oprpg-native','karate')?.blessing?.available)fields+=check('useBlessing','Usar ação adicional da Bênção do Mar');
  if(action==='jujutsu')fields=select('move','Movimento',[['hikishio','Hikishio — derrubar · 1d10 + Força'],['uzushio','Uzushio — empurrar 3 m · 1d6 + Força'],['nageru','Nageru — lançar aliado voluntário até 12 m'],['hinowara','Hinowara — agarrar; dano ao arrastar']])+select('damageBoost','Melhoria de dano (escolha uma)',[['none','Sem melhoria'],['d10','+1d10 por PC — Hikishio ou Uzushio'],['push','+1d6 e +3 m por PC — Uzushio']])+number('boostPoints','PC na melhoria de dano',1,1,3)+select('save','Salvaguarda',[['normal','Normal'],['disadvantage','Desvantagem — 1 PC'],['fail','Falha automática — 3 PC']])+check('reaction','Substituir redirecionamento de Samehada (somente Hikishio ou Uzushio)')+`<details><summary>Gatilho de Samehada</summary>${counterFields(actor)}</details>`+'<p>Ação bônus ou substituição do redirecionamento. Melhorias são pagas antes; o movimento executado gera 1 PC depois, mesmo se o alvo resistir. Hinowara reduz o deslocamento de quem arrasta à metade.</p>';
  if(action==='secondary')fields=number('damage','Dano de Samegawara já rolado (reutilizar o mesmo valor)')+'<p>Sem novo custo ou ação. O Narrador resolve Destreza para o alvo adicional; sucesso reduz o dano à metade.</p>';
  if(action==='wave')fields='<p>Reutiliza a jogada de ataque. O dano usa somente os dados básicos desarmados: sem atributo, Haki, adicionais ou crítico.</p>';
  if(action==='dragBoost')fields=number('points','PC a gastar (cada PC adiciona 1,5 m)',1,1)+'<p>Enquanto estiver arrastando pelo Hinowara, no próprio turno. O movimento efetivo continua sendo registrado pelo contador de deslocamento.</p>';
  if(action==='samehada')fields=counterFields(actor)+number('attackTotal','Resultado total original do ataque')+number('natural','Resultado natural original do d20',10,1,20)+number('damage','Dano original (já rolado)')+select('damageType','Tipo de dano',Object.entries(DAMAGE_TYPES))+'<p>Reutiliza o ataque original com +3. Evite aplicar o dano original a você ao usar a alternativa. O Narrador aplica o redirecionamento pelo cartão.</p>';
  if(action==='blessing')fields=select('kind','Ação adicional',[['action','Ação'],['powerful','Poderosa — auxiliar ou técnica de combate até grau 3']])+'<p>Uma vez por descanso curto ou longo. Ao usar uma atividade, marque “Usar ação adicional da Bênção do Mar”.</p>';
  if(action==='strength')fields=select('kind','Rolagem com vantagem',[['test','Teste de atributo — Força'],['save','Salvaguarda — Força']]);
  if(action==='stun')fields='<p>4 PP, ou gratuito em crítico; uma vez por turno. O Narrador resolve Constituição e a condição pelo cartão.</p>';
  if(action==='atmosphere')fields='<p>Reação e 2 PP: interrompe projéteis a até 15 m até o início do seu próximo turno. Confirme as trajetórias no mapa.</p>';
  if(action==='kaikyo')fields='<p>Ação bônus, uma vez por descanso curto ou longo. Ativa benefícios submersos por 5 minutos e recupera até 40 PP.</p>';
  return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:600},window:{title:entries.find(entry=>entry.id===action)?.name??'Carateca'},content:`<fieldset class="op-choice">${fields}</fieldset>`,render:(_event,app)=>{
    if(action!=='jujutsu')return;const f=app.element.querySelector('form').elements;
    const refresh=()=>{const damaging=['hikishio','uzushio'].includes(f.move.value),water=level>=5;for(const option of f.damageBoost.options)option.disabled=option.value==='d10'&&(!damaging||!water)||option.value==='push'&&(f.move.value!=='uzushio'||!water);if(f.damageBoost.selectedOptions[0]?.disabled)f.damageBoost.value='none';f.boostPoints.disabled=f.damageBoost.value==='none';f.damageBoost.disabled=!damaging||!water;f.save.disabled=!damaging||!water;if(f.save.disabled)f.save.value='normal';f.reaction.disabled=!damaging;if(!damaging)f.reaction.checked=false;};
    f.move.addEventListener('change',refresh);f.damageBoost.addEventListener('change',refresh);refresh();
  },ok:{label:action==='trait'?'Ativar · 2 PC':'Executar',callback:(_event,_button,app)=>{
    const form=app.element.querySelector('form').elements;
    return performKarate(actor,action,{useBlessing:form.useBlessing?.checked??false,points:Number(form.points?.value??0),trait:form.trait?.value,alternate:form.mode?.value==='single',move:form.move?.value,d10:form.damageBoost?.value==='d10'?Number(form.boostPoints.value):0,push:form.damageBoost?.value==='push'?Number(form.boostPoints.value):0,save:form.save?.value??'normal',reaction:form.reaction?.checked??false,attackerUUID:form.attacker?.value,incomingHit:form.incomingHit?.checked??false,attackTotal:Number(form.attackTotal?.value??0),natural:Number(form.natural?.value??0),damage:Number(form.damage?.value??0),damageType:form.damageType?.value,kind:form.kind?.value,sheetToken:mintToken()});
  }}});
}
