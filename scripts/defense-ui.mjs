import {activationPlan,combatContext} from './combat-rules.mjs';
import {defenseFeature,defenseStyle,parryEffect} from './defense.mjs';
import {hasIndividuality} from './individuality-rules.mjs';
import {classEffectRules} from './class-effects.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {CATALOG} from './catalog.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {actorCommand} from './services.mjs';
import {timedBoundary,lifecycleOf} from './lifecycle.mjs';
import {atiradorHasGunFuDefense,hasAtiradorPath} from './atirador-rules.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
export function setDefenseParry(actor,{free=false,end=false}={}){
 return actorCommand(actor,async()=>{
  if(!actor.isOwner||!defenseFeature(actor,'defesa-ofensiva'))throw new Error('Aparar exige uma ficha controlável com Defesa Ofensiva ativa.');
  const existing=parryEffect(actor);if(end){if(existing)await existing.delete();return;}
  if(existing)return;
  const resources=actor.system.resources.map(row=>({...row})),id='basic-defense:aparar';
  if(free){
   if(actor.system.progression.level<7)throw new Error('Aparar Aprimorado é recebido no nível 7.');
   let reserve=resources.find(row=>row.id===id);
   if(!reserve){reserve={id,name:'Aparar Aprimorado',value:3,max:3,recovery:'shortOrLong',source:'Defesa Ofensiva'};resources.push(reserve);}
   if(reserve.value<1)throw new Error('Aparar Aprimorado está sem usos. Recupera após descanso curto ou longo.');
   reserve.value--;
  }
  const context=combatContext(game.combat,actor),round=game.combat?.started?game.combat.id+':'+game.combat.round:null;
  if(free&&round&&actor.getFlag('oprpg-native','basicParryRound')===round)throw new Error('Aparar Aprimorado já foi usado nesta rodada.');
  const budget=activationPlan(actor.system.combat.state,{context,category:'feature',activation:free?'other':'reaction'});
  const [effect]=await actor.createEmbeddedDocuments('ActiveEffect',[{name:'Aparar · Defesa Ofensiva',img:'icons/svg/shield.svg',system:{changes:[]},flags:{'oprpg-native':{basicDefense:'parry'}}}]);
  const life=lifecycleOf(actor);life.timers=[...(life.timers??[]),{...(timedBoundary(game.combat,actor,{point:'start'})??{time:game.time.worldTime+6}),effectId:effect.id}];
  try{await actor.update({'system.combat.state':budget.state,...(free&&round?{'flags.oprpg-native.basicParryRound':round}:{}),'flags.oprpg-native.lifecycle':life,...(free?{'system.resources':resources}:{})});}
  catch(error){await effect.delete();throw error;}
 });
}
export async function configureDefense(actor){
 if(!actor.isOwner)throw new Error('Sem permissão para configurar a CR.');
 const defense=actor.system.defense,profile=defense.breakdown,style=defenseStyle(actor),muscle=hasIndividuality(actor,'armadura-de-musculos')&&actor.items.find(item=>item.system.identifier==='armadura-de-musculos');
 const replacement=muscle&&classEffectRules(muscle).find(rule=>rule.kind==='defenseAttributeReplacement'&&rule.amount>0);
 const weapons=[...new Set([...CATALOG,...actor.items].filter(item=>item.type==='weapon').map(item=>item.system.identifier||item.name))].sort();
 const favoriteValue=CATALOG.find(item=>item.type==='weapon'&&(item.name===style.favorite||item.system.identifier===style.favorite))?.system.identifier??style.favorite;
 if(favoriteValue&&!weapons.includes(favoriteValue))weapons.unshift(favoriteValue);
 const choices={auto:'Automático · maior CR das HB disponíveis',normal:'Padrão · 10 + Destreza',...(defenseFeature(actor,'corpo-de-guerreiro')?{warrior:'Corpo de Guerreiro'}:(atiradorHasGunFuDefense(actor)||hasAtiradorPath(actor,'duelista'))?{warrior:'Gun-Fu · Corpo de Guerreiro (Defesa Aprimorada)'}:{}),...(defenseFeature(actor,'defesa-ofensiva')?{offensive:'Defesa Ofensiva'}:{}),manual:'CR manual · sem atributos automáticos'};
 const select=(map,value)=>Object.entries(map).map(([key,label])=>`<option value="${esc(key)}" ${key===value?'selected':''}>${esc(label)}</option>`).join('');
 const parry=Boolean(parryEffect(actor)),reserve=actor.system.resources.find(row=>row.id==='basic-defense:aparar');
 const buttons=defenseFeature(actor,'defesa-ofensiva')?(parry?[{action:'endParry',label:'Encerrar Aparar',callback:async()=>{await setDefenseParry(actor,{end:true});return null;}}]:[{action:'parry',label:'Aparar · reação',callback:async()=>{await setDefenseParry(actor);return null;}},...(actor.system.progression.level>=7?[{action:'freeParry',label:`Aparar Aprimorado · ${reserve?.value??3}/3`,callback:async()=>{await setDefenseParry(actor,{free:true});return null;}}]:[])]):[];
 return nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:620},window:{title:'Classe de Resistência'},buttons,content:`<p><strong>CR ${defense.rating}</strong> · ${esc(profile.formula)}</p>${profile.notes.map(note=>`<p class="op-hint">${esc(note)}</p>`).join('')}<fieldset class="op-choice"><legend>Cálculo da defesa</legend><label>Defesa utilizada<select name="calculation">${select(choices,defense.calculation)}</select></label><label>CR manual<input name="manual" type="number" step="1" value="${actor._source.system.defense.rating}" required></label><p class="op-hint">O valor manual só é usado em “CR manual”. Pele de Aço e efeitos de CR final continuam seguindo suas próprias regras.</p></fieldset><fieldset class="op-choice"><legend>${esc(style.name)} · escolhas do 1º nível</legend><label>Atributo primário<select name="primary">${select({'':'Selecione',...ATTRIBUTES},style.primary)}</select></label><label>Arma Favorita<select name="favorite">${select({'':'Selecione',Corporal:'Corporal',...Object.fromEntries(weapons.map(key=>[key,CATALOG.find(item=>item.type==='weapon'&&item.system.identifier===key)?.name??key]))},favoriteValue)}</select></label><label class="op-checkbox"><input type="checkbox" name="protected" ${defense.protected?'checked':''}> Usando armadura ou proteção · desativa a Defesa Aprimorada</label><p class="op-hint">Armas equipadas são reconhecidas pelo inventário. O escudo de ferro também conta como proteção.</p></fieldset>${muscle?`<fieldset class="op-choice"><legend>Armadura de Músculos</legend><label>Substituir um modificador por Força<select name="muscle">${select({'':'Não substituir',...Object.fromEntries(Object.entries(ATTRIBUTES).filter(([key])=>key!=='strength').map(([key,label])=>[key,label+' → Força']))},replacement?.key??'')}</select></label><p class="op-hint">Só substitui um atributo presente no cálculo. Se Força já estiver incluída, não é somada novamente. Os limites da parcela substituída são mantidos.</p></fieldset>`:''}<p class="op-hint">Aparar troca metade da Proficiência pela Proficiência inteira até o início do próximo turno. Fora de combate, dura 6 segundos. Aparar Aprimorado não usa reação, uma vez por rodada, até 3 usos por descanso curto ou longo.</p>`,validate:async result=>{
  if(!Object.hasOwn(choices,result.calculation)||result.primary&&!Object.hasOwn(ATTRIBUTES,result.primary)||!Number.isInteger(result.rating))throw new Error('Confira o cálculo, o atributo e a CR manual.');
  await actorCommand(actor,async()=>{
   if(muscle)for(const effect of muscle.effects){const data=effect.getFlag('oprpg-native','classAutomation');if(data?.identifier==='armadura-de-musculos')await effect.update({'flags.oprpg-native.classAutomation':{...data,rules:data.rules.map(rule=>rule.kind==='defenseAttributeReplacement'?{...rule,key:result.muscle||'dexterity',amount:result.muscle?1:0}:rule)}});}
   await actor.update({'system.defense.calculation':result.calculation,'system.defense.rating':result.calculation==='manual'?result.rating:10,'system.defense.primary':result.primary,'system.defense.favorite':result.favorite,'system.defense.protected':result.protected,...(muscle?{'flags.oprpg-native.individualities.armorAttribute':result.muscle}:{})});
  });
 },ok:{label:'Salvar cálculo',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {calculation:f.calculation.value,rating:Number(f.manual.value),primary:f.primary.value,favorite:f.favorite.value,protected:f.protected.checked,muscle:f.muscle?.value??''};}}});
}
