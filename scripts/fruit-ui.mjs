import {CONDITIONS} from './conditions.mjs';
import {nativePrompt,navigationDialog,searchText} from './dialog-ui.mjs';
import {fruitMetadata,fruitAllowances,fruitAwake,fruitItem,fruitState,fruitParameter,fruitAwakeningBenefit,fruitLocked,isNightChild,consumedFruits,hasZoanFruit} from './fruit-rules.mjs';
import {FRUIT_POINTS,FRUIT_MANIFESTATIONS,FRUIT_ASPECTS} from './fruit-catalog.mjs';
import {configureFruitProfile,lockFruitProfile,consumeAdditionalFruit,unlockFruitProfile,chooseFruitAspect,chooseFruitTraits,learnFruitPoint,learnFruitManifestation,pointTechnique,fruitAreaTechnique,setFruitForm,toggleFruitAwakening,useFruitPower} from './fruit-services.mjs';
import {ZOAN_TRAITS} from './zoan-traits.mjs';
import {DAMAGE_TYPES,SKILLS} from './engine.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {postItemDescription} from './item-description.mjs';
import {effectEditor} from './effect-editor.mjs';
import {tokenFromSheetSession} from './chat-auth.mjs';
const esc=v=>foundry.utils.escapeHTML(String(v??''));
const catLabels={none:'Nenhuma',logia:'Logia',paramecia:'Paramecia',zoan:'Zoan'};
const modeLabels={simple:'Simples',advanced:'Avançado'};
const subtypeLabels={common:'Comum',ancestral:'Ancestral',mythical:'Mítica'};
const options=(map,value)=>Object.entries(map).map(([id,name])=>`<option value="${id}" ${id===value?'selected':''}>${esc(name)}</option>`).join('');
const fruitOriginSelect=(fruits,selected='')=>fruits.length>1?`<label>Akuma no Mi de origem<select name="originFruitId">${fruits.map(fr=>`<option value="${esc(fr.id)}" ${fr.id===selected?'selected':''}>${esc(fr.name||catLabels[fr.category]||fr.category)} (${catLabels[fr.category]||fr.category})</option>`).join('')}</select></label>`:'';
const prompt=opts=>nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],position:{width:680},...opts});
export async function fruitConfiguration(actor){
 const f=actor.toObject().system.fruit;
 const locked=fruitLocked(actor.system);
 const lockZoan=locked&&(f.category==='zoan'||hasZoanFruit(actor.system));
 const lockMode=locked&&Boolean(f.mode);
 const lockRarity=locked&&Boolean(f.rarity);
 const lockBanner=locked?'<p class="op-hint"><strong>Akuma no Mi travada permanentemente:</strong> nome, categoria e perfil já definidos não podem ser alterados. Você ainda pode editar Despertar e observações.</p>':'';
 const result=await prompt({window:{title:'Configurar Akuma no Mi'},content:`${lockBanner}<label>Nome do fruto<input name="name" value="${esc(f.name)}" ${locked&&f.name?.trim()?'disabled':''}></label><div class="op-grid"><label>Categoria<select name="category" ${locked?'disabled':''}>${options({none:'Nenhuma',logia:'Logia',paramecia:'Paramecia',zoan:'Zoan'},f.category)}</select></label><label>Tipo de usuário · Logia/Paramecia<select name="mode" ${lockMode?'disabled':''}>${options({'':'Escolher perfil',simple:'Simples',advanced:'Avançado'},f.mode)}</select></label><label>Tipo de Zoan<select name="subtype" ${lockZoan?'disabled':''}>${options({common:'Comum',ancestral:'Ancestral',mythical:'Mítica'},f.subtype)}</select></label><label>Categoria do fruto<select name="rarity" ${lockRarity?'disabled':''}>${options({'':'Não definida',S:'S',A:'A',B:'B',C:'C'},f.rarity)}</select></label></div><label class="op-checkbox"><input name="awakened" type="checkbox" ${f.awakened?'checked':''}> Despertar adquirido</label><p class="op-hint">Adquirir o despertar não ativa o estágio. O botão na ficha controla a entrada e a manutenção em PP. A aprovação do despertar continua com a mesa.</p><label>Tipo de despertar · Logia/Paramecia<select name="awakeningType">${options({'':'Escolher tipo',enhancer:'Aprimorador',transmuter:'Transmutador',holist:'Holista'},f.awakeningType)}</select></label><label>Atributo fixo de Controle Supremo · Holista<select name="supremeAttribute">${options({'':'Escolher atributo',...ATTRIBUTES},f.supremeAttribute)}</select></label><label>Efeito Variável · Holista / Zoan Mítica<select name="variableEffect">${options({'':'Escolher efeito',body:'Corpo Aprimorado',sustainable:'Transformação Sustentável',broad:'Técnicas Abrangentes',area:'Área Afetada'},f.variableEffect)}</select></label><label>Estágio e observações anteriores<textarea name="notes">${esc(f.notes)}${f.stage?'\nEstágio registrado anteriormente: '+esc(f.stage):''}</textarea></label>`,ok:{label:'Salvar perfil',callback:(_e,_b,app)=>{const els=app.element.querySelector('form').elements;return {name:els.name.value.trim(),category:els.category.value,mode:els.mode.value,subtype:els.subtype.value,rarity:els.rarity.value,awakened:els.awakened.checked,awakeningType:els.awakeningType.value,supremeAttribute:els.supremeAttribute.value,variableEffect:els.variableEffect.value,notes:els.notes.value};}}});
 if(result)return configureFruitProfile(actor,result);
}
export async function fruitLockDialog(actor){
 const f=actor.system.fruit;
 if(!f.category||f.category==='none'||!f.name?.trim()||(['logia','paramecia'].includes(f.category)&&!['simple','advanced'].includes(f.mode))){
  ui.notifications?.warn?.('Preencha nome, categoria e tipo de usuário (para Logia/Paramecia) antes de consumir/travar a Akuma no Mi.');
  return fruitConfiguration(actor);
 }
 const detail=f.category==='zoan'?`Zoan ${subtypeLabels[f.subtype]||f.subtype}`:`${catLabels[f.category]} · ${modeLabels[f.mode]||f.mode}`;
 const nightNote=isNightChild(actor.system)?'<p class="op-hint"><strong>Filho da Noite:</strong> esta fruta ficará registrada permanentemente, mas você poderá consumir outras Akuma no Mi depois seguindo os espaços compartilhados da p. 32.</p>':'<p class="op-hint"><strong>Atenção:</strong> após confirmar, esta Akuma no Mi ficará travada permanentemente nesta ficha. Não será possível trocá-la nem adicionar outra (somente o Narrador poderá destravar em caso de erro).</p>';
 const confirmed=await prompt({window:{title:'Consumir / Travar Akuma no Mi'},content:`<div class="op-flow-summary"><span>Fruto <b>${esc(f.name)}</b></span><span>Perfil <b>${esc(detail)}</b></span>${f.rarity?`<span>Raridade <b>${esc(f.rarity)}</b></span>`:''}</div>${nightNote}`,ok:{label:'Confirmar e travar',callback:()=>true}});
 if(confirmed)return lockFruitProfile(actor);
}
export async function fruitConsumeAdditionalDialog(actor){
 if(!isNightChild(actor.system))throw new Error('Apenas personagens com a variação rara Filho da Noite podem consumir mais de uma Akuma no Mi.');
 const existing=consumedFruits(actor.system);
 const result=await prompt({
  window:{title:'Consumir nova Akuma no Mi · Filho da Noite'},
  content:`<p class="op-hint"><strong>Filho da Noite (p. 32):</strong> ao consumir um novo fruto, os espaços de Aspecto, MPs, Traços, Técnicas/Points e Auxiliares continuam compartilhados. Você pode criar ou substituir elementos indicando o fruto de origem.</p>${existing.length?`<p class="op-hint">Frutos já consumidos: <strong>${existing.map(fr=>esc(fr.name||catLabels[fr.category])).join(', ')}</strong>.</p>`:''}<label>Nome do novo fruto<input name="name" required></label><div class="op-grid"><label>Categoria<select name="category">${options({logia:'Logia',paramecia:'Paramecia',zoan:'Zoan'},'paramecia')}</select></label><label>Tipo de usuário · Logia/Paramecia<select name="mode">${options({'':'Escolher perfil',simple:'Simples',advanced:'Avançado'},'simple')}</select></label><label>Tipo de Zoan<select name="subtype">${options({common:'Comum',ancestral:'Ancestral',mythical:'Mítica'},'common')}</select></label><label>Categoria do fruto<select name="rarity">${options({'':'Não definida',S:'S',A:'A',B:'B',C:'C'},'')}</select></label></div><label>Observações<textarea name="notes" rows="3"></textarea></label>`,
  ok:{label:'Consumir fruto',callback:(_e,_b,app)=>{const els=app.element.querySelector('form').elements;return {name:els.name.value.trim(),category:els.category.value,mode:els.category.value==='zoan'?'':els.mode.value,subtype:els.subtype.value,rarity:els.rarity.value,notes:els.notes.value};}},
  validate:v=>{if(!v.name)throw new Error('Informe o nome da nova Akuma no Mi.');if(['logia','paramecia'].includes(v.category)&&!['simple','advanced'].includes(v.mode))throw new Error('Escolha o tipo de usuário (Simples ou Avançado).');}
 });
 if(!result)return;
 const added=await consumeAdditionalFruit(actor,result);
 ui.notifications?.info?.(`${added.name} registrada. Você já pode substituir ou criar Técnicas/Points indicando a Akuma no Mi de origem.`);
 return added;
}
export async function fruitGMUnlockDialog(actor){
 if(!globalThis.game?.user?.isGM)throw new Error('Apenas o Narrador pode destravar ou redefinir uma Akuma no Mi.');
 const fruits=consumedFruits(actor.system);
 const items=[
  {id:'unlock',name:'Destravar perfil para edição (liberar nome/categoria/troca)'},
  ...(fruits.length>1?fruits.map(fr=>({id:'remove:'+fr.id,name:`Remover apenas "${fr.name||catLabels[fr.category]}" (${catLabels[fr.category]})`})):[]),
  {id:'reset',name:'Redefinir Akuma no Mi (limpar perfil e lista consumida)'}
 ];
 const choice=await navigationDialog('Mestre · Gerenciar Akuma no Mi',items,'<p>Use apenas para corrigir erros de registro ou ajustes aprovados pela mesa. Itens e técnicas já criados não são apagados automaticamente.</p>');
 if(!choice)return;
 if(choice==='unlock'){
  const ok=await prompt({window:{title:'Destravar Akuma no Mi'},content:'<p>Confirmar o destravamento do perfil da Akuma no Mi nesta ficha?</p>',ok:{label:'Destravar',callback:()=>true}});
  if(ok)return unlockFruitProfile(actor,{mode:'unlock'});
  return;
 }
 if(choice==='reset'){
  const ok=await prompt({window:{title:'Redefinir Akuma no Mi'},content:'<p><strong>Atenção:</strong> o perfil e os frutos consumidos serão limpos desta ficha (técnicas/itens criados permanecem para revisão manual).</p>',ok:{label:'Redefinir',callback:()=>true}});
  if(ok)return unlockFruitProfile(actor,{mode:'reset'});
  return;
 }
 if(choice.startsWith('remove:')){
  const fruitId=choice.slice(7),target=fruits.find(fr=>fr.id===fruitId);
  if(!target)return;
  const ok=await prompt({window:{title:'Remover fruto consumido'},content:`<p>Remover <strong>${esc(target.name||catLabels[target.category])}</strong> da lista de Akuma no Mi consumidas?</p>`,ok:{label:'Remover fruto',callback:()=>true}});
  if(ok)return unlockFruitProfile(actor,{mode:'remove-consumed',fruitId});
 }
}
export async function fruitAspectPicker(actor){
 const fruits=consumedFruits(actor.system),night=isNightChild(actor.system);
 const entries=Object.entries(FRUIT_ASPECTS).filter(([id,a])=>fruits.some(fr=>fr.category===a.category||(id==='alternative'&&fr.category==='zoan'&&fr.subtype==='mythical'))).map(([id,a])=>({id,name:a.name}));
 const id=await navigationDialog('Aspecto Inato',[...entries,{id:'extra-mp',name:'Trocar por uma MP criada'},{id:'custom',name:'Criar Aspecto único'}]);if(!id)return;
 let custom=null;
 if(id==='custom')custom=await authorFruitRule('Aspecto Inato',false,null,night?fruits:[]);
 if(id==='custom'&&!custom)return;
 if(night&&id!=='custom'&&id!=='extra-mp'){
  const eligible=fruits.filter(fr=>id==='elemental'?fr.category==='logia':id==='vigor'?fr.category==='zoan':(fr.category==='paramecia'||(fr.category==='zoan'&&fr.subtype==='mythical')));
  if(eligible.length>1){
   const originFruitId=await navigationDialog('Akuma no Mi de origem',eligible.map(fr=>({id:fr.id,name:`${fr.name||catLabels[fr.category]} (${catLabels[fr.category]})`})));
   if(!originFruitId)return;
   custom={originFruitId};
  }
 }
 return chooseFruitAspect(actor,id,custom);
}
async function authorFruitRule(title,manifestation=false,pointGrade=null,originFruits=[]){
 return prompt({window:{title},content:`${fruitOriginSelect(originFruits)}<label>Nome<input name="title" required></label><label>Regra completa<textarea name="description" rows="6" required></textarea></label>${manifestation?`<label>Ativação<select name="activation">${options({passive:'Passiva · 3 PV',other:'Inação · 5 PV',bonus:'Ação bônus · 8 PV',reaction:'Reação · 8 PV',powerful:'Ação poderosa · 9 PV'},'bonus')}</select></label><label>Custo bruto dos efeitos em Pontos Virtuais<input name="virtualPoints" type="number" min="0" max="12" value="0"></label><label>Pontos Virtuais adicionais por reduções válidas<input name="reduction" type="number" min="0" value="0"></label><p class="op-hint">As MPs não consomem PP. Dano direto, aumento de dano e recuperação de PP são proibidos. Cura exige limite; aumentar CR exige ação poderosa. O custo bruto nunca ultrapassa 12 PV; Técnica Rápida/Demorada não são permitidas. Configure efeitos e atividades no item criado.</p>`:pointGrade?`<label>PP virtuais dos traços realçados<input name="virtualPoints" type="number" min="0" max="${pointGrade===1?0:pointGrade*2}" value="0"></label><p class="op-hint">O custo dos traços deve ser descontado do orçamento da técnica interna. Configure a técnica e os efeitos no editor após criar.</p>`:'<p class="op-hint">O Aspecto personalizado poderá receber atividades e efeitos no editor do item.</p>'}`,ok:{label:'Criar',callback:(_e,_b,app)=>{const els=app.element.querySelector('form').elements;return {name:els.title.value.trim(),description:els.description.value,activation:els.activation?.value,virtualPoints:Number(els.virtualPoints?.value??0),reduction:Number(els.reduction?.value??0),originFruitId:els.originFruitId?.value??''};}}});
}
export async function fruitTraitsPicker(actor){
 const f=actor.toObject().system.fruit,l=fruitAllowances(actor.system,{active:fruitAwake(actor)}),extra=actor.getFlag('oprpg-native','fruitAwakenedTrait')??'',selected=[...f.traits];if(extra){const i=selected.lastIndexOf(extra);if(i>=0)selected.splice(i,1);}
 const skills=Object.fromEntries(['acrobatics','athletics','stealth','intimidation','survival'].map(id=>[id,SKILLS[id].label])),pick=(name,label,map,value)=>`<label>${label}<select name="${name}">${options({'':'Escolher',...map},value)}</select></label>`;
 const categoryMeta={common:{label:'Traços Comuns',badge:'Comum',limit:l.common},specific:{label:'Traços Específicos',badge:'Específico',limit:l.specific},ancestral:{label:'Traços Ancestrais',badge:'Ancestral',limit:l.ancestral}};
 const visibleCategories=['common','specific','ancestral'].filter(cat=>cat!=='ancestral'||l.ancestral);
 const detail=t=>{
  const c=actor.items.find(i=>fruitMetadata(i)?.kind==='trait'&&fruitMetadata(i).id===t.id)?.getFlag('oprpg-native','fruitConfig')??{},n=selected.filter(id=>id===t.id).length;let choices='';
  if(t.id==='especialidade-animal')choices=[0,1].map(i=>pick('expert-'+i,'Perícia '+(i+1)+' (se escolhido)',skills,c.skills?.[i])).join('');
  if(t.id==='habilidade-animal')choices=pick('skill','Perícia',skills,c.skills?.[0]);
  if(t.id==='resistencia-animal')choices=pick('save','Salvaguarda',Object.fromEntries(['strength','dexterity','constitution'].map(id=>[id,ATTRIBUTES[id]])),c.save);
  if(t.id==='corpo-resistente')choices=[0,1].map(i=>pick('resist-'+i,'Dano '+(i+1)+' (se escolhido)',DAMAGE_TYPES,c.types?.[i])).join('');
  if(t.id==='pele-resistente')choices=pick('skin','Dano',Object.fromEntries(['bludgeoning','slashing','piercing'].map(id=>[id,DAMAGE_TYPES[id]])),c.types?.[0]);
  const repeatable=['especialidade-animal','corpo-resistente'].includes(t.id);
  const control=repeatable
   ? `<label class="op-zoan-qty-field"><span>Qtd</span><input name="trait-${t.id}" type="number" min="0" max="2" value="${n}" data-zoan-input data-zoan-cat="${t.category}" aria-label="Quantidade de ${esc(t.name)}"></label>`
   : `<input class="op-zoan-check" name="trait-${t.id}" type="checkbox" ${n?'checked':''} data-zoan-input data-zoan-cat="${t.category}" aria-label="Selecionar ${esc(t.name)}">`;
  const cardSearch=searchText(`${t.name} ${t.description} ${t.source} ${categoryMeta[t.category].badge}`);
  return `<article class="op-zoan-trait-card ${n?'is-selected':''}" data-zoan-card data-zoan-category="${t.category}" data-zoan-search-text="${esc(cardSearch)}">
   <header class="op-zoan-trait-head">
    <label class="op-zoan-trait-toggle">${control}<strong class="op-zoan-trait-name">${esc(t.name)}</strong></label>
    <div class="op-zoan-trait-badges">
     <span class="op-zoan-cat-pill is-${t.category}">${categoryMeta[t.category].badge}</span>
     ${choices?'<span class="op-zoan-config-pill"><i class="fa-solid fa-sliders" aria-hidden="true"></i> Configurável</span>':''}
     <small class="op-zoan-trait-source">${esc(t.source)}</small>
    </div>
   </header>
   <p class="op-zoan-trait-desc">${esc(t.description)}</p>
   ${choices?`<div class="op-zoan-trait-choices">${choices}</div>`:''}
  </article>`;
 };
 const countSummaryPills=visibleCategories.map(cat=>`<span class="op-zoan-counter-pill" data-zoan-summary-pill="${cat}">${categoryMeta[cat].badge}: <strong data-zoan-count="${cat}">0</strong> / <b data-zoan-max="${cat}">${categoryMeta[cat].limit}</b></span>`).join('');
 const filterButtons=[['all','Todos'],...visibleCategories.map(cat=>[cat,categoryMeta[cat].badge+'s'])].map(([id,label],idx)=>`<button type="button" class="op-zoan-filter-btn" data-zoan-filter="${id}" aria-pressed="${idx===0?'true':'false'}">${label}</button>`).join('');
 const hintText=l.nightChild
  ? `Filho da Noite (p. 32): até 1 comum, 1 específico${l.ancestral?' e 1 ancestral':''}.${l.mythic?' Após adquirir o despertar da Mítica, +1 específico ou ancestral permanente.':''}`
  : (l.mythic?'Mítica: até 2 comuns, 2 específicos e 1 ancestral. Após adquirir o despertar, +1 específico ou ancestral permanente.':'Até 3 comuns; Predador + até 3 específicos ou até 5 específicos. Ancestral: 1 ancestral e troca de até 3 específicos por ancestrais.');
 return nativePrompt({
  classes:['oprpg-native','op-dialog','op-flow','op-zoan-traits-dialog'],
  position:{width:760},
  window:{title:'Traços da Zoan'},
  content:`<div class="op-zoan-summary" data-zoan-summary data-valid="true">
    <div class="op-zoan-summary-top">
     <div class="op-zoan-counters">${countSummaryPills}</div>
     <span class="op-zoan-status" data-zoan-status></span>
    </div>
    <p class="op-zoan-rule-hint">${hintText} Configure escolhas adicionais dentro do card selecionado.</p>
   </div>
   ${!l.mythic?`<label class="op-zoan-predator-card"><input name="predator" type="checkbox" data-zoan-predator ${f.predator?'checked':''}><span><strong>Predador</strong><small>${l.nightChild?'Registra instinto de caça na Zoan.':'Carrega instinto de caça: ajusta o limite de traços específicos de 5 para 3.'}</small></span></label>`:''}
   <div class="op-zoan-toolbar">
    <div class="op-zoan-search" role="search">
     <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
     <input type="search" data-zoan-search placeholder="Buscar traço por nome ou efeito..." aria-label="Buscar traço Zoan">
     <button type="button" class="op-zoan-search-clear" data-zoan-clear aria-label="Limpar busca" title="Limpar busca" hidden><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    </div>
    <div class="op-zoan-filter-tabs" role="group" aria-label="Filtrar traços por categoria">
     ${filterButtons}
     <button type="button" class="op-zoan-filter-btn" data-zoan-filter="selected" aria-pressed="false">Selecionados (<span data-zoan-selected-total>0</span>)</button>
    </div>
   </div>
   <div class="op-zoan-list" data-zoan-list>
    ${visibleCategories.map(cat=>`<section class="op-zoan-group" data-zoan-group="${cat}"><header class="op-zoan-group-head"><h3>${categoryMeta[cat].label}</h3><span data-zoan-group-count="${cat}"></span></header><div class="op-zoan-group-cards">${ZOAN_TRAITS.filter(t=>t.category===cat).map(detail).join('')}</div></section>`).join('')}
    <p class="op-zoan-empty" data-zoan-empty hidden>Nenhum traço Zoan corresponde à busca.</p>
   </div>
   ${l.extraTrait?`<div class="op-zoan-extra-card">${pick('extra','Traço adicional do despertar · permanente',Object.fromEntries(ZOAN_TRAITS.filter(t=>['specific','ancestral'].includes(t.category)).map(t=>[t.id,t.name])),extra)}</div>`:extra?'<p class="op-hint">O traço adicional do despertar permanece aprendido.</p>':''}`,
  render:(_event,app)=>{
   const root=app.element;
   const searchEl=root.querySelector('[data-zoan-search]');
   const clearEl=root.querySelector('[data-zoan-clear]');
   const statusEl=root.querySelector('[data-zoan-status]');
   const emptyEl=root.querySelector('[data-zoan-empty]');
   const summaryEl=root.querySelector('[data-zoan-summary]');
   const selectedTotalEl=root.querySelector('[data-zoan-selected-total]');
   const predatorEl=root.querySelector('[data-zoan-predator]');
   const filterBtns=[...root.querySelectorAll('[data-zoan-filter]')];
   const cards=[...root.querySelectorAll('[data-zoan-card]')];
   const groups=[...root.querySelectorAll('[data-zoan-group]')];
   let activeFilter='all';

   const refreshCounts=()=>{
    const isPredator=Boolean(predatorEl?.checked);
    const liveLimits=fruitAllowances({...actor.system,fruit:{...f,predator:isPredator}},{active:fruitAwake(actor)});
    const totals={common:0,specific:0,ancestral:0};
    let grandTotal=0;
    for(const card of cards){
     const input=card.querySelector('[data-zoan-input]');
     const qty=input?.type==='number'?Math.min(2,Math.max(0,Number(input.value??0))):input?.checked?1:0;
     card.classList.toggle('is-selected',qty>0);
     const cat=card.dataset.zoanCategory;
     if(Object.hasOwn(totals,cat))totals[cat]+=qty;
     grandTotal+=qty;
    }
    const maxMap={common:liveLimits.common,specific:liveLimits.specific,ancestral:liveLimits.ancestral+(!liveLimits.nightChild&&f.subtype==='ancestral'?3:0)};
    let allValid=true;
    for(const cat of visibleCategories){
     const countNode=root.querySelector(`[data-zoan-count="${cat}"]`);
     const maxNode=root.querySelector(`[data-zoan-max="${cat}"]`);
     const pillNode=root.querySelector(`[data-zoan-summary-pill="${cat}"]`);
     const maxVal=cat==='ancestral'?maxMap.ancestral:liveLimits[cat];
     if(countNode)countNode.textContent=String(totals[cat]);
     if(maxNode)maxNode.textContent=String(maxVal);
     const over=cat==='ancestral'
      ? totals.ancestral>maxMap.ancestral
      : (cat==='specific'&&!liveLimits.nightChild&&f.subtype==='ancestral'
        ? totals.specific+Math.max(0,totals.ancestral-1)>liveLimits.specific
        : totals[cat]>liveLimits[cat]);
     if(over)allValid=false;
     pillNode?.classList.toggle('is-over',over);
    }
    if(summaryEl)summaryEl.dataset.valid=String(allValid);
    if(selectedTotalEl)selectedTotalEl.textContent=String(grandTotal);
   };

   const applyFilter=()=>{
    const words=searchText(searchEl?.value??'').trim().split(/\s+/).filter(Boolean);
    if(clearEl)clearEl.hidden=words.length===0;
    let visibleCount=0;
    for(const card of cards){
     const cat=card.dataset.zoanCategory;
     const matchesFilter=activeFilter==='all'||(activeFilter==='selected'?card.classList.contains('is-selected'):cat===activeFilter);
     const hay=card.dataset.zoanSearchText??'';
     const matchesWords=words.every(w=>hay.includes(w));
     const show=matchesFilter&&matchesWords;
     card.hidden=!show;
     if(show)visibleCount++;
    }
    for(const group of groups){
     const groupCards=[...group.querySelectorAll('[data-zoan-card]')];
     const visibleInGroup=groupCards.filter(c=>!c.hidden).length;
     group.hidden=visibleInGroup===0;
     const badge=group.querySelector('[data-zoan-group-count]');
     if(badge)badge.textContent=`${visibleInGroup} de ${groupCards.length}`;
    }
    if(emptyEl)emptyEl.hidden=visibleCount>0;
    if(statusEl)statusEl.textContent=`${visibleCount} de ${cards.length} traços`;
   };

   searchEl?.addEventListener('input',applyFilter);
   clearEl?.addEventListener('click',()=>{if(searchEl){searchEl.value='';searchEl.focus();}applyFilter();});
   for(const btn of filterBtns){
    btn.addEventListener('click',()=>{
     activeFilter=btn.dataset.zoanFilter||'all';
     for(const b of filterBtns)b.setAttribute('aria-pressed',String(b===btn));
     applyFilter();
    });
   }
   root.addEventListener('change',e=>{
    if(e.target?.matches?.('[data-zoan-input],[data-zoan-predator]')){refreshCounts();applyFilter();}
   });
   root.addEventListener('input',e=>{
    if(e.target?.matches?.('[data-zoan-input][type="number"]')){refreshCounts();applyFilter();}
   });

   refreshCounts();
   applyFilter();
  },
  ok:{label:'Concluir seleção',callback:(_e,_b,app)=>{
   const fields=app.element.querySelector('form').elements,ids=ZOAN_TRAITS.flatMap(t=>Array.from({length:['especialidade-animal','corpo-resistente'].includes(t.id)?Math.min(2,Math.max(0,Number(fields.namedItem('trait-'+t.id)?.value??0))):fields.namedItem('trait-'+t.id)?.checked?1:0},()=>t.id)),extraTrait=fields.extra?.value??'',all=[...ids,...(extraTrait?[extraTrait]:[])],count=id=>all.filter(v=>v===id).length,choices={},value=name=>fields.namedItem(name)?.value??'';
   const rule=(kind,key,amount)=>({kind,key,amount,condition:{context:'zoan:transformed'}});
   for(const [id,prefix]of [['especialidade-animal','expert-'],['corpo-resistente','resist-']])if(count(id)){const chosen=Array.from({length:count(id)},(_v,i)=>value(prefix+i));if(chosen.some(v=>!v)||new Set(chosen).size!==chosen.length)throw new Error('Escolha opções diferentes para '+ZOAN_TRAITS.find(t=>t.id===id).name+'.');if(id==='especialidade-animal'){if(chosen.some(id=>!actor.system.skills[id]?.proficient))throw new Error('Especialidade Animal exige perícia já proficiente.');choices[id]={skills:chosen,rules:chosen.map(id=>rule('skillMultiplier',id,2))};}else choices[id]={types:chosen};}
   if(count('habilidade-animal')){if(!value('skill'))throw new Error('Escolha a perícia de Habilidade Animal.');choices['habilidade-animal']={skills:[value('skill')],rules:[rule('skillProficiency',value('skill'),1)]};}
   if(count('resistencia-animal')){if(!value('save'))throw new Error('Escolha a salvaguarda de Resistência Animal.');choices['resistencia-animal']={save:value('save'),rules:[rule('saveProficiency',value('save'),1)]};}
   if(count('pele-resistente')){if(!value('skin'))throw new Error('Escolha o dano de Pele Resistente.');choices['pele-resistente']={types:[value('skin')]};}
   return {ids,predator:fields.predator?.checked??false,extraTrait,choices};
  }},
  validate:result=>chooseFruitTraits(actor,result.ids,result.predator,result)
 });
}
export async function fruitPointPicker(actor,grade){
 const zoanFruits=consumedFruits(actor.system).filter(fr=>fr.category==='zoan');
 const picked=await prompt({window:{title:`${grade}º espaço · escolher Point`},content:`${fruitOriginSelect(zoanFruits)}<div class="op-picker"><input data-op-search type="search" placeholder="Buscar Point" aria-label="Buscar Point"><span data-op-search-status></span>${FRUIT_POINTS.map(p=>`<details class="op-pick-entry"><summary><label class="op-checkbox"><input type="radio" name="point" value="${p.id}" required> ${p.name} · ${p.minimum?'técnica a partir do nível '+p.minimum:'traço realçado'}</label></summary><p class="op-fruit-book-rule">${esc(p.rules)}</p></details>`).join('')}<label class="op-pick-entry op-checkbox"><input name="point" type="radio" value="custom"> Criar Point próprio</label></div><p class="op-hint">Os modelos especiais podem ser escolhidos em qualquer ordem. As técnicas internas respeitam seus níveis mínimos.</p>`,ok:{label:'Aprender Point',callback:(_e,_b,app)=>{const els=app.element.querySelector('form').elements;return {choice:els.point.value,originFruitId:els.originFruitId?.value??(zoanFruits[0]?.id??'')};}}});if(!picked?.choice)return;
 const custom=picked.choice==='custom'?await authorFruitRule('Criar Point',false,grade,zoanFruits):null;if(picked.choice==='custom'&&!custom)return;
 const originFruitId=custom?.originFruitId||picked.originFruitId;
 const item=await learnFruitPoint(actor,picked.choice,grade,custom,{originFruitId});if(custom)return item.sheet.render({force:true});return item;
}
export async function fruitManifestationPicker(actor,slot){
 const allowance=fruitAllowances(actor.system,{active:fruitAwake(actor)}).mpSlots.find(s=>s.id===slot);if(!allowance)throw new Error('Espaço de manifestação indisponível.');
 const fruits=consumedFruits(actor.system),night=isNightChild(actor.system);
 const mode=allowance.createdOnly?'create':await navigationDialog('Nova Manifestação de Poder',[{id:'special',name:'Escolher uma manifestação especial'},{id:'create',name:'Montar uma manifestação'}]);if(!mode)return;
 if(mode==='create'){const custom=await authorFruitRule('Montar Manifestação de Poder',true,null,night?fruits:[]);if(!custom)return;const item=await learnFruitManifestation(actor,'custom',slot,custom,{originFruitId:custom.originFruitId||''});return item.sheet.render({force:true});}
 const {fruitSpecialAllowed}=await import('./fruit-rules.mjs');
 const choices=FRUIT_MANIFESTATIONS.map(m=>({...m,allowed:night?fruits.some(fr=>fruitSpecialAllowed(m.id,fr,allowance)):fruitSpecialAllowed(m.id,actor.system.fruit,allowance)}));
 const picked=await prompt({window:{title:'Manifestações especiais'},content:`${night?fruitOriginSelect(fruits):''}<div class="op-picker"><input data-op-search type="search" placeholder="Buscar manifestação" aria-label="Buscar manifestação"><span data-op-search-status></span>${choices.map(m=>`<details class="op-pick-entry"><summary><label class="op-checkbox"><input name="manifestation" type="radio" value="${m.id}" ${m.allowed?'required':'disabled'}> ${m.name}${m.allowed?'':' · perfil/categoria incompatível'}</label></summary><p class="op-fruit-book-rule">${esc(m.rules)}</p></details>`).join('')}</div>`,ok:{label:'Escolher',callback:(_e,_b,app)=>{const els=app.element.querySelector('form').elements;return {id:els.manifestation.value,originFruitId:els.originFruitId?.value??''};}}});if(!picked?.id)return;
 const item=await learnFruitManifestation(actor,picked.id,slot,null,{originFruitId:picked.originFruitId});if(['extremo','invulnerabilidade','potencializador'].includes(picked.id))await fruitPowerConfiguration(item);return item;
}
export async function fruitPowerConfiguration(item){
 const c=item.getFlag('oprpg-native','fruitConfig')??{},id=fruitMetadata(item).id;
 const result=await prompt({window:{title:'Configurar '+item.name},content:`${['extremo','potencializador'].includes(id)?`<label>Tipo de dano do fruto<select name="damageType">${options({'':'Escolher tipo',...DAMAGE_TYPES},c.damageType??'')}</select></label>`:''}${id==='invulnerabilidade'?`<label>Proteção<select name="protection">${options({immunity:'Invulnerável a um tipo',resistance:'Resistente a até três tipos'},c.protection??'immunity')}</select></label><fieldset><legend>Tipos protegidos</legend>${Object.entries(DAMAGE_TYPES).filter(([id])=>id!=='true').map(([id,name])=>`<label class="op-checkbox"><input type="checkbox" name="type-${id}" ${c.types?.includes(id)?'checked':''}> ${esc(name)}</label>`).join('')}</fieldset><p class="op-hint">Ataques com Haki, Kairoseki ou inimigo natural ignoram esta proteção.</p>`:''}${id==='elemental'?`<label>Condição condizente com o fruto<select name="condition">${options({'':'Escolher condição',...CONDITIONS},c.condition??'')}</select></label><label>Custo da condição na criação (máximo 2 PP)<input name="conditionCost" type="number" min="0" max="2" value="${c.conditionCost??''}" required></label><p class="op-hint">A escolha da condição e de seu custo deve seguir o livro e as propriedades do fruto. Antes do uso, marque até três criaturas pela mira. Elas só fazem a segunda salvaguarda se forem atingidas ou falharem na primeira.</p>`:''}`,ok:{label:'Salvar padrão',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements,result={...c};if(f.damageType){if(!Object.hasOwn(DAMAGE_TYPES,f.damageType.value))throw new Error('Escolha o tipo de dano do fruto.');result.damageType=f.damageType.value;}if(f.protection){const types=Object.keys(DAMAGE_TYPES).filter(id=>f.namedItem('type-'+id)?.checked);if(types.length<1||types.length>(f.protection.value==='immunity'?1:3))throw new Error('Selecione um tipo invulnerável ou até três resistentes.');Object.assign(result,{protection:f.protection.value,types});}if(f.condition){const cost=Number(f.conditionCost.value);if(!Object.hasOwn(CONDITIONS,f.condition.value)||!Number.isFinite(cost)||cost<0||cost>2)throw new Error('Escolha uma condição de até 2 PP.');Object.assign(result,{condition:f.condition.value,conditionCost:cost});}return result;}}});if(result)await item.setFlag('oprpg-native','fruitConfig',result);
}
export async function fruitPowerMenu(actor,item,{sheetSession=null}={}){
 const mintToken=()=>tokenFromSheetSession(sheetSession);
 const m=fruitMetadata(item);if(!m)return item.sheet.render({force:true});let entries=[];
 const fruits=consumedFruits(actor.system),hasZoan=hasZoanFruit(actor.system),hasMythic=fruits.some(fr=>fr.category==='zoan'&&fr.subtype==='mythical'),hasNonZoanSimple=fruits.some(fr=>fr.category!=='zoan'&&fr.mode==='simple');
 if(m.kind==='point')entries=[{id:'transform',name:'Assumir este Point'},...(FRUIT_POINTS.find(p=>p.id===m.id)?.pp?[{id:'technique',name:'Usar técnica interna'}]:[]),...(m.id==='guard'&&actor.system.progression.level>=12?[{id:'defense',name:'Heavy Defense · 10 PP'}]:[]),...(m.id==='brain'?[{id:'scope-technique',name:'Scope · técnica única'}]:[]),...(m.id==='tail'?[{id:'sweep',name:'Cauda Selvagem · ataque comum em quem estiver a 1,5 m'}]:[]),...(m.id==='scale'?[{id:'projectile',name:'Dragon Lance · ação bônus'}]:[]),...(m.id==='kung-fu'?[{id:'cobra',name:'Estilo da Cobra · 3 usos/descanso longo'}]:[]),...(m.id==='battle'?[{id:'warcry',name:'Warcry · ação bônus (5 usos/descanso curto ou longo)'}]:[]),...(m.id==='corpse'?[{id:'fall-apart',name:'Fall Apart · ataque da parte separada (1d8 + 3)'}]:[]),...(m.id==='hungry'?[{id:'brains',name:'Brains... · ativar frenesi (1 minuto)'},{id:'brains-bite',name:'Brains... · ataque de mordida (4d6 + FOR)'}]:[]),...(m.id==='walking-dead'?[{id:'night-stalker',name:'Night Stalker · teleporte e vantagem no próximo ataque'}]:[]),...(m.id==='prehistoric'&&actor.system.progression.level>=9?[{id:'area',name:'Tempuraudon · Área (Linha 9 m × 1,5 m · 8d8)'}]:[]),...(m.id==='immortal'?[{id:'eternity-survive',name:'Eternity · reação retornar a 1 PV'},{id:'eternity-revive',name:'Eternity · retornar após 30 min (metade PV + 1 exaustão)'}]:[]),...(m.id==='trunk'?[{id:'trunk-boost',name:'Arma de Tromba · +2 dados na próxima técnica'}]:[])];
 if(m.kind==='manifestation')entries=m.id==='orbes'?[{id:'create',name:'Criar orbe · sem ação'},{id:'dismiss',name:'Desfazer orbe · sem ação'},{id:'defensive',name:'Forma Defensiva · reação / 1 orbe'},{id:'offensive',name:'Forma Ofensiva · ação bônus / 1 orbe'},{id:'spatial',name:'Forma Espacial · ação bônus'},{id:'strategic',name:'Forma Estratégica · ação bônus / 1 orbe'}]:m.id==='potencializador'?[{id:'bonus',name:'Preparar dano · ação bônus'},{id:'free',name:'Preparar dano · alternativa sem ação / 5 usos'}]:m.id==='refinada'?[{id:'advantage',name:'Vantagem no ataque da técnica'},{id:'disadvantage',name:'Desvantagem na salvaguarda'},{id:'targets',name:'Escolher criaturas marcadas pela mira'}]:m.id==='elemental'?[{id:'cone',name:'Aumentar cone em 6 m'},{id:'sphere',name:'Aumentar raio em 3 m'},{id:'line',name:'Aumentar comprimento em 12 m'},{id:'width',name:'Aumentar largura em 1,5 m'},{id:'dice',name:'Adicionar um dado de dano'},{id:'condition',name:'Condição elemental · aplicar pela resolução'}]:[];
 if(m.kind==='aspect')entries=m.id==='vigor'?[{id:'heal',name:'Recuperar PV · 1/descanso longo'},{id:'exhaustion',name:'Remover um nível de exaustão · mesma reserva'}]:[{id:'activate',name:'Ativar '+item.name}];
 if(m.kind==='profile'&&m.id==='simple')entries=[{id:'activate',name:'Técnica Preparada · usar isenção de PP'}];
 if(m.kind==='awakening')entries=[{id:'stage',name:fruitAwake(actor)?'Sair do estágio':'Entrar no estágio'},...(!(hasMythic&&fruits.length===1)?[{id:'explosion',name:'Explosão de Poder · recuperar 10 PP'}]:[]),...(hasZoan?[{id:'monstrous',name:'Recuperação Monstruosa · d20 ao cair a 0 PV'}]:[]),...(hasNonZoanSimple?[{id:'forced',name:'Recuperação Forçada · ação bônus / 10 PP'}]:[]),{id:'impetus',name:'Ímpeto Desperto · 3 usos/descanso longo'}];
 if(m.kind==='awakening'&&fruitAwakeningBenefit(actor,'area'))entries.push({id:'area-offensive',name:'Transformação Ofensiva · 5d8 / 1 uso'},{id:'area-varied',name:'Transformação Variada · condição / 1 uso'},{id:'area-spatial',name:'Execução Espacial · 1 uso de Área Afetada'},{id:'area-defense',name:'Transformação Defensiva · +3 CR aos marcados / 1 uso'});
 if(m.id==='custom')entries=[...(item.system.activity.activation!=='passive'?[{id:'native:primary',name:'Usar '+item.name}]:[]),...(item.system.variants??[]).map(v=>({id:'native:'+v.id,name:v.name}))];
 const action=await navigationDialog(item.name,[...entries,{id:'post',name:'Enviar regra completa ao chat'},{id:'effects',name:'Editar efeitos'},{id:'edit',name:'Abrir item'},...(['extremo','invulnerabilidade','potencializador','elemental'].includes(m.id)?[{id:'configure',name:'Configurar padrão'}]:[])],`<p>${m.id==='orbes'?`${fruitState(actor).orbs??0} / ${fruitParameter(actor,'orbes','maximum',0)} orbes`:item.system.source}</p>`);if(!action)return;
 if(action==='post')return postItemDescription(item);if(action==='edit')return item.sheet.render({force:true});if(action==='configure')return fruitPowerConfiguration(item);if(action==='effects'){const effect=[...item.effects][0];return effectEditor(item,effect);}
 if(action.startsWith('native:')){const {activityUseDialog}=await import('./activity-use-ui.mjs');return activityUseDialog(item,{variantId:action.slice(7)==='primary'?null:action.slice(7),sheetToken:mintToken()});}
 if(action==='transform')return setFruitForm(actor,'hybrid',m.id);
 if(action==='stage')return toggleFruitAwakening(actor);
 if(['area-offensive','area-varied'].includes(action)){
  const kind=action.slice(5),previous=actor.items.find(i=>fruitMetadata(i)?.kind==='area-activity'&&fruitMetadata(i).id===kind&&fruitMetadata(i).category===actor.system.fruit.category);let activity=previous;
  if(!activity){const config=await prompt({window:{title:kind==='offensive'?'Configurar Transformação Ofensiva':'Configurar Transformação Variada'},content:`<p>Salve uma vez o atributo da sua técnica e a salvaguarda escolhida pelo Narrador. Marque pela mira as criaturas que deseja afetar e posicione a área de 9 m.</p><label>Atributo usado para sua CD<select name="attribute">${options({'':'Escolher atributo',...ATTRIBUTES},'')}</select></label><label>Salvaguarda escolhida pelo Narrador<select name="saveAttribute">${options({'':'Escolher salvaguarda',...ATTRIBUTES},'')}</select></label>${kind==='offensive'?`<label>Tipo de dano<select name="damageType">${options({'':'Escolher tipo',...DAMAGE_TYPES},'')}</select></label>`:`<label>Condição que suas técnicas podem causar (até 3 PP)<select name="condition">${options({'':'Escolher condição',...CONDITIONS},'')}</select></label><label>Custo da condição em PP<input name="conditionCost" type="number" min="0" max="3" required></label>`}`,ok:{label:'Salvar atividade',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;if(f.condition&&(!f.condition.value||f.conditionCost.value===''||Number(f.conditionCost.value)>3))throw new Error('Escolha uma condição de até 3 PP que sua técnica possa impor.');return {attribute:f.attribute.value,saveAttribute:f.saveAttribute.value,damageType:f.damageType?.value,condition:f.condition?.value};}}});if(!config)return;activity=await fruitAreaTechnique(actor,item,kind,config);}
  const {activityUseDialog}=await import('./activity-use-ui.mjs');return activityUseDialog(activity,{sheetToken:mintToken()});
 }

 if(['technique','defense','scope-technique','projectile','sweep','fall-apart','brains-bite','area'].includes(action)){const activity=await pointTechnique(actor,item,action==='technique'?'primary':action);const {activityUseDialog}=await import('./activity-use-ui.mjs');return activityUseDialog(activity,{sheetToken:mintToken()});}
 if(m.id==='elemental'&&action==='condition'&&!item.getFlag('oprpg-native','fruitConfig')?.condition){await fruitPowerConfiguration(item);if(!item.getFlag('oprpg-native','fruitConfig')?.condition)return;}
 return useFruitPower(actor,item,action);
}
