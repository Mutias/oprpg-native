import {individualitiesDialog} from './individuality-ui.mjs';
import {professionBenefit} from './profession-services.mjs';
import {hasIndividuality,individualityMetadata} from './individuality-rules.mjs';
import {removeIndividualityItem} from './individuality-services.mjs';
import {SPECIALIZATIONS} from './rokushiki-rules.mjs';
import {effectNames} from './guerrilheiro-rules.mjs';
import {bookDescription} from './book-descriptions.mjs';
import {contentArtwork} from './content-art.mjs';
import {nativePrompt} from './dialog-ui.mjs';
import {contentLibrary,contentReference} from './content-library.mjs';
import {choiceCards} from './classic-dialogs.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {SKILLS,DAMAGE_TYPES} from './engine.mjs';
import {speciesFamilies,levelOptions} from './selection-options.mjs';
import {displayStyleName,levelSteps,levelPlan,trainingQuote,primaryStyle,dependentChoices,validateChoices,automaticChoices,advancementMode,advancementModes,isAttributeIncrease,usedBasicReplacements,filterAvailableSkillOptions} from './advancement.mjs';
import {basicHitDie} from './basic-rules.mjs';
import {promptPendingRuleBreaker} from './basic-services.mjs';
import {availableTrainingPoints} from './training-sources.mjs';
import {CATALOG,resolveContent,advanceStyle,applyOrigin,learnTraining,synchronizeCulturalPoints,removeOrigin,removeTraining,registerExistingStyles,resolvePendingAdvancement,revertLevelQuote,revertLastLevel} from './progression-services.mjs';
import {SPECIES_SIZES,SPECIES_RARES,RACIAL_BENEFITS,SPECIES_DIFFICULTIES,speciesSteps,speciesSelection,speciesBaseStats,mixedBenefitOptions,speciesFamily} from './species-rules.mjs';
import {composeMixedSpecies} from './species-specials.mjs';
import {ZOAN_TRAITS} from './zoan-traits.mjs';
import {consumedFruits} from './fruit-rules.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const stages=current=>`<ol class="op-flow-steps" aria-label="Etapas da origem">${['Raça','Variante','Benefícios'].map((label,index)=>`<li class="${index===current?'current':''}" ${index===current?'aria-current="step"':''}>${index+1} · ${label}</li>`).join('')}</ol>`;
const prompt=options=>nativePrompt({...options,classes:['oprpg-native','op-dialog','op-flow'],position:{width:650}});
export function availableContent(type) {
 return contentLibrary(type).filter(item=>type!=='style'||item.system.identifier!=='espadachim').map(item=>({uuid:item.uuid,name:item.name,identifier:item.system.identifier,family:item.system.family,source:item.system.source,homebrew:item.system.origin==='homebrew'||item.system.tags?.includes('homebrew'),img:contentArtwork(item),description:item.system.description,previewHTML:item.system.origin==='official'?bookDescription(item)?.summaryHTML:(item.system.summaryHTML||null)}));
}
function choiceLabel(key){if(!key.startsWith('Guerrilheiro · ')&&!key.startsWith('Ciborgue · ')&&!key.startsWith('Rokushiki · '))return key;const value=key.split(': ').at(-1),name=key.startsWith('Rokushiki · trocar: ')?value.split(' > ').map(k=>SPECIALIZATIONS[k]).join(' → '):SPECIALIZATIONS[value]??ATTRIBUTES[value]??effectNames[value]??DAMAGE_TYPES[value]??({flying:'Voo',swimming:'Natação',climbing:'Escalada'})[value]??ZOAN_TRAITS.find(trait=>trait.id===value)?.name??contentLibrary('weapon').find(item=>item.system.identifier===value)?.name;return name?key.slice(0,key.lastIndexOf(': ')+2)+name:key;}
const optionLabel=(step,key)=>['attribute','save'].includes(step.kind)?ATTRIBUTES[key]:['skill','skillMultiplier'].includes(step.kind)?SKILLS[key]?.label:contentReference(key)?.name||choiceLabel(key);
function choiceMarkup(steps,{system=null}={}) {
 return steps.map(step=>{
  if(system&&['attribute','skill','skillMultiplier'].includes(step.kind))return `<fieldset class="op-choice"><legend>${esc(step.label)}</legend><label>Como receber este benefício<select data-attribute-mode data-step="${esc(step.id)}"><option value="attributes">${step.kind==='attribute'?'Distribuir '+step.count*step.amount+' ponto(s) agora':'Escolher perícias agora'}</option><option value="pending" selected>Escolher depois</option>${isAttributeIncrease(step)&&usedBasicReplacements(system)<2?'<option value="hb">Escolher uma HB em vez do AVA</option>':''}</select></label>${isAttributeIncrease(step)?`<p class="op-hint">Trocas de AVA por HB: ${usedBasicReplacements(system)} / 2 utilizadas.</p>`:''}<div data-attribute-choices="${esc(step.id)}"><p>Esta escolha pode ficar pendente. Abra Progressão e origens para concluí-la depois.</p></div></fieldset>`;
  const fixed=automaticChoices(step);
  return `<fieldset class="op-choice"><legend>${esc(step.label)}</legend>${fixed?`<p class="op-hint">Ganho automático</p><ul>${fixed.map(key=>`<li>${esc(optionLabel(step,key))}${step.kind==='attribute'?` +${step.amount}`:''}</li>`).join('')}</ul>`:`<p class="op-hint">${step.count} escolha(s)${step.allowRepeat?' · Pode repetir a opção':''}${step.kind==='attribute'?` · Limite ${step.cap}`:''}</p>${step.options.length?Array.from({length:step.count},(_,slot)=>`<label>Escolha ${slot+1}<select name="choice-${esc(step.id)}-${slot}" ${step.kind==='skill'?`data-op-skill-select="true" data-op-allow-repeat="${Boolean(step.allowRepeat)}"`:''} required><option value="">Selecione</option>${step.options.map(key=>`<option value="${esc(key)}">${esc(optionLabel(step,key))}</option>`).join('')}</select></label>`).join(''):'<p>Nenhuma opção disponível para este benefício. Confira as escolhas anteriores.</p>'}`}</fieldset>`;
 }).join('');
}
export function bindSkillDeduplication(root,system=null){
 if(!root)return;
 const sync=()=>{
  const selects=[...root.querySelectorAll('select[data-op-skill-select]')].filter(s=>!s.disabled);
  for(const select of selects){
   if(!select._opSkillPool){
    select._opSkillPool=[...select.options].filter(opt=>opt.value).map(opt=>({value:opt.value,label:opt.textContent}));
   }
  }
  for(const select of selects){
   if(select.dataset.opAllowRepeat==='true')continue;
   const siblingSelected=new Set(selects.filter(other=>other!==select&&other.value).map(other=>other.value));
   const currentVal=select.value;
   const validPool=select._opSkillPool.filter(opt=>{
    if(system?.skills?.[opt.value]?.proficient)return false;
    return !siblingSelected.has(opt.value)||opt.value===currentVal;
   });
   const nextVal=currentVal&&validPool.some(opt=>opt.value===currentVal)?currentVal:'';
   select.innerHTML=`<option value="">Selecione</option>${validPool.map(opt=>`<option value="${esc(opt.value)}" ${opt.value===nextVal?'selected':''}>${esc(opt.label)}</option>`).join('')}`;
   select.value=nextVal;
  }
 };
 if(!root._opSkillDedupBound){
  root._opSkillDedupBound=true;
  root.addEventListener('change',event=>{if(event.target?.matches?.('select[data-op-skill-select]'))sync();});
 }
 sync();
 return sync;
}
function readChoices(form,steps) {
 return Object.fromEntries(steps.map(step=>[step.id,automaticChoices(step)??Array.from({length:step.count},(_,slot)=>form.elements.namedItem(`choice-${step.id}-${slot}`)?.value??'')]));
}
const readAttributeModes=root=>Object.fromEntries([...root.querySelectorAll('[data-attribute-mode]')].map(select=>[select.dataset.step,select.value]));
function bindAttributeModes(root,steps,system){
 for(const select of root.querySelectorAll('[data-attribute-mode]')){const update=()=>{
  const step=steps.find(step=>step.id===select.dataset.step),chosen=advancementMode(system,step,select.value),area=[...root.querySelectorAll('[data-attribute-choices]')].find(area=>area.dataset.attributeChoices===step.id);
  area.innerHTML=chosen?choiceMarkup([chosen]):`<p>${step.count*step.amount} escolha(s) ficarão pendentes. Abra Progressão → Resolver escolhas pendentes quando quiser utilizá-los.</p>`;
  bindSkillDeduplication(root,system);
 };select.addEventListener('change',update);update();}
 bindSkillDeduplication(root,system);
}
export async function chooseOrigin(actor,type='species',selected=null) {
 const uuid=selected||await (type==='species'?speciesPicker():contentPicker(type,'Escolher antecedente'));if(!uuid)return;
 const item=await resolveContent(uuid);
 const options=type==='species'?await speciesSetup(item):{};if(!options)return;
 const steps=type==='species'?speciesSteps(item,options):item.system.advancements??[];
 const choice=await prompt({window:{title:item.name},render:(_e,app)=>bindAttributeModes(app.element,steps,actor.system),validate:result=>validateChoices(advancementModes(actor.system,steps,result.attributeModes).steps,result.choices,actor.system),content:`${type==='species'?stages(2):''}<p class="op-hint">${esc(item.system.source)}</p>${type==='species'?`<div class="op-flow-summary"><span>PV base <b>${item.system.baseHP}</b></span><span>Deslocamento <b>${item.system.movement} m</b></span></div>`:''}${choiceMarkup(steps,{system:actor.system})}<p class="op-hint">Os aumentos permanentes são incorporados diretamente aos atributos; a origem mantém seu histórico. Traços situacionais devem ser conferidos na fonte.</p>`,ok:{label:'Aplicar escolhas',callback:(_event,_button,app)=>{const attributeModes=readAttributeModes(app.element);return {attributeModes,choices:readChoices(app.element.querySelector("form"),advancementModes(actor.system,steps,attributeModes).steps)};}}});
 if(choice)await applyOrigin(actor,item,choice.choices,{...options,attributeModes:choice.attributeModes});
}
async function speciesSetup(item){
 const data=item.system,benefits=data.speciesBenefits??[],gm=game.user.isGM;
 const options=(values,label,empty=false)=>`${empty?'<option value="">Nenhum</option>':''}${values.map(([id,name])=>`<option value="${esc(id)}">${esc(name)}</option>`).join('')}`;
 const trait=(category,index)=>`<label>${category==='common'?'Traço comum':'Traço específico'} ${index+1}<select name="${category}-${index}">${options(ZOAN_TRAITS.filter(trait=>trait.category===category).map(trait=>[trait.id,trait.name]),'',true)}</select></label>`;
 const rare=!data.identifier.startsWith('mestico-')?`<fieldset class="op-choice"><legend>Variação rara · p.32</legend><label>Variação<select name="rare" ${gm?'':'disabled'}>${options([['','Nenhuma'],...Object.entries(SPECIES_RARES).map(([id,entry])=>[id,entry.name])])}</select></label><label>Benefício a substituir<select name="replaced">${options([['','Nenhum'],...benefits.map(key=>[key,RACIAL_BENEFITS[key].name])])}</select></label><p>Somente o Narrador aprova. Variações raras substituem um benefício; efeitos contextuais e poderes de frutas continuam sujeitos à fonte e à configuração da mesa.</p></fieldset>`:'';
 const ancestry=data.culture==='ancestry',common=(ancestry?2:0)+(benefits.includes('corpo-marinho')?1:0);
 return prompt({window:{title:`Características · ${item.name}`},render:(_event,app)=>{const form=app.element.querySelector('form'),f=form.elements;const update=()=>{try{const sizes=speciesBaseStats(item,{rareVariation:f.rare?.value??'',replacedBenefit:f.replaced?.value??''}).sizeCategories;const old=f.size.value;f.size.innerHTML=sizes.map(key=>`<option value="${key}">${SPECIES_SIZES[key]}</option>`).join('');if(sizes.includes(old))f.size.value=old;}catch{}};f.rare?.addEventListener('change',update);f.replaced?.addEventListener('change',update);},content:`<label>Tamanho<select name="size" required>${options((data.sizeCategories??[]).map(key=>[key,SPECIES_SIZES[key]]))}</select></label>${benefits.includes('heranca-cultural')?'<label>Herança Cultural<select name="celestial"><option value="skills">Duas perícias</option><option value="observation">Uma perícia + Haki da Observação Inato (15 PA exclusivos após despertar)</option></select></label>':''}${benefits.includes('adaptacao')&&data.identifier!=='humanos-kujas'?`<label class="op-checkbox"><input type="checkbox" name="alternative" ${gm?'':'disabled'}> Regra opcional: uma perícia e nenhuma falha humana (autorização do Narrador)</label>`:''}${rare}${common||ancestry?`<fieldset class="op-choice"><legend>Ancestralidade · aprovação do Narrador</legend><p>Até dois traços comuns e um específico. Corpo Marinho permite um comum adicional. A coerência com o animal precisa ser aprovada. Traços condicionais são consultados na fonte.</p>${Array.from({length:common},(_,index)=>trait('common',index)).join('')}${ancestry?trait('specific',0)+`<label class="op-checkbox"><input type="checkbox" name="predator"> Trocar os dois traços comuns e o específico por Predador (animal carnívoro caçador)</label>`:''}<label class="op-checkbox"><input type="checkbox" name="approved" ${gm?'':'disabled'}> Narrador: confirmo a coerência dos traços e do animal</label></fieldset>`:''}`,validate:value=>speciesSelection(item,value,gm),ok:{label:'Escolher benefícios',callback:(_e,_b,app)=>{const fields=app.element.querySelector('form').elements;return {size:fields.size.value,rareVariation:fields.rare?.value??'',replacedBenefit:fields.replaced?.value??'',celestialObservation:fields.celestial?.value==='observation',alternativeHuman:fields.alternative?.checked??false,common:Array.from({length:common},(_,i)=>fields.namedItem(`common-${i}`).value).filter(Boolean),specific:ancestry?[fields.namedItem('specific-0').value].filter(Boolean):[],predator:fields.predator?.checked??false,ancestryApproved:fields.approved?.checked??false};}}});
}
async function mixedSpeciesDialog(){
 if(!game.user.isGM)throw new Error('Somente o Narrador compõe mestiços.');
 const origins=CATALOG.filter(item=>item.type==='species'),select=(name,label,entries)=>`<label>${label}<select name="${name}" required>${entries.map(([id,text])=>`<option value="${esc(id)}">${esc(text)}</option>`).join('')}</select></label>`;
 const parents=await prompt({window:{title:'Mestiço · origens'},content:select('first','Primeira origem',origins.map(item=>[item.id,item.name]))+select('second','Segunda origem',origins.map(item=>[item.id,item.name])),ok:{label:'Escolher características',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {first:origins.find(item=>item.id===f.first.value),second:origins.find(item=>item.id===f.second.value)};}}});
 if(!parents)return null;
 if(parents.first===parents.second)throw new Error('Escolha duas origens diferentes.');
 const [first,second]=mixedBenefitOptions(parents.first,parents.second),families=[...new Set([speciesFamily(parents.first.system),speciesFamily(parents.second.system)])],cultures=[...new Set([parents.first.system.culture,parents.second.system.culture])];
 const choices=await prompt({window:{title:'Mestiço · escolhas do Narrador'},content:`<p>PV e deslocamentos seguem as médias/máximos da p.27. Confirme a categoria de tamanho a partir da altura das origens, ou de um tamanho expressamente aprovado. Benefícios restritos exigem uma dificuldade adicional.</p>${select('firstBenefit','Benefício da primeira origem',first.map(key=>[key,RACIAL_BENEFITS[key].name]))}${select('secondBenefit','Benefício da segunda origem',second.map(key=>[key,RACIAL_BENEFITS[key].name]))}${select('difficulty','Dificuldade',families.map(key=>[key,SPECIES_DIFFICULTIES[key].name]))}${select('extraDifficulty','Dificuldade adicional',[['','Nenhuma'],...families.map(key=>[key,SPECIES_DIFFICULTIES[key].name])])}${select('culture','Dois Mundos',cultures.map(key=>[key,key==='cultural'?'Traços culturais (PT de Sabedoria)':'Ancestralidade (traços de animal)']))}${select('size','Tamanho confirmado',[['','Selecione'],...Object.entries(SPECIES_SIZES)])}<label class="op-checkbox"><input name="confirmed" type="checkbox" required> Confirmo as origens, altura, categoria e características.</label>`,ok:{label:'Criar origem aprovada',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return Object.fromEntries(['firstBenefit','secondBenefit','difficulty','extraDifficulty','culture','size'].map(key=>[key,f.namedItem(key).value]).concat([['traitsConfirmed',f.confirmed.checked]]));}}});
 if(!choices)return null;return (await composeMixedSpecies({...parents,...choices})).uuid;
}
export async function contentPicker(type,title) {
 const content=availableContent(type);
 return prompt({window:{title},content:`${choiceCards('content',content)}<p class="op-hint">Escolha uma opção. As referências do livro e os conteúdos da mesa aparecem nesta lista.</p>`,ok:{label:'Continuar',callback:(_event,_button,app)=>app.element.querySelector("form").elements.content.value}});
}
export async function speciesPicker(){
 const families=speciesFamilies(availableContent('species'));
 let selectedFamily='';
 while(true){
 const family=await prompt({window:{title:'Escolher raça · 1 de 2'},content:stages(0)+choiceCards('family',families.map(group=>{const lead=group.bases[0]??group.variants[0];return {id:group.id,name:group.name,img:lead?.img,source:lead?.source,homebrew:Boolean(lead?.homebrew),previewHTML:lead?.previewHTML};}),{selected:selectedFamily}),buttons:game.user.isGM?[{action:'mixed',label:'Compor mestiço',type:'button',callback:()=> '__op_mixed__'}]:[],ok:{label:'Continuar',callback:(_e,_b,app)=>app.element.querySelector('form').elements.family.value}});
 if(!family)return null;
 if(family==='__op_mixed__')return mixedSpeciesDialog();
 const group=families.find(group=>group.id===family);
 if(!group)return null;
 const variants=group.variants;
 if(!variants.length)return group.bases[0]?.uuid??null;
 selectedFamily=family;
 const variant=await prompt({window:{title:`Sub-raça · ${family} · 2 de 2`},content:`${stages(1)}<p>Raça escolhida: <strong>${esc(family)}</strong></p>${choiceCards('content',variants)}`,buttons:[{action:'back',label:'Voltar',type:'button',callback:()=> '__op_back__'}],ok:{label:'Continuar',callback:(_e,_b,app)=>app.element.querySelector('form').elements.content.value}});
 if(variant==='__op_back__')continue;
 return variant;
 }
}
export async function levelPicker(actor){
 const content=availableContent('style');
 for(const item of actor.items.filter(item=>item.type==='style'&&CATALOG.some(entry=>entry.type==='style'&&entry.system.identifier===item.system.identifier)))if(item.uuid&&!content.some(entry=>entry.uuid===item.uuid))content.unshift({...content.find(entry=>entry.identifier===item.system.identifier),uuid:item.uuid,name:displayStyleName(item.name),identifier:item.system.identifier});
 const options=levelOptions(actor.system,content,{multiStyle:game.settings.get('oprpg-native','multiStyle')});
 const existing=options.filter(option=>option.existing),fresh=options.filter(option=>!option.existing);
 const markup=entries=>entries.map(option=>`<option value="${esc(option.uuid)}">${esc(option.label)}</option>`).join('');
 return prompt({window:{title:actor.system.progression.styles.length?'Subir nível':'Escolher estilo de combate'},content:`${existing.length?`<fieldset class="op-choice"><legend>Subir um estilo atual</legend>${choiceCards('content',existing)}</fieldset>`:''}${fresh.length?`<fieldset class="op-choice"><legend>${existing.length?'Adicionar outro estilo':'Escolher estilo'}</legend>${choiceCards('content',fresh)}</fieldset>`:''}${actor.system.progression.styles.length&&!game.settings.get('oprpg-native','multiStyle')?'<p class="op-hint">Multiestilo desativado.</p>':''}`,ok:{label:'Continuar',callback:(_e,_b,app)=>app.element.querySelector('form').elements.content.value}});
}
async function dependentAdvancementDialog(actor,steps,choices){
 const dependent=dependentChoices(steps,choices);
 if(!dependent.length)return {choices:{},attributeModes:{}};
 if(dependent.every(step=>!['attribute','skill','skillMultiplier'].includes(step.kind)&&automaticChoices(step)))return {choices:readChoices(null,dependent),attributeModes:{}};
 return prompt({window:{title:'Escolhas do benefício recebido'},render:(_e,app)=>bindAttributeModes(app.element,dependent,actor.system),content:choiceMarkup(dependent,{system:actor.system}),validate:result=>validateChoices([...steps,...advancementModes(actor.system,dependent,result.attributeModes).steps],{...choices,...result.choices},actor.system),ok:{label:'Confirmar escolhas',callback:(_e,_b,app)=>{const attributeModes=readAttributeModes(app.element);return {attributeModes,choices:readChoices(app.element.querySelector('form'),advancementModes(actor.system,dependent,attributeModes).steps)};}}});
}
export function advancementPreWarning(actor, targetLevel, isFirstStyleLevel = false) {
 const first = Boolean(isFirstStyleLevel || (actor.system.progression.level <= 1 && !actor.system.progression.styles?.length));
 const next = (actor.system.progression.level ?? 1) + (actor.system.progression.styles?.length ? 1 : 0);
 const multi = Number(targetLevel) > next;
 if (!first && !multi) return null;
 return {
  first,
  multi,
  title: first ? 'Atenção antes do 1º nível' : `Evolução de múltiplos níveis (até ${targetLevel})`,
  content: `<div class="op-flow-summary"><span>Nível atual <b>${actor.system.progression.level}</b></span><span>Destino <b>${targetLevel}</b></span></div>`
   + (first ? '<p><strong>Antes de pegar o 1º nível:</strong> se você pretende escolher alguma <strong>Singularidade</strong> ou <strong>Treinamento</strong> que modifique escalonamento por nível (como Pontos de Treinamento, Pontos de Haki/Ambição, rolar mais Dados de Vida ou Despertar Prematuro), <strong>pegue esses itens antes de upar a ficha</strong>.</p>' : '')
   + '<p><strong>Ao evoluir múltiplos níveis de uma vez:</strong> caso possua <strong>Despertar Prematuro de Haki</strong> (ou outro benefício que dependa do nível exato), <strong>pare no nível correspondente e peça para o Mestre despertar seu Haki</strong> na ficha para contabilizar os Pontos de Ambição corretamente antes de continuar.</p>'
 };
}
export async function advanceDialog(actor,selectedStyle=null) {
 if(!actor.isOwner)throw new Error('Sem permissão.');
 const uuid=selectedStyle||await levelPicker(actor);if(!uuid)return;
 const style=await resolveContent(uuid),die=basicHitDie(actor.system,actor.system.training.forcedHitDie??style.system.hitDie),multiStyle=game.settings.get('oprpg-native','multiStyle'),completed=[];
 let target=null,hpMethod=actor.getFlag('oprpg-native','advancementHPMethod')??'roll',warnedPre=false;
 do{
  const plan=levelSteps(actor.system,style,{multiStyle}),firstPage=target===null,constitution=Math.max(1,actor.system.attributes.constitution.modifier);
  let result;
  if(firstPage||hpMethod==='record'||plan.steps.some(step=>['attribute','skill','skillMultiplier'].includes(step.kind)||!automaticChoices(step))){
   const read=root=>{const form=root.querySelector('form'),attributeModes=readAttributeModes(root),effective=levelSteps(actor.system,style,{multiStyle,attributeModes});return {choices:readChoices(form,effective.steps),attributeModes,target:Number(form.elements.targetLevel?.value??target),hpMethod:form.elements.hpMethod.value,hpRoll:plan.first?die:Number(form.elements.hpRoll.value)};};
   result=await prompt({window:{title:`Evoluir · ${style.name} · nível ${plan.next}${target?' de '+target:''}`},render:(_e,app)=>{bindAttributeModes(app.element,plan.steps,actor.system);const form=app.element.querySelector('form'),refresh=()=>{form.querySelector('.op-hp-record').hidden=form.elements.hpMethod.value!=='record'||plan.first;form.elements.hpRoll.required=form.elements.hpMethod.value==='record'&&!plan.first;};form.elements.hpMethod.addEventListener('change',refresh);refresh();},content:`<div class="op-flow-summary"><span>Personagem <b>${plan.next}</b></span><span>${esc(displayStyleName(style.name))} <b>${plan.styleLevel}</b></span><span>Constituição nos PV <b>+${constitution}</b></span></div>${firstPage?`${plan.next===20?'<p>Destino: nível de personagem <strong>20</strong>.</p><input type="hidden" name="targetLevel" value="20">':`<label>Evoluir até o nível de personagem<select name="targetLevel">${Array.from({length:21-plan.next},(_,i)=>plan.next+i).map(level=>`<option value="${level}">${level}</option>`).join('')}</select></label>`}<p class="op-hint">Todos os níveis serão recebidos neste estilo. Ganhos automáticos não exigem escolhas; as decisões de cada nível aparecem quando necessárias. Se cancelar no meio, os níveis já confirmados permanecem.</p>`:''}${plan.first&&style.system.initialEquipmentNote?`<p class="op-hint">${esc(style.system.initialEquipmentNote)}</p>`:''}${choiceMarkup(plan.steps,{system:actor.system})}<fieldset class="op-choice"><legend>${plan.first?'PV dos níveis seguintes':'Pontos de Vida'}</legend>${plan.first?`<p>Primeiro nível: Dado de Vida máximo (${die}).</p>`:''}<label>Método<select name="hpMethod">${[['roll','Rolar 1d'+die],['average','Média fixa: '+(Math.floor(die/2)+1)],['record','Registrar resultado já rolado']].map(([key,label])=>`<option value="${key}" ${hpMethod===key?'selected':''}>${label}</option>`).join('')}</select></label><label class="op-hp-record">Resultado já rolado<input type="number" name="hpRoll" min="1" max="${die}" value="1"></label></fieldset><p class="op-hint">A Constituição entra no cálculo total. Evoluir não cura PV nem repõe PP.</p>`,validate:value=>{if(!Number.isInteger(value.target)||value.target<plan.next||value.target>20)throw new Error('Escolha um nível de destino entre o próximo nível e 20.');validateChoices(levelSteps(actor.system,style,{multiStyle,attributeModes:value.attributeModes}).steps,value.choices,actor.system);if(value.hpMethod==='record'&&!plan.first&&(!Number.isInteger(value.hpRoll)||value.hpRoll<1||value.hpRoll>die))throw new Error('Informe um resultado válido do Dado de Vida.');},ok:{label:firstPage?'Aplicar e continuar':'Confirmar nível '+plan.next,callback:(_e,_b,app)=>read(app.element)}});
  }else result={choices:readChoices(null,plan.steps),attributeModes:{},hpMethod,hpRoll:die,target};
  if(!result){if(completed.length)ui.notifications.info(`Evolução interrompida. Os níveis confirmados foram mantidos: personagem no nível ${actor.system.progression.level}.`);return;}
  if(!warnedPre){
   const warn=advancementPreWarning(actor,result.target,plan.first);
   if(warn){
    const proceed=await foundry.applications.api.DialogV2.confirm({classes:['oprpg-native','op-dialog','op-flow'],position:{width:520},window:{title:warn.title},content:warn.content,yes:{label:'Já conferi, evoluir'},no:{label:'Voltar e conferir ficha'}});
    if(!proceed)return;
   }
   warnedPre=true;
  }
  target=result.target;hpMethod=result.hpMethod;
  const effective=levelSteps(actor.system,style,{multiStyle,attributeModes:result.attributeModes}),additional=await dependentAdvancementDialog(actor,effective.steps,result.choices);
  if(!additional){if(completed.length)ui.notifications.info(`Evolução interrompida no nível ${actor.system.progression.level}; avanços anteriores preservados.`);return;}
  Object.assign(result.choices,additional.choices);Object.assign(result.attributeModes,additional.attributeModes);
  if(!plan.first&&hpMethod==='roll'){const roll=await new Roll(hasIndividuality(actor,'corpo-vigoroso')?`2d${die}${professionBenefit(actor,'chef-meal')?'r<4':''}kh`:`1d${die}${professionBenefit(actor,'chef-meal')?'r<4':''}`).evaluate();result.hpRoll=roll.total;await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:`Avanço: ${style.name} · nível ${plan.next} · Dado de Vida`},{rollMode:game.settings.get('core','rollMode')});}
  levelPlan(actor.system,style,result.choices,{multiStyle,hpMethod,hpRoll:result.hpRoll,attributeModes:result.attributeModes});
  completed.push(await advanceStyle(actor,style,result.choices,{hpMethod,hpRoll:result.hpRoll,attributeModes:result.attributeModes,expectedLevel:plan.next}));
 }while(actor.system.progression.level<target);
 await promptPendingRuleBreaker(actor);
 const pending=actor.system.progression.receipts.reduce((sum,row)=>sum+(row.pending?.length??0),0);
 return foundry.applications.api.DialogV2.prompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:650},window:{title:'Evolução concluída'},content:`<p><strong>${esc(displayStyleName(style.name))}</strong> · personagem no nível <strong>${actor.system.progression.level}</strong>.</p><p>PV máximos: <strong>${actor.system.vitality.max}</strong>. ${pending?`${pending} escolha(s) pendente(s): Progressão → Resolver escolhas pendentes.`:''}</p>${completed.map(receipt=>`<details class="op-choice" open><summary>Nível ${receipt.level} · ganhos recebidos</summary><ul><li>Dado de Vida para PV: ${receipt.hpRoll} + Constituição</li>${receipt.benefits.map(benefit=>`<li>${esc(benefit.kind==='attribute'?(ATTRIBUTES[benefit.key]+' +'+benefit.amount):benefit.kind==='item'?(contentReference(benefit.key)?.name??benefit.key):benefit.kind==='skill'?('Perícia: '+SKILLS[benefit.key].label):benefit.kind==='save'?('Salvaguarda: '+ATTRIBUTES[benefit.key]):benefit.key)}</li>`).join('')}${receipt.pending?.map(step=>`<li>${step.count*step.amount} ponto(s) de ${esc(step.label)}: distribuição pendente</li>`).join('')??''}</ul></details>`).join('')}`,ok:{label:'Concluir',callback:()=>completed}});
}
export async function pendingAdvancementDialog(actor){
 const pending=actor.system.progression.receipts.flatMap(receipt=>(receipt.pending??[]).map(step=>({receipt,step,key:receipt.id+'|'+step.id})));
 if(!pending.length){ui.notifications.info('Nenhuma escolha pendente.');return;}
 const key=pending.length===1?pending[0].key:await prompt({window:{title:'Escolhas pendentes'},content:`<label>Qual escolha concluir<select name="pending">${pending.map(({key,receipt,step})=>`<option value="${esc(key)}">Nível ${receipt.level} · ${esc(displayStyleName(receipt.name))} · ${esc(step.label)} (${step.count*step.amount} pontos)</option>`).join('')}</select></label>`,ok:{label:'Continuar',callback:(_e,_b,app)=>app.element.querySelector('[name=pending]').value}});
 const entry=pending.find(entry=>entry.key===key);if(!entry)return;
 const {receipt,step}=entry;
 const result=await prompt({window:{title:`Distribuir pontos · nível ${receipt.level}`},render:(_e,app)=>bindAttributeModes(app.element,[step],actor.system),content:choiceMarkup([step],{system:actor.system}),validate:result=>{const chosen=advancementMode(actor.system,step,result.mode);if(chosen)validateChoices([chosen],result.choices,actor.system);},ok:{label:'Aplicar escolha',callback:(_e,_b,app)=>{const mode=readAttributeModes(app.element)[step.id],chosen=advancementMode(actor.system,step,mode);return {mode,choices:chosen?readChoices(app.element.querySelector('form'),[chosen]):{}};}}});
 if(!result||result.mode==='pending')return;
 const chosen=advancementMode(actor.system,step,result.mode),additional=await dependentAdvancementDialog(actor,[chosen],result.choices);if(!additional)return;
 return resolvePendingAdvancement(actor,receipt.id,step.id,{...result.choices,...additional.choices},{mode:result.mode,attributeModes:additional.attributeModes});
}
export async function trainingDialog(actor,selected=null) {
 const uuid=selected||await contentPicker('training','Aprender treinamento');if(!uuid)return;
 const item=await resolveContent(uuid);const steps=advancementModes(actor.system,item.system.advancements??[]).steps,isGenialidade=item.system.identifier==='genialidade-inusitada',defaultAssistance=item.system.training.tutorRequired?'tutor':'none';
 const actorFruits=isGenialidade?consumedFruits(actor.system):[];
 const fruitCatLabels={logia:'Logia',paramecia:'Paramecia',zoan:'Zoan'};
 const modifiers=actor.items.filter(item=>item.system.training?.state==='learned').flatMap(item=>(item.system.training.modifiers??[]).map(rule=>`${item.name}: ${rule.target}, ${rule.cost??'custo original'} PT`));
 const options=await prompt({window:{title:item.name},render:(_e,app)=>{bindSkillDeduplication(app.element,actor.system);if(!isGenialidade)return;const root=app.element,kindEl=root.querySelector('[name="genialidadeKind"]'),gradeEl=root.querySelector('[name="genialidadeGrade"]'),originEl=root.querySelector('[name="genialidadeOrigin"]');const syncOrigin=()=>{if(!originEl)return;const isPoint=kindEl.value==='point',cur=originEl.value,list=isPoint?actorFruits.filter(fr=>fr.category==='zoan'):actorFruits;const opts=[...(!isPoint?['<option value="combat">Estilo de Combate</option>']:[]),...list.map(fr=>`<option value="fruit:${esc(fr.id)}">${esc(fr.name||fruitCatLabels[fr.category]||fr.category)} (${fruitCatLabels[fr.category]||fr.category})</option>`)];originEl.innerHTML=opts.join('')||'<option value="combat">Estilo de Combate</option>';if([...originEl.options].some(o=>o.value===cur))originEl.value=cur;};const sync=()=>{const isPoint=kindEl.value==='point',max=isPoint?5:7,costs={1:'1 PT · 5d',2:'1 PT · 5d',3:'2 PT · 10d',4:'2 PT · 10d',5:'2 PT · 10d',6:'3 PT · 15d',7:'3 PT · 15d'},cur=Math.min(max,Math.max(1,Number(gradeEl.value)||1));gradeEl.innerHTML=Array.from({length:max},(_,i)=>i+1).map(g=>`<option value="${g}" ${g===cur?'selected':''}>${g}º ${isPoint?'Point':'Grau'} (${costs[g]})</option>`).join('');syncOrigin();};kindEl?.addEventListener('change',sync);syncOrigin();},validate:options=>{if(options.creation&&actor.system.progression.level>1)throw new Error('Dispensa cultural da criação não se aplica após o primeiro nível.');validateChoices(steps,options.choices,actor.system);trainingQuote(actor.system,item,[...actor.items],options);},content:`<div class="op-flow-summary"><span>Saldo <b>${availableTrainingPoints(actor.system.training)} PT</b></span><span>Custo base <b>${item.system.training.cost} PT</b></span><span>Tempo base <b>${item.system.training.days} dias</b></span></div><p class="op-hint">${esc(item.system.source)}</p><fieldset class="op-choice"><legend>Condições do treinamento</legend><label class="op-checkbox"><input name="immediate" type="checkbox">Pular os dias e concluir agora (time skip ou ficha já treinada)</label><label>Assistência<select name="assistance"><option value="none" ${defaultAssistance==='none'?'selected':''}>Sem assistência</option><option value="tutor" ${defaultAssistance==='tutor'?'selected':''}>Tutor aprovado pelo Narrador</option>${!item.system.training.tutorRequired?'<option value="partner">Parceiro de Treino · Sem Profissão</option>':''}</select></label>${isGenialidade?`<label>O que aprender<select name="genialidadeKind"><option value="technique">Técnica de Combate / Akuma</option><option value="point">Point (Zoan)</option></select></label>${actorFruits.length?`<label>Origem<select name="genialidadeOrigin"><option value="combat">Estilo de Combate</option>${actorFruits.map(fr=>`<option value="fruit:${esc(fr.id)}">${esc(fr.name||fruitCatLabels[fr.category]||fr.category)} (${fruitCatLabels[fr.category]||fr.category})</option>`).join('')}</select></label>`:''}<label>Nível / Grau<select name="genialidadeGrade"><option value="1">1º Grau (1 PT · 5d)</option><option value="2">2º Grau (1 PT · 5d)</option><option value="3">3º Grau (2 PT · 10d)</option><option value="4">4º Grau (2 PT · 10d)</option><option value="5">5º Grau (2 PT · 10d)</option><option value="6">6º Grau (3 PT · 15d)</option><option value="7">7º Grau (3 PT · 15d)</option></select></label>`:''}${actor.system.progression.level===1?'<label class="op-checkbox"><input type="checkbox" name="creation">Traços culturais na criação: dispensar tutor e tempo</label>':''}<p class="op-hint">Parceiro de Treino exige que o ajudante não realize seus próprios treinamentos neste período.</p></fieldset>${choiceMarkup(steps)}${modifiers.length?`<details><summary>Exceções dos treinamentos aprendidos</summary><p>${modifiers.map(esc).join('<br>')}</p></details>`:''}<p class="op-hint">Cada dia exige 6 horas dedicadas, sem profissão ou batalhas. O custo final será apresentado antes da aquisição.</p>`,ok:{label:'Conferir requisitos',callback:(_e,_b,app)=>{const els=app.element.querySelector("form").elements;const originVal=String(els.genialidadeOrigin?.value??'combat');const isFruit=originVal.startsWith('fruit:');const fruitObj=isFruit?actorFruits.find(fr=>fr.id===originVal.slice(6)):null;return {choices:readChoices(app.element.querySelector("form"),steps),immediate:Boolean(els.immediate?.checked),creation:Boolean(els.creation?.checked),tutor:els.assistance.value==='tutor',partner:els.assistance.value==='partner',...(isGenialidade?{genialidadeKind:els.genialidadeKind?.value??'technique',genialidadeGrade:Number(els.genialidadeGrade?.value??1),genialidadeFamily:isFruit||els.genialidadeKind?.value==='point'?'fruit':'combat',...(fruitObj?{genialidadeFruitId:fruitObj.id,genialidadeFruitName:fruitObj.name||fruitCatLabels[fruitObj.category]||'',genialidadeFruitCategory:fruitObj.category}:{})}:{})};}}});
 if(!options)return;
 if(options.creation&&actor.system.progression.level>1)throw new Error('Dispensa cultural da criação não se aplica após o primeiro nível.');
 const quote=trainingQuote(actor.system,item,[...actor.items],options);
 const confirm=await foundry.applications.api.DialogV2.confirm({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Confirmar treinamento'},content:`<h3>${esc(item.name)}</h3><div class="op-flow-summary"><span>Custo original <b>${item.system.training.cost} PT</b></span><span>Custo final <b>${quote.cost} PT</b></span><span>Tempo final <b>${options.immediate?'Conclusão imediata':quote.days+' dias'}</b></span></div><fieldset class="op-choice"><legend>Requisitos e benefícios</legend><p>${quote.ignoreRequirements?"Requisitos dispensados pelo benefício indicado.":"Requisitos de aprendizado conferidos."} ${quote.tutorRequired?"Tutor exigido.":"Tutor não exigido."}</p></fieldset>${quote.sources.length?`<p>Benefício concedido por ${quote.sources.map(esc).join(', ')}.${quote.ignoreRequirements?' Requisitos dispensados.':''}</p>`:''}<p>Saldo após aquisição: ${availableTrainingPoints(actor.system.training)-quote.cost} PT.</p>`});
 if(confirm)await learnTraining(actor,item,options.choices,options);
}
export async function revertLevelDialog(actor){
 if(!actor?.isOwner)throw new Error('Sem permissão.');
 const quote=revertLevelQuote(actor);
 if(!quote.canRevert){
  const items=[];
  if(quote.pa.deficit>0){
   const poolNotes=[];
   if(quote.pa.commonDeficit>0)poolNotes.push(`comuns: faltam ${quote.pa.commonDeficit}`);
   if(quote.pa.additionalDeficit>0)poolNotes.push(`adicionais: faltam ${quote.pa.additionalDeficit}`);
   const extra=poolNotes.length>1||quote.pa.additionalDeficit>0?` (${poolNotes.join('; ')})`:'';
   items.push(`<li>Precisa tirar <strong>${quote.pa.deficit} ponto(s) de PA</strong> — recebeu ${quote.pa.received} PA neste nível e tem ${quote.pa.available} PA disponíveis no momento${extra}.</li>`);
  }
  if(quote.pt.deficit>0){
   items.push(`<li>Precisa tirar <strong>${quote.pt.deficit} PT</strong> — recebeu ${quote.pt.received} PT neste nível e tem ${quote.pt.available} PT disponíveis no momento.</li>`);
  }
  await foundry.applications.api.DialogV2.prompt({
   classes:['oprpg-native','op-dialog','op-flow'],
   position:{width:520},
   window:{title:'Pontos insuficientes para reverter nível'},
   content:`<div class="op-flow-summary"><span>Estilo <b>${esc(displayStyleName(quote.styleName))}</b></span><span>Nível <b>${quote.fromLevel}</b></span></div><p>Não é possível reverter este nível porque parte dos pontos recebidos já foi gasta:</p><ul>${items.join('')}</ul><p class="op-hint">Remova talentos de Haki e/ou treinamentos para liberar os pontos em falta e tente novamente.</p>`,
   ok:{label:'Entendi'}
  });
  return null;
 }
 const levelLabel=quote.fromLevel===1&&!quote.stylesAfter.length?'1 (remover estilo)':`${quote.fromLevel} → ${quote.toLevel}`;
 const details=[
  `<li>Itens/benefícios deste nível removidos: <strong>${quote.itemIds.length}</strong></li>`,
  `<li>Dado de Vida retirado dos PV: <strong>${quote.receipt.hpRoll} + Constituição</strong></li>`
 ];
 if(quote.pt.received>0)details.push(`<li>PT restituídos: <strong>−${quote.pt.received} PT</strong></li>`);
 if(quote.pa.received>0)details.push(`<li>PA restituídos: <strong>−${quote.pa.received} PA</strong></li>`);
 if(quote.startingWealthFlag&&quote.startingWealthAmount>0)details.push(`<li>Equipamento inicial restituído: <strong>−${quote.startingWealthAmount} Bellys</strong></li>`);
 const confirmed=await foundry.applications.api.DialogV2.confirm({
  classes:['oprpg-native','op-dialog','op-flow'],
  position:{width:520},
  window:{title:`Reverter ${quote.fromLevel}º nível`},
  content:`<div class="op-flow-summary"><span>Estilo <b>${esc(displayStyleName(quote.styleName))}</b></span><span>Nível <b>${levelLabel}</b></span></div><p>Todas as escolhas e ganhos registrados neste nível serão retirados da ficha:</p><ul>${details.join('')}</ul><p class="op-hint">Atributos, perícias, PV e histórico deste nível serão revertidos automaticamente.</p>`,
  yes:{label:'Reverter nível'},
  no:{label:'Cancelar'}
 });
 if(!confirmed)return null;
 await revertLastLevel(actor);
 ui.notifications.info(quote.fromLevel===1&&!quote.stylesAfter.length?`1º nível de ${displayStyleName(quote.styleName)} revertido.`:`Nível ${quote.fromLevel} revertido; personagem retornou ao nível ${quote.toLevel}.`);
 return quote;
}
function collectReversibleEntries(actor){
 const entries=[];
 for(const item of actor.items){
  if(item.type==='training'&&item.system.training?.state!=='unlearned'){
   const cost=Number(item.system.training?.paidCost)||0;
   entries.push({key:`training:${item.id}`,kind:'training',id:item.id,category:'Treinamento',name:item.name,impact:cost>0?`Devolve ${cost} PT disponíveis na ficha e remove os efeitos do treinamento.`:'Remove o treinamento e seus efeitos da ficha.'});
  }
  const meta=item.type==='personalization'&&individualityMetadata(item);
  if(meta&&!item.getFlag?.('oprpg-native','masteryGift')&&(!item.getFlag?.('oprpg-native','gmGranted')||game.user?.isGM)){
   entries.push({key:`individuality:${item.id}`,kind:'individuality',id:item.id,category:meta.kind==='flaw'?'Defeito':'Singularidade',name:item.name,impact:'Remove esta singularidade/defeito e seus efeitos da ficha.'});
  }
 }
 for(const receipt of actor.system.progression.receipts){
  if(['species','background','profession'].includes(receipt.kind)){
   const category=receipt.kind==='species'?'Raça':receipt.kind==='background'?'Antecedente':'Profissão';
   entries.push({key:`origin:${receipt.id}`,kind:'origin',id:receipt.id,category,name:receipt.name,impact:'Remove os aumentos, benefícios e itens concedidos por esta origem para substituição.'});
  }
 }
 return entries;
}
async function revertProgressionEntryDialog(actor,entry){
 if(!entry)return null;
 const confirmed=await foundry.applications.api.DialogV2.confirm({
  classes:['oprpg-native','op-dialog','op-flow'],
  position:{width:480},
  window:{title:`Reverter ${entry.category}`},
  content:`<div class="op-flow-summary"><span>Tipo <b>${esc(entry.category)}</b></span><span>Item <b>${esc(entry.name)}</b></span></div><p>${esc(entry.impact)}</p><p class="op-hint">Esta ação remove o registro e os benefícios vinculados diretamente da ficha.</p>`,
  yes:{label:'Reverter item'},
  no:{label:'Cancelar'}
 });
 if(!confirmed)return null;
 if(entry.kind==='training'){
  const item=actor.items.get(entry.id);
  if(!item)throw new Error('Treinamento não encontrado na ficha.');
  const {refunded}=await removeTraining(item);
  ui.notifications.info(refunded>0?`Treinamento ${entry.name} revertido (+${refunded} PT restituídos).`:`Treinamento ${entry.name} revertido.`);
 }else if(entry.kind==='individuality'){
  await removeIndividualityItem(actor,entry.id);
  ui.notifications.info(`${entry.category} ${entry.name} revertida da ficha.`);
 }else if(entry.kind==='origin'){
  await removeOrigin(actor,entry.id);
  ui.notifications.info(`${entry.category} ${entry.name} removida da ficha.`);
 }
 return entry;
}
export async function progressionDialog(actor) {
 const latestLevel=actor.system.progression.receipts.filter(receipt=>receipt.kind==='level').reduce((best,row)=>!best||row.level>=best.level?row:best,null);
 const styles=actor.system.progression.styles;
 const primary=primaryStyle(actor.system);
 const pt=availableTrainingPoints(actor.system.training);
 const pending=actor.system.progression.receipts.reduce((sum,receipt)=>sum+(receipt.pending??[]).reduce((points,step)=>points+step.count*step.amount,0),0);
 const reversibleEntries=collectReversibleEntries(actor);
 const receiptsList=actor.system.progression.receipts;
 const individualityCount=actor.items.filter(item=>item.type==='personalization'&&individualityMetadata(item)&&!item.getFlag?.('oprpg-native','masteryGift')).length;
 const styleLabel=styles.length?styles.map(style=>`${displayStyleName(style.name)} ${style.levels} (d${style.hitDie})${style.key===primary?.key?' · Principal':''}`).join(', '):'Nenhum estilo registrado';
 const primaryDisplay=primary?`${displayStyleName(primary.name)} (${primary.levels} nível(is))`:styles[0]?displayStyleName(styles[0].name):'Nenhum';
 const levelLabel=styles.length?'Subir nível':actor.system.progression.level>1?'Registrar níveis existentes':'Escolher estilo de combate';
 const levelSub=styles.length?`Avançar para o ${actor.system.progression.level+1}º nível`:'Selecionar ou registrar estilo inicial da ficha';
 const evolutionRows=`
  <div class="op-prog-row">
   <div class="op-prog-row-main"><span class="op-prog-icon"><i class="fa-solid fa-arrow-trend-up" aria-hidden="true"></i></span><div><div class="op-prog-title">${esc(levelLabel)}</div><div class="op-prog-sub">${esc(levelSub)}</div></div></div>
   <button type="button" class="op-prog-btn op-prog-btn--primary" data-op-prog-action="level">${styles.length?'Subir nível':'Abrir'}</button>
  </div>
  ${pending?`<div class="op-prog-row"><div class="op-prog-row-main"><span class="op-prog-icon op-prog-icon--warn"><i class="fa-solid fa-sparkles" aria-hidden="true"></i></span><div><div class="op-prog-title">Resolver escolhas pendentes <span class="op-prog-badge op-prog-badge--warn">${pending} pts</span></div><div class="op-prog-sub">Distribuir pontos de aprimoramento acumulados</div></div></div><button type="button" class="op-prog-btn" data-op-prog-action="pending">Resolver</button></div>`:''}
  ${styles.length?`<div class="op-prog-row"><div class="op-prog-row-main"><span class="op-prog-icon"><i class="fa-solid fa-crown" aria-hidden="true"></i></span><div><div class="op-prog-title">Estilo principal</div><div class="op-prog-sub">Atual: ${esc(primaryDisplay)}</div></div></div><button type="button" class="op-prog-btn" data-op-prog-action="primary">Trocar</button></div>`:''}
  <div class="op-prog-row">
   <div class="op-prog-row-main"><span class="op-prog-icon op-prog-icon--muted"><i class="fa-solid fa-layer-group" aria-hidden="true"></i></span><div><div class="op-prog-title">Registrar níveis anteriores</div><div class="op-prog-sub">Distribuir estilos já existentes preservando os PV</div></div></div>
   <button type="button" class="op-prog-btn" data-op-prog-action="existing">Distribuir</button>
  </div>
 `;
 const originsRows=`
  <div class="op-prog-row">
   <div class="op-prog-row-main"><span class="op-prog-icon"><i class="fa-solid fa-star" aria-hidden="true"></i></span><div><div class="op-prog-title">Singularidades e defeitos</div><div class="op-prog-sub">${individualityCount?`${individualityCount} registrado(s) na ficha`:'Nenhuma registrada'}</div></div></div>
   <button type="button" class="op-prog-btn" data-op-prog-action="individualities">Abrir</button>
  </div>
  <div class="op-prog-row">
   <div class="op-prog-row-main"><span class="op-prog-icon"><i class="fa-solid fa-user" aria-hidden="true"></i></span><div><div class="op-prog-title">Escolher raça</div><div class="op-prog-sub">Atual: ${esc(actor.system.identity.species.name||'Nenhuma')}</div></div></div>
   <button type="button" class="op-prog-btn" data-op-prog-action="species">Escolher</button>
  </div>
  <div class="op-prog-row">
   <div class="op-prog-row-main"><span class="op-prog-icon"><i class="fa-solid fa-scroll" aria-hidden="true"></i></span><div><div class="op-prog-title">Escolher antecedente</div><div class="op-prog-sub">Atual: ${esc(actor.system.personal.background||'Nenhum')}</div></div></div>
   <button type="button" class="op-prog-btn" data-op-prog-action="background">Escolher</button>
  </div>
  <div class="op-prog-row">
   <div class="op-prog-row-main"><span class="op-prog-icon"><i class="fa-solid fa-bullseye" aria-hidden="true"></i></span><div><div class="op-prog-title">Aprender treinamento</div><div class="op-prog-sub">${pt} PT livre(s) na ficha</div></div></div>
   <button type="button" class="op-prog-btn op-prog-btn--primary" data-op-prog-action="training">Aprender</button>
  </div>
  <div class="op-prog-row">
   <div class="op-prog-row-main"><span class="op-prog-icon op-prog-icon--muted"><i class="fa-solid fa-book-open" aria-hidden="true"></i></span><div><div class="op-prog-title">Conferir PT de Sabedoria</div><div class="op-prog-sub">Sincroniza pontos culturais pelo modificador atual</div></div></div>
   <button type="button" class="op-prog-btn" data-op-prog-action="culture">Conferir</button>
  </div>
 `;
 const revertsRows=`
  ${latestLevel?`<div class="op-prog-row"><div class="op-prog-row-main"><span class="op-prog-icon op-prog-icon--danger"><i class="fa-solid fa-rotate-left" aria-hidden="true"></i></span><div><div class="op-prog-title">Reverter ${latestLevel.level}º nível (${esc(displayStyleName(latestLevel.name))})</div><div class="op-prog-sub">Desfaz PV, escolhas e restitui PT e PA deste nível</div></div></div><button type="button" class="op-prog-btn op-prog-btn--danger" data-op-prog-action="revertLevel">Reverter nível</button></div>`:''}
  ${reversibleEntries.length?`
   <div class="op-prog-row">
    <div class="op-prog-row-main"><span class="op-prog-icon op-prog-icon--danger"><i class="fa-solid fa-trash-can-arrow-up" aria-hidden="true"></i></span><div><div class="op-prog-title">Reverter item, treinamento ou origem</div><div class="op-prog-sub">Remove treinamento, singularidade, raça, antecedente ou profissão</div></div></div>
   </div>
   <div class="op-prog-revert-box">
    <select class="op-prog-select" data-op-revert-select aria-label="Selecionar item ou origem para reverter">
     ${reversibleEntries.map((entry,index)=>`<option value="${esc(entry.key)}" ${index===0?'selected':''}>[${esc(entry.category)}] ${esc(entry.name)}</option>`).join('')}
    </select>
    <div class="op-prog-revert-foot">
     <span class="op-prog-sub" data-op-revert-impact>${esc(reversibleEntries[0].impact)}</span>
     <button type="button" class="op-prog-btn op-prog-btn--danger-solid" data-op-prog-action="revertItem">Reverter item</button>
    </div>
   </div>
  `:''}
  ${!latestLevel&&!reversibleEntries.length?`<div class="op-prog-row"><div class="op-prog-row-main"><span class="op-prog-icon op-prog-icon--muted"><i class="fa-solid fa-circle-info" aria-hidden="true"></i></span><div><div class="op-prog-title">Nada para reverter no momento</div><div class="op-prog-sub">Níveis, treinamentos, singularidades e origens aplicados aparecerão aqui.</div></div></div></div>`:''}
 `;
 const historyRows=receiptsList.length?receiptsList.map((receipt,index)=>`
  <div class="op-prog-row op-prog-row--tight">
   <div class="op-prog-row-main"><span class="op-prog-index">#${index+1}</span><div class="op-prog-title">${esc(displayStyleName(receipt.name))}</div></div>
   <span class="op-prog-sub">${receipt.kind==='level'?`${receipt.level}º nível (estilo ${receipt.styleLevel}) · `:''}${receipt.benefits.length} benefício(s)</span>
  </div>
 `).join(''):`<div class="op-prog-row"><div class="op-prog-sub">Nenhuma escolha registrada no histórico ainda.</div></div>`;
 const content=`
  <div class="op-prog-shell">
   <div class="op-prog-ribbon">
    <div class="op-prog-ribbon-metrics">
     <span>Nv <b>${actor.system.progression.level}</b></span>
     <span>·</span>
     <span>PT <b>${pt}</b></span>
     <span>·</span>
     <span>${esc(styleLabel)}</span>
    </div>
    ${pending?`<span class="op-prog-badge op-prog-badge--warn">${pending} pend.</span>`:''}
   </div>
   <div class="op-prog-tabs" role="tablist">
    <div class="op-prog-tab-indicator" aria-hidden="true"></div>
    <button type="button" class="op-prog-tab" role="tab" data-op-prog-tab="0" data-active aria-selected="true"><span>Evolução</span>${pending?'<span class="op-prog-tab-dot" title="Escolhas pendentes"></span>':''}</button>
    <button type="button" class="op-prog-tab" role="tab" data-op-prog-tab="1" aria-selected="false">Origens</button>
    <button type="button" class="op-prog-tab" role="tab" data-op-prog-tab="2" aria-selected="false">Reversões</button>
    <button type="button" class="op-prog-tab" role="tab" data-op-prog-tab="3" aria-selected="false">Histórico</button>
   </div>
   <div class="op-prog-ledger" data-op-prog-panel="0">${evolutionRows}</div>
   <div class="op-prog-ledger" data-op-prog-panel="1" hidden>${originsRows}</div>
   <div class="op-prog-ledger" data-op-prog-panel="2" hidden>${revertsRows}</div>
   <div class="op-prog-ledger op-prog-ledger--scroll" data-op-prog-panel="3" hidden>${historyRows}</div>
  </div>
 `;
 let picked=null;
 await foundry.applications.api.DialogV2.wait({
  classes:['oprpg-native','op-dialog','op-flow','op-prog-dialog'],
  position:{width:580},
  window:{title:'Progressão e origens'},
  rejectClose:false,
  content,
  render:(_event,app)=>{
   const root=app.element;
   const tabs=[...root.querySelectorAll('[data-op-prog-tab]')];
   const panels=[...root.querySelectorAll('[data-op-prog-panel]')];
   const indicator=root.querySelector('.op-prog-tab-indicator');
   const selectTab=index=>{
    tabs.forEach((tab,idx)=>{
     const active=idx===index;
     tab.toggleAttribute('data-active',active);
     tab.setAttribute('aria-selected',String(active));
    });
    panels.forEach((panel,idx)=>{panel.hidden=idx!==index;});
    if(indicator)indicator.style.transform=`translateX(${index*100}%)`;
   };
   tabs.forEach((tab,idx)=>tab.addEventListener('click',()=>selectTab(idx)));
   const revertSelect=root.querySelector('[data-op-revert-select]');
   const revertImpact=root.querySelector('[data-op-revert-impact]');
   revertSelect?.addEventListener('change',()=>{
    const entry=reversibleEntries.find(row=>row.key===revertSelect.value);
    if(revertImpact&&entry)revertImpact.textContent=entry.impact;
   });
   root.querySelectorAll('[data-op-prog-action]').forEach(button=>{
    button.addEventListener('click',()=>{
     picked={action:button.dataset.opProgAction,revertKey:revertSelect?.value??''};
     app.close();
    });
   });
  },
  buttons:[{action:'close',label:'Fechar',type:'button',default:true,callback:()=>null}]
 });
 if(!picked?.action)return null;
 let action=picked.action;
 if(!styles.length&&['level','primary'].includes(action))action=actor.system.progression.level>1?'existing':'level';
 if(action==='level')return advanceDialog(actor);
 if(action==='revertLevel')return revertLevelDialog(actor);
 if(action==='revertItem'){
  const entry=reversibleEntries.find(row=>row.key===picked.revertKey)??reversibleEntries[0];
  return revertProgressionEntryDialog(actor,entry);
 }
 if(action==='pending')return pendingAdvancementDialog(actor);
 if(action==='existing'){
  const available=availableContent('style');
  const distribution=await prompt({window:{title:'Registrar níveis já existentes'},content:`<p>Distribua os ${actor.system.progression.level} níveis atuais. Os PV máximos são preservados; benefícios, PT, PP e equipamento inicial não serão concedidos novamente.</p>${[0,1,2,3].map(index=>`<div class="op-pair"><label>Estilo ${index+1}<select name="style-${index}"><option value="">Nenhum</option>${available.map(item=>`<option value="${esc(item.uuid)}">${esc(item.name)}</option>`).join('')}</select></label><label>Níveis<input type="number" min="0" max="20" name="levels-${index}" value="0"></label></div>`).join('')}`,ok:{label:'Registrar distribuição',callback:(_e,_b,app)=>[0,1,2,3].map(index=>({uuid:app.element.querySelector("form").elements.namedItem(`style-${index}`).value,levels:Number(app.element.querySelector("form").elements.namedItem(`levels-${index}`).value)})).filter(entry=>entry.uuid&&entry.levels)}});if(distribution)await registerExistingStyles(actor,distribution);
 }
 if(action==='species'||action==='background')return chooseOrigin(actor,action);
 if(action==='individualities')return individualitiesDialog(actor);
 if(action==='training')return trainingDialog(actor);
 if(action==='culture'){const delta=await synchronizeCulturalPoints(actor);ui.notifications.info(`${delta} PT cultural(is) recebido(s).`);}
 if(action==='primary') {
  const key=await prompt({window:{title:'Estilo principal'},content:`<label>Estilo<select name="style" required>${styles.map(style=>`<option value="${esc(style.key)}" ${style.key===primary?.key?'selected':''}>${esc(displayStyleName(style.name))}</option>`).join('')}</select></label><p class="op-hint">A imagem usa o estilo escolhido. Sem escolha explícita, segue o estilo com mais níveis, como na ficha antiga.</p>`,ok:{callback:(_e,_b,app)=>app.element.querySelector("form").elements.style.value}});
  if(key&&styles.some(style=>style.key===key))await actor.update({'system.progression.primaryStyle':key,'system.identity.combatStyle':styles.find(style=>style.key===key).name,'system.appearance.wallpaper':''});
 }
}
