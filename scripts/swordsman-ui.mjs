import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {tokenFromSheetSession} from './chat-auth.mjs';
import {actorCommand} from './services.mjs';
import {performSwordsman,executeSwordSentence} from './swordsman-services.mjs';
import {stealSwordTechnique,abandonSwordTechnique} from './swordsman-stealing.mjs';
import {adjustSwordDamage} from './swordsman-damage.mjs';
import {DAMAGE_TYPES} from './engine.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {SKILLS} from './engine.mjs';

import {POSTURES,cuttingWeapon,swordsmanLevel,swordsmanWielded,swordsmanPosture,swordsmanPrimary,swordsmanEffect,swordsmanState,swordsmanLearned,swordTechnique,stolenSwordTechnique,swordsmanGrip,swordsmanKokuto,swordsmanAura} from './swordsman-rules.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
export function swordsmanSheetContext(actor){
  const level=swordsmanLevel(actor.system);if(!level)return null;
  const wielded=swordsmanWielded(actor),count=wielded.reduce((sum,entry)=>sum+entry.count,0);
  const postures=Object.keys(POSTURES).filter(id=>swordsmanPosture(actor,id)).map(id=>actor.items.find(item=>item.system.identifier===id)?.name??id).join(' · ')||'Nenhuma postura ativa';
  let grip='';
  if(level>=3&&wielded.length){
    const hasStrong=wielded.some(entry=>swordsmanGrip(actor,entry.item,'strong'));
    const hasGentle=wielded.some(entry=>swordsmanGrip(actor,entry.item,'gentle'));
    const crit=level>=18?'17–20 (+3d)':level>=15?'18–20 (+2d)':'19–20 (+1d)';
    const parts=[...(hasStrong?[`Lâmina Forte (+${Math.min(5,Math.floor(level/2))} dano)`]:[]),...(hasGentle?['Lâmina Gentil (1d10 Cortante)']:[])];
    grip=parts.length?`Empunhadura: ${parts.join(' + ')} · Crítico ${crit}`:`Crítico ${crit} com espada`;
  }
  const kokuto=swordsmanKokuto(actor);
  const demon=swordsmanEffect(actor,'demon');
  const auraNames={touro:'Touro',gaviao:'Gavião (+3 acerto)',gorila:'Gorila',caranguejo:'Caranguejo',corvo:'Corvo (+1 ataque)',tigre:'Tigre',leao:'Leão',dragao:'Dragão',rinoceronte:'Rinoceronte',ogro:'Ogro',lobo:'Lobo'};
  const auras=Object.keys(auraNames).filter(id=>swordsmanAura(actor,id)).map(id=>auraNames[id]);
  const prepared=(swordsmanState(actor).preparedTechniques??[]).map(id=>actor.items.find(i=>i.id===id)?.name).filter(Boolean);
  const extras=[kokuto?`Kokuto: ${kokuto.name}`:null,demon?'Aura Demoníaca ativa (+1d10)':null,auras.length?`Auras: ${auras.join(', ')}`:null,prepared.length?`Preparadas (+1d, −1 PP): ${prepared.join(', ')}`:null].filter(Boolean).join(' · ');
  return {level,count,primary:swordsmanPrimary(actor.system)==='dexterity'?'Destreza':'Força',postures,grip,extras};
}
export async function setSwordsmanWielding(actor,{weapons,nearbyHostiles=0,demonicPosture=null}){
  return actorCommand(actor,async()=>{
    if(!swordsmanLevel(actor.system))throw new Error('Esta ficha não possui níveis de Espadachim Revisado.');
    if(!Array.isArray(weapons)||new Set(weapons.map(entry=>entry.id)).size!==weapons.length)throw new Error('Lista de armas inválida.');
    if(!Number.isInteger(nearbyHostiles)||nearbyHostiles<0||nearbyHostiles>100)throw new Error('Informe a quantidade de criaturas hostis a até 3 m.');
    const selected=weapons.filter(entry=>entry.count!==0);
    for(const entry of selected){const item=actor.items.get(entry.id);if(!cuttingWeapon(item)||!Number.isInteger(entry.count)||entry.count<1||entry.count>item.system.equipment.quantity)throw new Error('A quantidade empunhada deve corresponder às armas cortantes do inventário.');}
    const state=structuredClone(actor.getFlag('oprpg-native','swordsman')??{});
    if(demonicPosture){if(!swordsmanEffect(actor,'demon')||!Object.hasOwn(POSTURES,demonicPosture)||!swordsmanLearned(actor,demonicPosture))throw new Error('Escolha uma postura aprendida com Aura Demoníaca ativa.');state.demonicPosture=demonicPosture;}
    delete state.weapons;Object.assign(state,{nearbyHostiles});
    const weaponsToUpdate=actor.items.filter(cuttingWeapon);
    const prior=weaponsToUpdate.map(item=>({item,equipped:item.system.equipment.equipped,count:item.getFlag('oprpg-native','wieldedCount')}));
    try{
      await actor.updateEmbeddedDocuments('Item',weaponsToUpdate.map(item=>{const count=selected.find(entry=>entry.id===item.id)?.count??0;return {_id:item.id,'system.equipment.equipped':count>0,'flags.oprpg-native.wieldedCount':count};}));
      await actor.update({'flags.oprpg-native.swordsman':state});
    }catch(error){
      await actor.updateEmbeddedDocuments('Item',prior.map(value=>({_id:value.item.id,'system.equipment.equipped':value.equipped,'flags.oprpg-native.wieldedCount':value.count??(value.equipped?1:0)})));
      for(const value of prior)if(value.count===undefined)await value.item.unsetFlag('oprpg-native','wieldedCount');
      throw error;
    }
  });
}
export function swordsmanWieldingDialog(actor){
  if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
  const wielded=swordsmanWielded(actor),weapons=actor.items.filter(cuttingWeapon),state=actor.getFlag('oprpg-native','swordsman')??{};
  return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:600},window:{title:'Espadachim · armas empunhadas'},content:`<p>Informe as armas que está segurando agora. As posturas aprendidas se ativam pela quantidade exata. O inventário continua guardando a quantidade total de cada arma.</p><fieldset class="op-choice"><legend>Armas cortantes</legend>${weapons.length?weapons.map((item,index)=>`<label>${esc(item.name)} · possui ${item.system.equipment.quantity}<input type="number" name="weapon-${index}" min="0" max="${item.system.equipment.quantity}" value="${wielded.find(entry=>entry.item.id===item.id)?.count??0}" required></label>`).join(''):'<p>Adicione armas cortantes ao inventário para empunhá-las.</p>'}</fieldset>${swordsmanEffect(actor,'demon')?`<label>Postura ilusória<select name="demonicPosture">${Object.keys(POSTURES).filter(id=>swordsmanLearned(actor,id)).map(id=>`<option value="${id}" ${state.demonicPosture===id?'selected':''}>${esc(actor.items.find(item=>item.system.identifier===id)?.name??id)}</option>`).join('')}</select></label>`:''}<label>Criaturas hostis a até 3 m (Santoryu)<input name="hostiles" type="number" min="0" max="100" value="${state.nearbyHostiles??0}" required></label><p>Confira a quantidade de inimigos quando a posição na cena mudar.</p>`,ok:{label:'Aplicar empunhadura',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return setSwordsmanWielding(actor,{weapons:weapons.map((item,index)=>({id:item.id,count:Number(f.namedItem(`weapon-${index}`).value)})),nearbyHostiles:Number(f.hostiles.value),demonicPosture:f.demonicPosture?.value??null});}}});
}
const select=(name,label,entries,multiple=false)=>`<label>${label}<select name="${name}" ${multiple?'multiple size="6"':''}>${entries.map(([id,label])=>`<option value="${esc(id)}">${esc(label)}</option>`).join('')}</select></label>`;
const check=(name,label)=>`<label class="op-checkbox"><input type="checkbox" name="${name}" required> ${label}</label>`;
const prompt=(title,content,callback)=>nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:620},window:{title},content,ok:{label:'Aplicar',callback:(_e,_b,app)=>callback(app.element.querySelector('form').elements)}});
export async function swordsmanDialog(actor,{feature=null,sheetSession=null}={}){
 if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
 const mintToken=()=>tokenFromSheetSession(sheetSession);
 if(!feature){const group=await navigationDialog('Espadachim Revisado',[{id:'wield',name:'Armas e posturas'},{id:'maneuvers',name:'Manobras e traços de postura'},{id:'features',name:'Características e auras'},{id:'techniques',name:'Técnicas e coleção roubada'},{id:'damage',name:'Ajustar dados de dano'},{id:'update',name:'Atualizar conteúdo deste estilo'}]);if(!group)return;if(group==='wield')return swordsmanWieldingDialog(actor);if(group==='damage')return swordDamageDialog(actor);if(group==='update')return updateSwordDialog(actor);feature='group:'+group;}
 const entries=[],add=(id,name,source,group)=>{if((feature===source||feature==='group:'+group)&&swordsmanLearned(actor,source))entries.push([id,name]);};
 add('feint','Movimento Enganador','movimento-enganador','maneuvers');add('provoke','Golpe Provocativo · 1 PP','golpe-provocativo','maneuvers');add('counter','Contra-Atacar · reação','contra-atacar','maneuvers');add('focus','Golpe Concentrado · 1 PP','golpe-concentrado','maneuvers');add('never','Nunca Recuar · 1 PP + 1d6 sofrido','nunca-recuar','maneuvers');
 add('cross','Cortes Cruzados · alvos próximos do alvo original','nitoryu','maneuvers');add('mantle','Manto de Lâminas · quando o alvo/distância não foi informado no ataque','hattoryu','maneuvers');add('move-four','Corte Voador · mover 3 m após acertar','yontoryu','maneuvers');add('move-six','Movimento Afiado · mover 3 m após concluir Atacar','rokutoryu','maneuvers');add('cling','Rokutoryu · fixar-se à superfície com concentração','rokutoryu','maneuvers');
 add('world','Cortar Mundos / Corte Negro','consciencia-expandida','features');if(swordsmanLevel(actor.system)>=6)add('equilibrium','Equilíbrio · resistir a desarme, queda ou movimento forçado','consciencia-expandida','features');add('honor-power','Honra · recuperar PP iguais à Proficiência','honra-de-um-espadachim','features');add('demon','Manifestar Aura Demoníaca · bônus, 6 PP','aura-demoniaca','features');add('rupture','Ruptura da Guarda · −2 CR após acertar','aura-demoniaca','features');add('rhino','Rinoceronte · ignorar exaustão por 5 minutos, 4 PP','aura-rinoceronte','features');add('rhino-rest','Rinoceronte · reduzir exaustão após descanso, 8 PP','aura-rinoceronte','features');add('ogre','Ogro · encerrar condição ou efeito negativo, 2 PP','aura-ogro','features');add('wolf','Lobo · ajustar gasto de técnica que falhou','aura-lobo','features');
 add('steal','Roubar uma técnica presenciada','roubar-tecnicas','techniques');add('prepare-techniques','Preparar até duas técnicas após descanso longo','roubar-tecnicas','techniques');add('abandon','Abandonar técnica roubada','roubar-tecnicas','techniques');add('kokuto','Escolher a Kokuto','espada-lendaria','features');if(game.user.isGM)add('sentence','Sentença da Lâmina · confirmar alvo','espada-lendaria','features');
 if(feature==='empunhadura')return swordDamageDialog(actor);
 if(feature==='group:techniques'){entries.unshift(['use-technique','Executar técnica ou variante conhecida']);if(actor.items.some(item=>item.system.identifier==='kiri-shigure'))entries.push(['reflect','Refletir ataque totalmente reduzido por Kiri Shigure']);}
 if(!entries.length){const item=actor.items.find(item=>item.system.identifier===feature);return item?.sheet.render({force:true});}
 const action=entries.length===1?entries[0][0]:await prompt('Espadachim · escolher característica',select('action','Característica',entries),f=>f.action.value);if(!action)return;
 if(action==='counter')return swordWeaponDialog(actor,'counter',sheetSession);
 if(action==='equilibrium')return prompt('Equilíbrio do Espadachim',select('roll','Teste ou salvaguarda',[...Object.entries(ATTRIBUTES).flatMap(([id,name])=>[['test:'+id,'Teste · '+name],['save:'+id,'Salvaguarda · '+name]]),...Object.entries(SKILLS).map(([id,data])=>['skill:'+id,'Perícia · '+data.label])]),f=>{if(!swordsmanWielded(actor).length||swordsmanLevel(actor.system)<6)throw new Error('Equilíbrio exige nível 6 e uma arma cortante equipada.');const [kind,id]=f.roll.value.split(':');return kind==='skill'?actor.rollSkill(id,{advantage:true,sheetToken:mintToken()}):actor.rollAttribute(id,{save:kind==='save',advantage:true,sheetToken:mintToken()});});
 if(action==='use-technique')return swordTechniqueDialog(actor,sheetSession);
 if(action==='steal')return swordStealDialog(actor);
 if(action==='abandon')return prompt('Abandonar técnica roubada',select('item','Técnica',actor.items.filter(stolenSwordTechnique).map(item=>[item.id,item.name]))+'<p>Remove a técnica e seus 2 PP máximos. O saldo atual é limitado ao novo máximo.</p>'+check('confirmed','Confirmo que desejo abandonar esta técnica.'),f=>abandonSwordTechnique(actor,f.item.value));
 if(action==='sentence')return prompt('Sentença da Lâmina',select('target','Uma criatura atingida pela técnica',[...game.actors].filter(target=>target.type!=='ship').map(target=>[target.uuid,target.name]))+`<p>PV restantes do alvo: no máximo ${Math.floor(actor.system.vitality.max/5)}. Uma utilização por descanso curto ou longo.</p>`,async f=>executeSwordSentence(actor,await fromUuid(f.target.value)));
 let fields='';
 if(['provoke','focus','cross','rupture'].includes(action))fields='';
 if(action==='feint')fields=select('mode','Uso',[['reaction','Consumir reação'],['free','Uso gratuito (até 3 por combate)'],...(swordsmanState(actor).honorReaction&&!swordsmanState(actor).honorReaction.used?[['honor','Reação adicional de Honra · sem ataque nem dano']]:[])]);
 if(action==='never')fields='<p>Para ataques do sistema, o Narrador seleciona Nunca Recuar ao resolver o ataque recebido: o custo, o dano adicional e a salvaguarda são automáticos. Este comando atende ataques rolados manualmente; paga 1 PP e informa o d6 para juntar ao dano original antes das reduções.</p>'+select('damageType','Tipo do ataque recebido',Object.entries(DAMAGE_TYPES));
 if(action==='move-four'||action==='move-six')fields='<p>Registra os 3 m adicionais. Posicione o token no destino conferido no mapa; este movimento não gasta o deslocamento normal.</p>';
 if(action==='cling')fields='<p>Fixa-se em superfície vertical ou de cabeça para baixo por até 1 minuto. Exige concentração e Rokutoryu ativo.</p>';
 if(action==='world')fields=select('size','Tamanho do objeto/construção',[['small','Pequeno ou menor · nível 2'],['medium','Médio · nível 6 · 1 PP'],['large','Grande/Enorme · nível 13 · 2 PP, 1 exaustão, 30 s'],['immense','Imenso ou maior · nível 16 · 3 PP, 1 exaustão, 60 s']])+'<p>Com Kokuto empunhada: ação bônus, sem custo ou preparação. Caso seja preciso preparar, execute novamente após o tempo; usar qualquer ação, bônus, poderosa ou reação interrompe o preparo.</p>';
 if(action==='honor-power')fields='';
 if(action==='demon')fields=select('posture','Postura ilusória',Object.keys(POSTURES).filter(id=>swordsmanLearned(actor,id)).map(id=>[id,actor.items.find(item=>item.system.identifier===id)?.name??id]))+'<p>Dura até 1 minuto; encerra ao ficar Incapacitado. 2 usos por descanso longo. A aplicação pontual está na janela de uso das técnicas.</p>';
 if(action==='rhino')fields='<p>4 PP: ignora as penalidades dos níveis 1–5 de exaustão durante 5 minutos. Os níveis registrados permanecem e o nível 6 continua impedindo ações.</p>';
 if(action==='rhino-rest')fields='<p>8 PP: remove 1 nível adicional de exaustão, imediatamente após concluir um descanso longo.</p>';
 if(action==='ogre')fields=select('negative','Condição ou efeito a encerrar',[...[...actor.statuses].map(status=>['status:'+status,status]),...actor.effects.map(effect=>['effect:'+effect.id,effect.name])]);
 if(action==='wolf')fields='';
 if(action==='prepare-techniques')fields=select('techniques','Até duas técnicas próprias com arma cortante',actor.items.filter(item=>item.type==='technique'&&swordTechnique(item)&&!stolenSwordTechnique(item)).map(item=>[item.id,item.name]),true)+'<p>Escolha no máximo duas; deixar vazio significa não preparar nenhuma. Válidas até o próximo descanso longo.</p>';
 if(action==='kokuto')fields=select('weaponId','Arma cortante a tornar Kokuto',actor.items.filter(cuttingWeapon).map(item=>[item.id,item.name]))+'<p>A escolha é permanente. Transformar a arma não altera sua categoria de Meito. As características de Kokuto entram enquanto ela estiver empunhada.</p>';
 if(action==='reflect')fields='';
 return prompt(entries.find(entry=>entry[0]===action)?.[1]??'Espadachim',fields,f=>performSwordsman(actor,action,{free:f.mode?.value==='free',honorReaction:f.mode?.value==='honor',size:f.size?.value,posture:f.posture?.value,damageType:f.damageType?.value,weaponId:f.weaponId?.value,effectId:f.negative?.value.startsWith('effect:')?f.negative.value.slice(7):null,status:f.negative?.value.startsWith('status:')?f.negative.value.slice(7):null,techniques:f.techniques?Array.from(f.techniques.selectedOptions,option=>option.value):[]}));
}
async function swordWeaponDialog(actor,mode,sheetSession=null){const weapon=await prompt('Arma para o ataque',select('weapon','Arma empunhada',swordsmanWielded(actor).map(entry=>[entry.item.id,entry.item.name])),f=>actor.items.get(f.weapon.value));if(weapon){const {activityUseDialog}=await import('./activity-use-ui.mjs');return activityUseDialog(weapon,{swordsman:{attackMode:mode},sheetToken:tokenFromSheetSession(sheetSession)});}}
async function swordTechniqueDialog(actor,sheetSession=null){const options=actor.items.filter(item=>['technique','auxiliary'].includes(item.type)).flatMap(item=>[[item.id+'::',item.name],...(item.system.variants??[]).map(variant=>[item.id+'::'+variant.id,item.name+' · '+variant.name])]);const choice=await prompt('Executar técnica',select('technique','Técnica ou variante',options),f=>f.technique.value);if(choice){const [id,variant]=choice.split('::'),{activityUseDialog}=await import('./activity-use-ui.mjs');return activityUseDialog(actor.items.get(id),{variantId:variant||null,sheetToken:tokenFromSheetSession(sheetSession)});}}
async function swordDamageDialog(actor){const saved=swordsmanState(actor).damageRoll;if(!saved)throw new Error('Role primeiro o dano de um ataque comum com arma cortante.');const roll=Roll.fromJSON(saved.json),die=roll.dice[saved.ownTerm];return prompt('Ajustar dados próprios da arma',select('kind','Característica',[['reroll','Controle do Fio · repetir um resultado 1 ou 2'],...(swordsmanLevel(actor.system)>=10?[['maximize','Corte Deliberado · maximizar um dado neste turno']]:[])])+select('index','Dado efetivamente rolado',(die?.results??[]).map((result,index)=>[String(index),`Dado ${index+1}: ${result.result} em d${die.faces}`]).filter((_,index)=>die.results[index].active!==false&&!die.results[index].discarded)),f=>adjustSwordDamage(actor,{kind:f.kind.value,index:Number(f.index.value),}));}
async function swordStealDialog(actor){const sources=[...game.actors].flatMap(value=>value.items.filter(item=>item.type==='technique'&&item.testUserPermission(game.user,'OBSERVER')&&value!==actor)),world=[...game.items].filter(item=>item.type==='technique'&&item.testUserPermission(game.user,'OBSERVER'));return prompt('Roubar Técnicas',select('sourceUUID','Técnica presenciada',[...sources,...world].map(item=>[item.uuid,`${item.actor?.name??'Catálogo da mesa'} · ${item.name}`]))+select('replaceId','Substituir técnica roubada',[['','Não substituir'],...actor.items.filter(stolenSwordTechnique).map(item=>[item.id,item.name])])+select('relation','Fonte',[['hostile','Criatura hostil'],['ally','Aliado · +5 na CD e uma única tentativa por técnica']]),f=>stealSwordTechnique(actor,{sourceUUID:f.sourceUUID.value,replaceId:f.replaceId.value||null,ally:f.relation.value==='ally',}));}
async function updateSwordDialog(actor){return prompt('Atualizar Espadachim nesta ficha','<p>Atualiza características e técnicas desta revisão, preservando níveis e escolhas. Guarda uma cópia dos itens anteriores e acrescenta apenas características obrigatórias ausentes. Técnicas roubadas não são substituídas.</p>'+check('confirmed','Aplicar a revisão do PDF aos itens existentes deste estilo.'),async()=>{const {updateSwordContent}=await import('./swordsman-services.mjs');return updateSwordContent(actor);});}
