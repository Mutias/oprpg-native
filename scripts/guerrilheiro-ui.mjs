import {combatContext} from './combat-rules.mjs';
import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {guerrilheiroLevel,guerrilheiroPrimary,guerrilheiroState,guerrilheiroEffect,learnedAptitudes,aptitudeNames,effectNames,specialNames,poMaximum,PO_ID,activeAptitude} from './guerrilheiro-rules.mjs';
import {performGuerrilheiro,setGuerrilheiroWielding} from './guerrilheiro-services.mjs';
import {equippedCount} from './equipment-state.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const fieldOf=(fields,name)=>fields?.namedItem?.(name)??fields?.[name]??null;
const select=(name,label,entries)=>`<label>${label}<select name="${name}">${entries.map(([key,text])=>`<option value="${esc(key)}">${esc(text)}</option>`).join('')}</select></label>`;
const SPECIAL_KEYS=['cirurgica','extravagante','escondida','insistente','otimizada','veloz'];
export function learnedGuerrilheiroSpecials(actor){
 return SPECIAL_KEYS.filter(key=>[...(actor?.items??[])].some(entry=>entry.system?.identifier==='guerrilheiro-special-'+key)).map(key=>[key,specialNames[key]]);
}
export function guerrilheiroSpecialOptionState(key,item,selected=null){
 const actor=item?.actor;
 const activity=selected?.activity??item?.system?.activity??{};
 const resolution=selected?.resolution??item?.system?.resolution??{};
 const grade=activity.guerrilheiroGrade??item?.system?.grade??1;
 const activation=activity.activation??'action';
 const range=activity.range??'';
 const kind=resolution.kind??'utility';
 const velozCost=Math.floor(grade/2);
 if(key==='otimizada'){
  const disabled=grade>4;
  const freeUses=actor?.system?.resources?.find(r=>r.id==='guerrilheiro:otimizada')?.value??1;
  return {
   key,name:specialNames.otimizada,disabled,extraCost:0,
   label:disabled?`Otimizada · indisponível (${grade}º grau; exige até 4º grau)`:`Otimizada · dano máximo (até 4º grau; ${freeUses>0?'uso gratuito disponível':'+1 exaustão'})`
  };
 }
 if(key==='veloz'){
  const disabled=grade>3||activation!=='powerful';
  const reason=grade>3&&activation!=='powerful'?`${grade}º grau e não é Ação Poderosa; exige Poderosa até 3º grau`:grade>3?`${grade}º grau; exige até 3º grau`:'exige Ação Poderosa';
  return {
   key,name:specialNames.veloz,disabled,extraCost:disabled?0:velozCost,
   label:disabled?`Veloz · indisponível (${reason})`:`Veloz · +${velozCost} PP, permite nova técnica de grau menor com Ação Bônus (até 3º grau)`
  };
 }
 if(key==='cirurgica')return {key,name:specialNames.cirurgica,disabled:false,extraCost:0,label:'Cirúrgica · protege aliados em salvaguarda; reembolsa PP sem alvos afetados'};
 if(key==='extravagante')return {key,name:specialNames.extravagante,disabled:false,extraCost:0,label:'Extravagante · metade do dano em Psíquico a 12 m (1º turno, crítico ou 0 PV)'};
 if(key==='escondida')return {key,name:specialNames.escondida,disabled:false,extraCost:0,label:/toque|pessoal/i.test(range)?'Escondida · oculta origem/posição (Toque/Pessoal não dobra alcance)':'Escondida · dobra o alcance e oculta origem/posição'};
 if(key==='insistente')return {key,name:specialNames.insistente,disabled:false,extraCost:0,label:kind==='attack'?'Insistente · vantagem na jogada de ataque':kind==='save'?'Insistente · causa ao menos metade do dano na área':'Insistente · vantagem no ataque / metade mínima do dano em área'};
 return {key,name:specialNames[key]??key,disabled:true,extraCost:0,label:specialNames[key]??key};
}
export function hasGuerrilheiroTechniqueModifications(item){
 return Boolean(item?.type==='technique'&&guerrilheiroLevel(item.actor?.system)>=3&&learnedGuerrilheiroSpecials(item.actor).length>=1);
}
export function guerrilheiroTechniqueModFields(item,selected=null,options={}){
 if(!hasGuerrilheiroTechniqueModifications(item))return '';
 const actor=item.actor;
 const states=learnedGuerrilheiroSpecials(actor).map(([key])=>guerrilheiroSpecialOptionState(key,item,selected));
 const validSaved=[];
 for(const key of options?.guerrilheiro?.special??[]){
  const st=states.find(s=>s.key===key&&!s.disabled);
  if(st&&!validSaved.includes(key))validSaved.push(key);
 }
 const combineRemaining=actor.system?.resources?.find(r=>r.id==='guerrilheiro:combinar')?.value??3;
 const saved0=validSaved[0]??'';
 const saved1=states.length>=2&&combineRemaining>0?(validSaved[1]??''):'';
 const renderOptions=chosen=>`<option value="">Nenhum</option>${states.map(s=>`<option value="${esc(s.key)}"${s.disabled?' disabled data-op-rule-disabled="1"':''}${!s.disabled&&chosen===s.key?' selected':''}>${esc(s.label)}</option>`).join('')}`;
 const parts=[`<label>Efeito especial<select name="guerrilheiroSpecial0">${renderOptions(saved0)}</select></label>`];
 if(states.length>=2){
  parts.push(`<label>Combinar 2º efeito (${combineRemaining}/3 usos por descanso curto ou longo)<select name="guerrilheiroSpecial1"${combineRemaining<=0?' disabled':''}>${renderOptions(saved1)}</select></label>`);
  parts.push(`<p class="op-tech-mod-note">${combineRemaining>0?`Dois efeitos diferentes juntos gastam 1 uso (${combineRemaining}/3 disponíveis).`:'Sem usos disponíveis para combinar dois efeitos neste descanso.'}</p>`);
 }
 return `<fieldset class="op-choice op-tech-mod-group" data-op-tech-mod="guerrilheiro"><legend>Especialista em Combate · Guerrilheiro</legend>${parts.join('')}</fieldset>`;
}
export function syncGuerrilheiroTechniqueMod(root){
 const s0=root?.querySelector?.('select[name="guerrilheiroSpecial0"]');
 const s1=root?.querySelector?.('select[name="guerrilheiroSpecial1"]');
 if(!s0||!s1)return;
 for(const [own,other]of [[s0,s1],[s1,s0]]){
  for(const opt of own.querySelectorAll?.('option')??[]){
   if(!opt.value)continue;
   const ruleDisabled=opt.dataset?.opRuleDisabled==='1';
   opt.disabled=ruleDisabled||Boolean(other.value&&opt.value===other.value);
  }
 }
}
export function readGuerrilheiroTechniqueMod(fields,fallback={}){
 const s0=fieldOf(fields,'guerrilheiroSpecial0');
 const s1=fieldOf(fields,'guerrilheiroSpecial1');
 const special=(s0||s1)?[s0?.disabled?'':(s0?.value??''),s1?.disabled?'':(s1?.value??'')].filter(Boolean):[...(fallback?.special??[])];
 return {special,transposition:Boolean(fallback?.transposition)};
}
export function validateGuerrilheiroTechniqueMod(special,item,selected=null){
 if(!Array.isArray(special))throw new Error('Escolha efeitos válidos de Especialista em Combate.');
 if(new Set(special).size!==special.length)throw new Error('Escolha efeitos diferentes de Especialista em Combate.');
 if(special.length>2)throw new Error('Escolha até dois efeitos diferentes de Especialista em Combate.');
 const learned=new Set(learnedGuerrilheiroSpecials(item?.actor).map(([key])=>key));
 for(const key of special){
  if(!Object.hasOwn(specialNames,key)||!learned.has(key))throw new Error('Efeito de Especialista em Combate não aprendido.');
  const state=guerrilheiroSpecialOptionState(key,item,selected);
  if(state.disabled){
   if(key==='otimizada')throw new Error('Técnica Otimizada alcança até o 4º grau.');
   if(key==='veloz')throw new Error('Técnica Veloz exige técnica de ação poderosa de até 3º grau.');
   throw new Error('Efeito incompatível com esta técnica.');
  }
 }
 if(special.length===2){
  const combineRemaining=item?.actor?.system?.resources?.find(r=>r.id==='guerrilheiro:combinar')?.value??3;
  if(combineRemaining<1)throw new Error('Combinar efeitos de Especialista: sem usos disponíveis.');
 }
 return true;
}
export function guerrilheiroTechniqueExtraCost(item,selected=null,guerrilheiroOptions={}){
 const grade=selected?.activity?.guerrilheiroGrade??item?.system?.grade??0;
 return (guerrilheiroOptions?.special??[]).includes('veloz')?Math.floor(grade/2):0;
}
export function guerrilheiroSheetContext(actor){const level=guerrilheiroLevel(actor.system);if(!level&&!guerrilheiroEffect(actor,'conselho')&&!guerrilheiroEffect(actor,'comando'))return null;return {level,primary:guerrilheiroPrimary(actor.system)==='wisdom'?'Sabedoria':'Força',aptitude:aptitudeNames[guerrilheiroState(actor).aptitude]??(guerrilheiroState(actor).aptitude==='suprema'?'Suprema':'Escolher aptidão'),points:actor.system.resources.find(row=>row.id===PO_ID)?.value??0,max:poMaximum(actor.system)};}
export async function guerrilheiroDialog(actor){
 if(!actor.isOwner)throw new Error('Sem permissão sobre esta ficha.');
 const level=guerrilheiroLevel(actor.system),entries=level?[{id:'aptitude',name:'Aptidão ativa e efeitos desarmados'},{id:'wield',name:'Armas empunhadas · quantidade de cada arma'}]:[];
 const context=combatContext(globalThis.game?.combat,actor);
 if(level>=6){
  entries.push({id:'order-point',name:'Ordem cumprida · receber 1 PO'},{id:'order-recover',name:'Ordem cumprida · recuperar PV ou PP do aliado'});
  if(!context)entries.push({id:'encounter',name:'Novo encontro manual · reiniciar PO e usos por encontro'});
 }
 if(level>=11)entries.push({id:'spend-order',name:'Gastar PO · ataques adicionais de Galaxy Revolution'});
 if(level>=7)entries.push({id:'potential',name:'Potencializador · salvaguarda e efeito no alvo'});
 if(actor.items.some(item=>item.system.identifier==='guerrilheiro-special-cirurgica'))entries.push({id:'refund',name:'Cirúrgica · devolver PP de técnica sem alvos afetados'});
 if(level>=11)entries.push({id:'galaxy',name:'Galaxy Revolution · recuperar metade dos PP'});
 if(level>=14)entries.push({id:'tactical',name:'Ação Tática · gastar um uso'});
 if(level>=19)entries.push({id:guerrilheiroEffect(actor,'super')?'end-super':'super',name:guerrilheiroEffect(actor,'super')?'Encerrar Super Soldado':'Ativar Super Soldado · 5 minutos'});
 if(!context&&guerrilheiroEffect(actor,'super'))entries.push({id:'regenerate',name:'Super Soldado · recuperar PV e PP (turno manual)'});
 const support=actor.getFlag('oprpg-native','lastActivity')?.resolution.guerrilheiroSupport;if(support)entries.push({id:'support',name:'Entregar dados de '+(support==='comando'?'Comando':'Conselho Precioso')});
 for(const mode of ['conselho','comando'])if(guerrilheiroEffect(actor,mode))entries.push({id:'die-'+mode,name:'Gastar um dado de '+(mode==='comando'?'Comando':'Conselho Precioso')});
 const action=await navigationDialog('Guerrilheiro',entries,'<p>A mesa decide os gatilhos e o posicionamento. Os controles aplicam somente custos, pontos e efeitos numéricos.</p>');if(!action)return;
 if(action==='wield'){
  const weapons=actor.items.filter(item=>item.type==='weapon'&&item.system.identifier!=='guerrilheiro-corporal');
  return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:580},window:{title:'Guerrilheiro · armas empunhadas'},content:weapons.length?weapons.map((item,i)=>`<label>${esc(item.name)} · estoque ${item.system.equipment.quantity}<input type="number" name="weapon-${i}" value="${equippedCount(item)}" min="0" max="${item.system.equipment.quantity}" step="1" required></label>`).join(''):'<p>Adicione armas ao inventário. Os ataques desarmados continuam disponíveis.</p>',ok:{label:'Aplicar empunhadura',callback:(_e,_b,app)=>setGuerrilheiroWielding(actor,weapons.map((item,i)=>({id:item.id,count:Number(app.element.querySelector('form').elements.namedItem('weapon-'+i).value)})))}});
 }
 if(action.startsWith('die-'))return performGuerrilheiro(actor,'support-die',{mode:action.slice(4)});
 if(['super','end-super','tactical','order-point','regenerate','refund','encounter'].includes(action))return performGuerrilheiro(actor,action);
 const targets=game.actors.filter(target=>target.isOwner&&target.type!=='ship'),targetChoices=targets.map(target=>[target.uuid,target.name]);
 let content='';
 if(action==='aptitude'){
  const state=guerrilheiroState(actor),limit=level>=11?3:level>=5?2:1;
  content=select('aptitude','Aptidão armada',[['','Nenhuma'],...learnedAptitudes(actor).map(key=>[key,aptitudeNames[key]]),...(level>=11?[['suprema','Aptidão Suprema']]:[])])+`<fieldset class="op-choice"><legend>Desarmado · até ${limit} efeitos diferentes</legend>${Array.from({length:limit},(_,i)=>select('unarmed-'+i,'Efeito '+(i+1),[['','Nenhum'],...Object.entries(effectNames)])).join('')}</fieldset><label class="op-checkbox"><input type="checkbox" name="safeStep" ${state.safeStep?'checked':''}> Passo Seguro · metade do movimento, +1 CR e +2 no acerto à distância</label><label class="op-checkbox"><input type="checkbox" name="reckless" ${state.reckless?'checked':''}> Lunático · −5 no acerto e +10 no dano</label><p>Os bônus armados exigem uma arma do tipo correspondente equipada. Troque a aptidão livremente; apenas uma fica ativa. Postura Defensiva: na Suprema, equipe duas armas do tipo escolhido; desarmado, o efeito concede +2 de CR.</p>`;
 }else if(action==='potential')content=select('target','Alvo',targetChoices)+select('mode','Efeito',[['damage','+1d8 ao receber dano · mesmo tipo'],['incoming','Ataques comuns recebidos têm vantagem'],['outgoing','Ataques comuns do alvo têm desvantagem']])+select('amount','Origem do Potencializador',[[1,'Acerto normal · gastar 1 PO'],[0,'Acerto crítico · sem custo']])+'<p>Em ambos os casos, Constituição evita Atordoado. A duração termina no próximo turno do Guerrilheiro.</p>';
 else if(action==='spend-order')content='<label>Pontos de Ordem a gastar<input name="amount" type="number" min="1" step="1" value="1" required></label>';
 else if(action==='order-recover')content=select('target','Aliado que cumpriu a ordem',targetChoices)+select('mode','Recuperação em vez de receber PO',[['power','2d10 PP'],['vitality','5d10 PV']]);
 else if(action==='support')content=select('target','Receber dados',targetChoices)+'<p>Use a auxiliar uma vez para pagar os PP; distribua depois os dados aos alvos. Cada alvo gasta os dados pelo painel Guerrilheiro.</p>';
 else if(action==='galaxy')content='<p>Selecione os aliados que ouvem você a até 15 m. Sua ficha também receberá a recuperação.</p>'+targets.filter(target=>target!==actor).map(target=>`<label class="op-checkbox"><input type="checkbox" name="recipient" value="${esc(target.uuid)}"> ${esc(target.name)}</label>`).join('');
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:580},window:{title:entries.find(entry=>entry.id===action).name},content,render:(_e,app)=>{if(action!=='aptitude')return;const f=app.element.querySelector('form').elements,state=guerrilheiroState(actor);f.aptitude.value=state.aptitude??'';for(let i=0;i<(state.unarmed??[]).length;i++)if(f.namedItem('unarmed-'+i))f.namedItem('unarmed-'+i).value=state.unarmed[i];},ok:{label:action==='aptitude'?'Salvar aptidão':'Aplicar',callback:(_e,_b,app)=>{const form=app.element.querySelector('form'),f=form.elements;return performGuerrilheiro(actor,action,{aptitude:f.aptitude?.value??'',unarmed:[...form.querySelectorAll('select[name^="unarmed-"]')].map(field=>field.value).filter(Boolean),safeStep:f.safeStep?.checked??false,reckless:f.reckless?.checked??false,targetUUID:f.target?.value??null,targets:[...form.querySelectorAll('[name=recipient]:checked')].map(field=>field.value),mode:action==='support'?support:f.mode?.value??'damage',amount:Number(f.amount?.value??1)});}}});
}
export function guerrilheiroActivityFields(item){
 const level=guerrilheiroLevel(item.actor.system);if(!level)return '';
 const special=item.type==='technique'?Object.entries(specialNames).filter(([key])=>item.actor.items.some(entry=>entry.system.identifier==='guerrilheiro-special-'+key)):[];
 return special.length?`<fieldset class="op-choice"><legend>Especialista em Combate</legend>${[0,1].map(i=>select('guerrilheiroSpecial'+i,'Efeito '+(i+1),[['','Nenhum'],...special])).join('')}<p>Dois efeitos juntos gastam um dos três usos por descanso curto ou longo. Otimizada: até grau 4; a primeira é gratuita, as seguintes causam exaustão. Veloz: até grau 3, +metade do grau em PP.</p></fieldset>`:item.type==='weapon'&&activeAptitude(item.actor,item).includes('transposicao')?'<label class="op-checkbox"><input name="guerrilheiroTransposition" type="checkbox"> Transposição · arma +1 dado, sem modificador, extras ou crítico</label>':'';
}
