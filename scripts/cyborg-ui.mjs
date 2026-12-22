import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {cyborgLevel,cyborgPrimary,cyborgState,cyborgTechnology,cyborgModification,cyborgEffect,fuelPlan} from './cyborg-rules.mjs';
import {performCyborg} from './cyborg-services.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const select=(name,label,entries)=>`<label>${label}<select name="${name}">${entries.map(([key,text])=>`<option value="${esc(key)}">${esc(text)}</option>`).join('')}</select></label>`;
export function cyborgSheetContext(actor){
 const level=cyborgLevel(actor.system),proto=actor.getFlag('oprpg-native','cyborgProtoOwner');if(!level&&!proto)return null;const state=cyborgState(actor),fuel=fuelPlan(state.fuel,game.time.worldTime).fuel;
 return {level,title:proto?'Proto-Body':'Ciborgue',primary:(proto?actor.getFlag('oprpg-native','cyborgProtoPrimary'):cyborgPrimary(actor.system))==='wisdom'?'Sabedoria':'Força',resourceLabel:proto?'Armas':'Combustível',fuel:proto?'Três cargas; recuperação em oito horas':fuel?(fuel.seconds/86400).toLocaleString('pt-BR',{maximumFractionDigits:1})+' dias':'Abastecer pelo inventário',virtual:state.virtual?`${state.virtual.value} / ${state.virtual.max} PVV`:null};
}
export async function cyborgDialog(actor){
 if(actor.getFlag('oprpg-native','cyborgProtoOwner')){
  const action=await navigationDialog('Proto-Body',[{id:'sync',name:'Sincronizar atributos, perícias e proficiência do criador'},{id:'attach',name:'Registrar início de oito horas anexado ao criador'},{id:'recover',name:'Concluir oito horas · reparar e recuperar as três cargas'}]);if(!action)return;
  const {synchronizeCyborgRobot,attachCyborgRobot,recoverCyborgRobot}=await import('./cyborg-robot.mjs');if(action==='attach')return attachCyborgRobot(actor);if(action==='recover')return recoverCyborgRobot(actor);return synchronizeCyborgRobot(await fromUuid(actor.getFlag('oprpg-native','cyborgProtoOwner')),actor);
 }
 const level=cyborgLevel(actor.system),state=cyborgState(actor),entries=[{id:'refuel',name:'Abastecer · unidades de 10 L / dez dias'},{id:'encounter',name:'Novo encontro manual · PVV e protocolos'}];
 if(cyborgTechnology(actor,'giga-arm'))entries.push({id:'giga',name:cyborgEffect(actor,'giga')?'Recolher Giga-Arm':'Ativar Giga-Arm'},{id:'absorb',name:'Giga-Defense · consumir absorção'},{id:'grab',name:'Giga-Grabber · agarrar em vez de causar dano'},{id:'release',name:'Soltar criatura do Giga-Grabber'},{id:'throw',name:'Giga-Throw · rolar dano Contundente de colisão'});
 if(cyborgTechnology(actor,'mega-head'))entries.push({id:'forensic',name:'Visão Forense · teste visual com expertise'});
 if(cyborgTechnology(actor,'proto-body'))entries.push({id:'robot',name:'Proto-Body · criar ou abrir robô'});
 for(const [id,key,name] of [['mind','mente-artificial','Mente Artificial · remover condições mentais'],['legs','pernas-adaptaveis','Pernas Adaptáveis · escolher modo'],['vision','visao-adaptavel','Alternar Visão Adaptável'],['hologram','holograma','Alternar Holograma · sentidos na projeção'],['death','morte-forjada','Alternar Morte Forjada'],['reduction','dureza-reforcada','Dureza Reforçada · rolar redução à distância']])if(cyborgModification(actor,key))entries.push({id,name});
 if(cyborgModification(actor,'autodestruicao'))entries.push({id:state.destructAt!==undefined?'cancel':'self-destruct',name:state.destructAt!==undefined?'Cancelar Autodestruição':'Iniciar Autodestruição · 30 segundos'});
 if(cyborgModification(actor,'farol-especial'))entries.push({id:'flash',name:'Farol Especial · clarão / salvaguarda de Constituição'});
 if(level>=5)entries.push({id:'repair',name:'Reparos de Emergência · 5d10 + nível e remover um efeito'});
 if(level>=6)entries.push({id:'assimilate',name:'Arma Assimilada · trocar modelo ou elemento'});
 if(level>=7)entries.push({id:'power',name:'Tecnologia Avançada · recuperar metade dos PP'});
 if(level>=11)entries.push({id:'overclock',name:'Overclock · cinco minutos'});
 if(level>=14)entries.push({id:state.virtual?'end-virtual':'virtual',name:state.virtual?'Encerrar PVV e liberar cura adiada':'PV Virtuais · metade dos PV máximos / três minutos'});
 if(state.virtual?.mode==='pilot')entries.push({id:'virtual-power',name:'Consumir PVV como PP · valor adicional manual'});
 if(level>=15)entries.push({id:'protocols',name:'Protocolos · escolher dois para o encontro'});
 if(level>=19&&!state.virtual)entries.push({id:'pilot',name:'Piloto Automático · 200 PVV / cinco minutos'});
 const action=await navigationDialog('Ciborgue',entries,'<p>Os gatilhos e o posicionamento ficam com a mesa. Os controles aplicam custos, recursos e bônus. Configure Análise Certa e Arma Assimilada uma vez nas opções do item.</p>');if(!action)return;
 if(action==='robot'){const {createCyborgRobot}=await import('./cyborg-robot.mjs');const robot=await createCyborgRobot(actor);return robot.sheet.render({force:true});}
 if(action==='assimilate'){const {assimilateCyborgWeapon}=await import('./cyborg-robot.mjs'),{CATALOG}=await import('./catalog.mjs');const weapons=CATALOG.filter(i=>i.type==='weapon'&&!i.system.tags?.some(t=>t.startsWith('style:')));return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Arma Assimilada · escolha refeita ao ganhar nível'},content:select('weapon','Modelo',weapons.map(i=>[i.id,i.name]))+select('element','Elemento',[['lightning','Elétrico'],['energy','Energia'],['fire','Fogo'],['cold','Frio'],['thunder','Trovejante']]),ok:{label:'Salvar arma corporal',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return assimilateCyborgWeapon(actor,f.weapon.value,f.element.value);}}});}
 let content='';
 if(['refuel','absorb','virtual-power'].includes(action))content=`<label>${action==='refuel'?'Unidades de 10 L':action==='absorb'?'Dano absorvido':'PVV a gastar'}<input type="number" name="amount" min="1" step="1" value="1" required></label>`;
 if(action==='legs')content=select('mode','Configuração',[['tank','Tanque · ignora terreno difícil'],['climb','Escalada igual ao deslocamento'],['extend','Pernas estendidas · até 3 m']]);
 if(action==='forensic')content=select('mode','Teste visual',[['perception','Percepção'],['investigation','Investigação']]);
 if(['grab','release','flash'].includes(action))content=select('target','Alvo',game.actors.filter(a=>a.isOwner&&a.type!=='ship').map(a=>[a.uuid,a.name]));
 if(action==='repair')content=select('effectId','Remover um efeito negativo',[['','Apenas curar / remover condição manualmente'],...actor.effects.filter(e=>!e.disabled).map(e=>[e.id,e.name])]);
 if(action==='protocols')content=[0,1].map(i=>select('protocol'+i,'Protocolo '+(i+1),[['offensive','Ofensivo · +3 acerto, +5 dano'],['defensive','Defensivo · redução igual ao nível'],['tactical','Tático · ação bônus sem dano adicional'],['efficiency','Eficiência · metade das técnicas sem PP']])).join('')+'<p>Eficiência: a mesa resolve a chance. Nas opções da técnica, marque o uso gratuito quando ele ocorrer.</p>';
 if(!content)return performCyborg(actor,action);
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:540},window:{title:entries.find(e=>e.id===action).name},content,ok:{label:'Aplicar',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return performCyborg(actor,action,{amount:Number(f.amount?.value??1),mode:f.mode?.value??'',effectId:f.effectId?.value??'',targetUUID:f.target?.value??null,protocols:[f.protocol0?.value,f.protocol1?.value].filter(Boolean)});}}});
}
export function cyborgActivityFields(item){
 const actor=item.actor,level=cyborgLevel(actor.system);if(!level)return '';let fields='';
 if(item.type==='weapon'&&cyborgTechnology(actor,'mega-head'))fields+='<label class="op-checkbox"><input type="checkbox" name="cyborgCertain"> Análise Certa · acerto automático / gasta um dos três usos</label>';
 if(item.type==='technique'&&level>=6)fields+='<label class="op-checkbox"><input type="checkbox" name="cyborgAssimilated"> Executar com Arma Assimilada · +Proficiência ao acerto, sem munição</label><label class="op-checkbox"><input type="checkbox" name="cyborgWisdom"> Arma Assimilada · usar Sabedoria no acerto (a CD mantém o primário do estilo)</label>';
 if(item.type==='technique'&&cyborgState(actor).protocols?.includes('efficiency'))fields+='<label class="op-checkbox"><input type="checkbox" name="cyborgFreePower"> Eficiência · este uso não custa PP</label>';
 return fields?'<fieldset class="op-choice"><legend>Ciborgue</legend>'+fields+'</fieldset>':'';
}
const fieldOf=(fields,name)=>fields?.namedItem?.(name)??fields?.[name]??null;
const hasAssimilatedWeapon=actor=>Boolean(actor?.items?.some?.(entry=>entry.flags?.['oprpg-native']?.cyborgAssimilated));
export function hasCyborgTechniqueModifications(item,_selected=null){
 const actor=item?.actor,level=cyborgLevel(actor?.system);
 if(!actor||!level||item?.type!=='technique')return false;
 const canAssimilate=level>=6&&hasAssimilatedWeapon(actor);
 const canEfficiency=Boolean(cyborgState(actor).protocols?.includes('efficiency'));
 return canAssimilate||canEfficiency;
}
export function cyborgTechniqueModFields(item,selected=null,options={}){
 if(!hasCyborgTechniqueModifications(item,selected))return '';
 const actor=item.actor,level=cyborgLevel(actor.system),saved=options?.cyborg??{};
 const parts=[];
 if(level>=6&&hasAssimilatedWeapon(actor)){
  parts.push(`<label class="op-checkbox"><input type="checkbox" name="cyborgAssimilated"${saved.assimilated?' checked':''}> Executar com Arma Assimilada · +Proficiência ao acerto, sem munição</label>`);
  parts.push(`<label class="op-checkbox"><input type="checkbox" name="cyborgWisdom"${saved.wisdom?' checked':''}> Arma Assimilada · usar Sabedoria no acerto (CD mantém o primário)</label>`);
 }
 if(cyborgState(actor).protocols?.includes('efficiency')){
  parts.push(`<label class="op-checkbox"><input type="checkbox" name="cyborgFreePower"${saved.freePower?' checked':''}> Eficiência · este uso não custa PP</label>`);
 }
 return parts.length?`<fieldset class="op-choice op-tech-mod-group" data-op-tech-mod="cyborg"><legend>Ciborgue</legend>${parts.join('')}</fieldset>`:'';
}
export function readCyborgTechniqueMod(fields,fallback={}){
 const a=fieldOf(fields,'cyborgAssimilated');
 const w=fieldOf(fields,'cyborgWisdom');
 const f=fieldOf(fields,'cyborgFreePower');
 return {
  ...fallback,
  assimilated:a?Boolean(a.checked):Boolean(fallback?.assimilated),
  wisdom:w?Boolean(w.checked):Boolean(fallback?.wisdom),
  freePower:f?Boolean(f.checked):Boolean(fallback?.freePower)
 };
}
