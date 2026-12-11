import {buildChatRollMeta,cleanUserColor,createAuthorizedChatMessage,isAuthenticatedChatMessage,resolveMessageRollMeta,stripForgedChatDOM} from './chat-auth.mjs';
const DEFAULT_ACTOR_PORTRAIT='icons/svg/mystery-man.svg';

const esc=value=>{
  const text=String(value??'');
  if(globalThis.foundry?.utils?.escapeHTML)return globalThis.foundry.utils.escapeHTML(text);
  return text.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
};

export function rollerBadgeHTML({actorName='',rollerId='',rollerName='',rollerColor=''}={}){
  const cleanUser=String(rollerName??'').trim();
  if(!cleanUser)return '';
  const safeColor=cleanUserColor(rollerColor);
  const actorPart=String(actorName??'').trim();
  const title=actorPart?`Personagem: ${actorPart} · Rolado por: ${cleanUser}`:`Rolado por: ${cleanUser}`;
  const dotHTML=`<span class="op-nautical-roller-dot"${safeColor?` style="--op-user-color:${esc(safeColor)}"`:''} aria-hidden="true"></span>`;
  return `<div class="op-nautical-roller" data-op-roller="${esc(rollerId||cleanUser)}" title="${esc(title)}">${dotHTML}<span class="op-nautical-roller-label">Rolado por: <strong>${esc(cleanUser)}</strong></span></div>`;
}

export const signedBonusText=value=>{
  const n=Math.trunc(Number(value)||0);
  if(n>0)return `+${n}`;
  if(n<0)return `-${Math.abs(n)}`;
  return '+0';
};

export const ROLL_CATEGORIES={
  attack:{label:'ATAQUE',icon:'fa-solid fa-swords'},
  damage:{label:'DANO',icon:'fa-solid fa-burst'},
  healing:{label:'CURA',icon:'fa-solid fa-heart-pulse'},
  attribute:{label:'TESTE DE ATRIBUTO',icon:'fa-solid fa-compass'},
  save:{label:'SALVAGUARDA',icon:'fa-solid fa-shield-halved'},
  skill:{label:'PERÍCIA',icon:'fa-solid fa-feather-pointed'},
  profession:{label:'PROFISSÃO',icon:'fa-solid fa-briefcase'},
  technique:{label:'TÉCNICA',icon:'fa-solid fa-bolt'},
  haki:{label:'HAKI',icon:'fa-solid fa-crown'},
  initiative:{label:'INICIATIVA',icon:'fa-solid fa-anchor'},
  ship:{label:'EMBARCAÇÃO',icon:'fa-solid fa-ship'},
  concentration:{label:'CONCENTRAÇÃO',icon:'fa-solid fa-brain'},
  feature:{label:'CARACTERÍSTICA',icon:'fa-solid fa-scroll'},
  roll:{label:'ROLAGEM',icon:'fa-solid fa-dice-d20'}
};

export function categoryMeta(key,fallbackLabel=''){
  const base=ROLL_CATEGORIES[key]??ROLL_CATEGORIES.roll;
  return {key:key||'roll',label:fallbackLabel||base.label,icon:base.icon};
}

export function inferRollCategory({flavor='',cardMeta=null,itemType='',resolutionKind='',flags={},rawFlags={}}={}){
  if(cardMeta?.category&&ROLL_CATEGORIES[cardMeta.category])return categoryMeta(cardMeta.category);
  if(rawFlags?.core?.initiativeRoll)return categoryMeta('initiative');
  const f=String(flavor??'').toLowerCase();
  if(resolutionKind==='healing')return categoryMeta('healing');
  if(resolutionKind==='attack')return categoryMeta(itemType==='technique'?'technique':'attack');
  if(resolutionKind==='save'&&flags?.operation)return categoryMeta(itemType==='technique'?'technique':'feature');
  if(/iniciativa|initiative/.test(f))return categoryMeta('initiative');
  if(/salvaguarda/.test(f))return categoryMeta('save');
  if(/teste de /.test(f))return categoryMeta('attribute');
  if(/desastre natural|navega[çc][ãa]o|investida do timoneiro|canh[ãa]o|naval/.test(f))return categoryMeta('ship');
  if(/haki|armadura suprema|presen[çc]a esmagadora|previs[ãa]o|clarivid[êe]ncia/.test(f))return categoryMeta('haki');
  if(/concentra[çc][ãa]o/.test(f))return categoryMeta('concentration');
  if(/profiss[ãa]o|resultado profissional|reparo|cirurgia|cozinheiro|m[ée]dico|carpinteiro|navegador|timoneiro/.test(f))return categoryMeta('profession');
  if(/dano|colis[ãa]o|shugan|manto de l[âa]minas|giga-throw|soshark/.test(f))return categoryMeta('damage');
  if(/ataque/.test(f))return categoryMeta('attack');
  if(itemType==='technique'||itemType==='auxiliary')return categoryMeta('technique');
  if(itemType==='hakiTalent')return categoryMeta('haki');
  if(itemType==='profession')return categoryMeta('profession');
  if(itemType==='weapon')return categoryMeta('attack');
  return categoryMeta(f?'skill':'roll');
}

export function cleanActionSubtitle(category,flavor='',itemName=''){
  const raw=String(itemName||flavor||'').trim();
  if(!raw)return category.label==='ROLAGEM'?'Rolagem de Dados':category.label;
  let cleaned=raw
    .replace(/\s*·\s*Com Vantagem\s*$/i,'')
    .replace(/\s*·\s*Com Desvantagem\s*$/i,'')
    .replace(/^(?:Teste|Salvaguarda)\s+de\s+/i,'')
    .trim();
  if(!cleaned)cleaned=raw;
  const prefix=category.label+':';
  if(cleaned.toUpperCase().startsWith(prefix))return cleaned;
  return `${category.label}: ${cleaned}`;
}

export function toRollInstance(raw){
  if(!raw)return null;
  if(typeof raw.toJSON==='function'&&Array.isArray(raw.terms))return raw;
  if(typeof raw==='string'){
    try{
      if(globalThis.Roll?.fromJSON)return Roll.fromJSON(raw);
      raw=JSON.parse(raw);
    }catch{return null;}
  }
  if(typeof raw==='object'){
    if(globalThis.Roll?.fromData&&Array.isArray(raw.terms)){
      try{return Roll.fromData(raw);}catch{}
    }
    return raw;
  }
  return null;
}

export function analyzeAdditiveRoll(raw){
  const roll=toRollInstance(raw);
  if(!roll)return null;
  const terms=roll.terms??[];
  const isNumTerm=t=>t?.constructor?.name==='NumericTerm'||(t?.faces===undefined&&t?.operator===undefined&&Number.isFinite(t?.number)&&!Array.isArray(t?.terms));
  const additive=terms.length>0&&terms.every((term,index)=>(term.faces!==undefined&&terms[index-1]?.operator!=='-')||isNumTerm(term)||['+','-'].includes(term.operator));
  let sign=1,fixedBonus=0;
  if(additive){
    for(const term of terms){
      if(term.operator)sign=term.operator==='-'?-1:1;
      else if(isNumTerm(term))fixedBonus+=sign*Number(term.number);
    }
  }
  const dice=roll.dice??terms.filter(term=>term?.faces!==undefined);
  return {roll,additive,fixedBonus,dice,formula:roll._formula??roll.formula??'',total:Number(roll.total??0)};
}

export function extractRollSummary(rawRolls,{totalOverride=null,naturalOverride=null,advantage=false,disadvantage=false,critical=false,fumble=false,noCritical=false,preferTotalDelta=false}={}){
  const list=(Array.isArray(rawRolls)?rawRolls:[rawRolls]).filter(Boolean).map(analyzeAdditiveRoll).filter(Boolean);
  if(!list.length){
    const total=Number.isFinite(totalOverride)?totalOverride:null;
    const nat=Number.isFinite(naturalOverride)?naturalOverride:null;
    const bonus=total!==null&&nat!==null?total-nat:0;
    return {
      hasRoll:false,total,dieValue:nat,bonus,faces:20,diceCount:nat!==null?1:0,
      keptValues:nat!==null?[nat]:[],droppedValues:[],
      isMultiDice:false,isAdvantage:Boolean(advantage),isDisadvantage:Boolean(disadvantage),
      additive:true,formula:'',isCritical:Boolean(critical&&!noCritical),isFumble:Boolean(fumble&&!(critical&&!noCritical)),
      rolls:[],diceChips:[]
    };
  }
  const allAdditive=list.every(info=>info.additive);
  const rawTotal=list.reduce((sum,info)=>sum+(Number.isFinite(info.total)?info.total:0),0);
  const total=Number.isFinite(totalOverride)?Number(totalOverride):rawTotal;
  const keptValues=[],droppedValues=[],diceChips=[];
  let primaryFaces=0,totalActiveDiceCount=0,activeDiceSum=0,fixedBonusSum=0;
  for(const info of list){
    fixedBonusSum+=info.fixedBonus||0;
    for(const die of info.dice){
      const faces=Number(die.faces)||20;
      if(!primaryFaces)primaryFaces=faces;
      const results=die.results??[];
      const active=results.filter(r=>r.active!==false&&!r.discarded).map(r=>Number(r.result));
      const dropped=results.filter(r=>r.active===false||r.discarded).map(r=>Number(r.result));
      keptValues.push(...active);
      droppedValues.push(...dropped);
      totalActiveDiceCount+=active.length;
      activeDiceSum+=active.reduce((s,v)=>s+v,0);
      diceChips.push({faces,results:results.map(r=>({result:Number(r.result),dropped:r.active===false||Boolean(r.discarded)}))});
    }
  }
  const hasDice=keptValues.length>0||Number.isFinite(naturalOverride);
  const dieValue=Number.isFinite(naturalOverride)
    ?Number(naturalOverride)
    :(keptValues.length?activeDiceSum:null);
  const bonus=dieValue!==null
    ?(allAdditive&&list.length&&rawTotal!==total&&!preferTotalDelta?fixedBonusSum:total-dieValue)
    :0;
  const isAdv=Boolean(advantage||list.some(i=>/\b2?d\d+kh\d*\b/i.test(i.formula)||(droppedValues.length>0&&i.dice[0]?.modifiers?.some?.(m=>/^kh/i.test(m)))));
  const isDis=Boolean(disadvantage||list.some(i=>/\b2?d\d+kl\d*\b/i.test(i.formula)||(droppedValues.length>0&&i.dice[0]?.modifiers?.some?.(m=>/^kl/i.test(m)))));
  const singleD20=primaryFaces===20&&totalActiveDiceCount===1&&list.length===1;
  const singleNatural=singleD20?keptValues[0]:(Number.isFinite(naturalOverride)?Number(naturalOverride):null);
  const resolvedCrit=Boolean(!noCritical&&(critical||(singleD20&&singleNatural===20)));
  const resolvedFumble=Boolean(!resolvedCrit&&(fumble||(singleD20&&singleNatural===1)));
  return {
    hasRoll:true,
    total,
    dieValue,
    bonus,
    faces:primaryFaces||20,
    diceCount:totalActiveDiceCount,
    keptValues,
    droppedValues,
    isMultiDice:totalActiveDiceCount>1||list.length>1,
    isAdvantage:isAdv,
    isDisadvantage:isDis,
    additive:allAdditive,
    formula:list.map(i=>i.formula).filter(Boolean).join(' + '),
    isCritical:resolvedCrit,
    isFumble:resolvedFumble,
    rolls:list,
    diceChips
  };
}

let svgSeq=0;
export function medallionSVG(total,{isCritical=false,isFumble=false}={}){
  const uid=++svgSeq;
  const ringId=`opMedRing${uid}`;
  const innerId=`opMedInner${uid}`;
  const stateClass=isCritical?'is-critical':isFumble?'is-fumble':'';
  const clsAttr=stateClass?` class="${stateClass}"`:'';
  const ringTop=isFumble?'#df7368':'#fce397';
  const ringMid=isFumble?'#9a1f1f':'#c8922f';
  const ringBot=isFumble?'#580b0b':isCritical?'#1a5c32':'#7c5115';
  const innerTop=isCritical?'#1f6d3b':isFumble?'#b51f1f':'#fbf1d5';
  const innerBot=isCritical?'#104423':isFumble?'#6b0e0e':'#dec085';
  const dashStroke=isFumble?'#4b0909':isCritical?'#0c3b1e':'#5e3b10';
  const innerStroke=isFumble?'#f09a93':isCritical?'#7bd39a':'#8a5d1c';
  const anchorStroke=isFumble?'#f5bcb6':isCritical?'#b8efc8':'#6b4513';
  return `<div class="op-nautical-medallion${stateClass?` ${stateClass}`:''}" aria-label="Valor total">
    <svg class="op-nautical-medallion-svg" viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="${ringId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${ringTop}"/>
          <stop offset="45%" stop-color="${ringMid}"/>
          <stop offset="100%" stop-color="${ringBot}"/>
        </linearGradient>
        <radialGradient id="${innerId}" cx="42%" cy="34%" r="65%">
          <stop offset="0%" stop-color="${innerTop}"/>
          <stop offset="100%" stop-color="${innerBot}"/>
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="53" fill="none" stroke="url(#${ringId})" stroke-width="8"/>
      <circle cx="60" cy="60" r="47" fill="none" stroke="${dashStroke}" stroke-width="1.5" stroke-dasharray="4 3"/>
      <circle cx="60" cy="60" r="44" fill="url(#${innerId})" stroke="${innerStroke}" stroke-width="2"/>
      <polygon points="60,4 64,13 60,16 56,13" fill="url(#${ringId})" stroke="${dashStroke}" stroke-width="0.9"/>
      <polygon points="60,116 64,107 60,104 56,107" fill="url(#${ringId})" stroke="${dashStroke}" stroke-width="0.9"/>
      <polygon points="4,60 13,56 16,60 13,64" fill="url(#${ringId})" stroke="${dashStroke}" stroke-width="0.9"/>
      <polygon points="116,60 107,56 104,60 107,64" fill="url(#${ringId})" stroke="${dashStroke}" stroke-width="0.9"/>
      <path d="M56 101 v-7 m-4 3.5 a4 4 0 0 0 8 0" fill="none" stroke="${anchorStroke}" stroke-width="1.4" stroke-linecap="round"/>
      ${isFumble?'<path d="M25 32 L40 44 L34 52 M92 74 L78 65 L83 56" fill="none" stroke="rgba(255,196,190,0.42)" stroke-width="1.4" stroke-linecap="round"/>':''}
    </svg>
    <strong${clsAttr}>${esc(total??'—')}</strong>
  </div>`;
}

function diePolygonAndFacets(faces){
  if(faces===4)return {
    outer:'50,7 93,86 7,86',
    facets:'<line x1="50" y1="7" x2="50" y2="86"/><line x1="7" y1="86" x2="50" y2="56"/><line x1="93" y1="86" x2="50" y2="56"/>',
    inner:'50,24 74,73 26,73'
  };
  if(faces===6)return {
    outer:'18,16 82,16 88,50 82,84 18,84 12,50',
    facets:'<polyline points="25,25 75,25 75,75 25,75 25,25"/><line x1="18" y1="16" x2="25" y2="25"/><line x1="82" y1="16" x2="75" y2="25"/><line x1="82" y1="84" x2="75" y2="75"/><line x1="18" y1="84" x2="25" y2="75"/>',
    inner:'25,25 75,25 75,75 25,75'
  };
  if(faces===8)return {
    outer:'50,5 91,50 50,95 9,50',
    facets:'<polyline points="50,5 71,50 50,95 29,50 50,5"/><line x1="9" y1="50" x2="91" y2="50"/>',
    inner:'50,20 74,50 50,80 26,50'
  };
  if(faces===10||faces===100)return {
    outer:'50,5 90,42 74,88 26,88 10,42',
    facets:'<polyline points="50,5 72,46 50,90 28,46 50,5"/><line x1="10" y1="42" x2="90" y2="42"/>',
    inner:'50,21 72,46 50,75 28,46'
  };
  if(faces===12)return {
    outer:'50,6 76,14 92,36 92,64 76,86 50,94 24,86 8,64 8,36 24,14',
    facets:'<polygon points="50,23 73,39 64,68 36,68 27,39"/><line x1="50" y1="6" x2="50" y2="23"/><line x1="92" y1="36" x2="73" y2="39"/><line x1="76" y1="86" x2="64" y2="68"/><line x1="24" y1="86" x2="36" y2="68"/><line x1="8" y1="36" x2="27" y2="39"/>',
    inner:'50,23 73,39 64,68 36,68 27,39'
  };
  return {
    outer:'50,5 89,27 89,73 50,95 11,73 11,27',
    facets:'<polygon points="50,18 76,65 24,65"/><line x1="50" y1="5" x2="50" y2="18"/><line x1="89" y1="27" x2="50" y2="18"/><line x1="11" y1="27" x2="50" y2="18"/><line x1="89" y1="27" x2="76" y2="65"/><line x1="89" y1="73" x2="76" y2="65"/><line x1="50" y1="95" x2="76" y2="65"/><line x1="50" y1="95" x2="24" y2="65"/><line x1="11" y1="73" x2="24" y2="65"/><line x1="11" y1="27" x2="24" y2="65"/>',
    inner:'50,18 76,65 24,65'
  };
}

export function crimsonDieSVG(dieValue,{faces=20,isMultiDice=false,isCritical=false,isFumble=false}={}){
  const uid=++svgSeq;
  const fillId=`opDieFill${uid}`;
  const shape=diePolygonAndFacets(isMultiDice?12:faces);
  const label=isMultiDice?'DADOS':`d${faces||20}`;
  const stateClass=isCritical?'is-critical':isFumble?'is-fumble':'';
  return `<div class="op-nautical-die ${stateClass}" aria-label="${esc(label)} natural">
    <svg class="op-nautical-die-svg" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id="${fillId}" x1="15%" y1="10%" x2="85%" y2="95%">
          <stop offset="0%" stop-color="${isFumble?'#681414':'#ad281e'}"/>
          <stop offset="52%" stop-color="${isFumble?'#3d0b0c':'#781713'}"/>
          <stop offset="100%" stop-color="${isFumble?'#210506':'#4b0b09'}"/>
        </linearGradient>
      </defs>
      <polygon points="${shape.outer}" fill="url(#${fillId})" stroke="#dfb459" stroke-width="2.3" stroke-linejoin="round"/>
      <polygon points="${shape.inner}" fill="rgba(45,6,6,0.28)"/>
      <g fill="none" stroke="rgba(227,181,82,0.52)" stroke-width="1.25" stroke-linejoin="round">${shape.facets}</g>
    </svg>
    <span class="op-nautical-die-value">${esc(dieValue??'—')}</span>
    <span class="op-nautical-die-tag">${esc(label)}</span>
  </div>`;
}

export function rivetsHTML(){
  return '<span class="op-nautical-rivet is-tl" aria-hidden="true"></span><span class="op-nautical-rivet is-tr" aria-hidden="true"></span><span class="op-nautical-rivet is-bl" aria-hidden="true"></span><span class="op-nautical-rivet is-br" aria-hidden="true"></span>';
}

export function collectChromeNodes(root){
  if(!root||typeof root.querySelector!=='function')return null;
  const chrome=root.querySelector('.op-nautical-chrome');
  if(!chrome)return null;
  return {
    whisper:chrome.querySelector('.whisper-to')??null,
    timestamp:chrome.querySelector('.message-timestamp')??null,
    deleteBtn:chrome.querySelector('.message-delete, [data-action="deleteMessage"]')??null
  };
}

export function integrateFoundryChatChrome(message,host,cardEl,preserved=null){
  if(!host||!cardEl||!isAuthenticatedChatMessage(message))return false;
  if(typeof host.querySelector!=='function'||typeof cardEl.querySelector!=='function')return false;
  const msgHeader=host.querySelector('.message-header');
  const existingChrome=cardEl.querySelector('.op-nautical-chrome');
  const whisper=preserved?.whisper
    ??existingChrome?.querySelector('.whisper-to')
    ??msgHeader?.querySelector('.whisper-to')
    ??null;
  const timestamp=preserved?.timestamp
    ??existingChrome?.querySelector('.message-timestamp')
    ??msgHeader?.querySelector('.message-timestamp')
    ??null;
  const deleteBtn=preserved?.deleteBtn
    ??existingChrome?.querySelector('.message-delete, [data-action="deleteMessage"]')
    ??msgHeader?.querySelector('.message-delete, [data-action="deleteMessage"]')
    ??null;

  host.classList?.add('op-has-nautical-card','op-has-integrated-chrome');

  if(!whisper&&!timestamp&&!deleteBtn)return Boolean(msgHeader);

  let chrome=existingChrome;
  const doc=cardEl.ownerDocument??globalThis.document;
  if(!chrome&&doc?.createElement&&typeof cardEl.insertBefore==='function'){
    chrome=doc.createElement('div');
    chrome.className='op-nautical-chrome';
    chrome.dataset.opChrome='true';
    const anchor=cardEl.querySelector('.op-nautical-header')??cardEl.firstChild;
    cardEl.insertBefore(chrome,anchor);
  }
  if(!chrome)return Boolean(msgHeader);

  let left=chrome.querySelector('.op-nautical-chrome-left');
  if(whisper&&!left&&doc?.createElement&&typeof chrome.appendChild==='function'){
    left=doc.createElement('div');
    left.className='op-nautical-chrome-left';
    chrome.insertBefore?.(left,chrome.firstChild)??chrome.appendChild(left);
  }
  if(whisper&&left&&typeof left.appendChild==='function'&&whisper.parentNode!==left){
    left.appendChild(whisper);
  }

  let right=chrome.querySelector('.op-nautical-chrome-right');
  if((timestamp||deleteBtn)&&!right&&doc?.createElement&&typeof chrome.appendChild==='function'){
    right=doc.createElement('div');
    right.className='op-nautical-chrome-right';
    chrome.appendChild(right);
  }
  if(right&&typeof right.appendChild==='function'){
    if(timestamp&&timestamp.parentNode!==right)right.appendChild(timestamp);
    if(deleteBtn&&deleteBtn.parentNode!==right)right.appendChild(deleteBtn);
  }
  return true;
}

export function renderNauticalRollCardHTML({
  actorId='',
  actorName='',
  actorImg='',
  rollerId='',
  rollerName='',
  rollerColor='',
  category='roll',
  categoryLabel='',
  subtitle='',
  total=null,
  dieValue=null,
  bonus=0,
  faces=20,
  diceCount=1,
  isMultiDice=false,
  isAdvantage=false,
  isDisadvantage=false,
  isCritical=false,
  isFumble=false,
  diceChips=[],
  keptValues=[],
  droppedValues=[],
  formula='',
  additive=true,
  checkOutcome=null,
  actionableNotes=[],
  statusNotes=[],
  sourceSections=[],
  descriptionHTML='',
  footerButtonsHTML='',
  extraBodyHTML='',
  toolsHTML='',
  articleClass='',
  ariaLabel='',
  modeSelectHTML='',
  hitsHTML='',
  areaHTML='',
  applyBarHTML='',
  blindControl=false,
  damageTypeBadge='',
  sectionLabel=''
}={}){
  const cat=categoryMeta(category,categoryLabel);
  const portrait=actorImg||DEFAULT_ACTOR_PORTRAIT;
  const heading=String(actorName||'Aventureiro').trim()||'Aventureiro';
  const bannerText=subtitle||cat.label;
  const stateCls=isCritical?'is-critical':isFumble?'is-fumble':'';
  const bonusDisplay=signedBonusText(bonus);

  const advIndicator=droppedValues.length
    ?`<div class="op-nautical-die-rolls" title="${isAdvantage?'Vantagem (maior mantido)':isDisadvantage?'Desvantagem (menor mantido)':'Dados mantidos/descartados'}">${keptValues.map(v=>`<b>${esc(v)}</b>`).join(' ')} ${droppedValues.map(v=>`<s>${esc(v)}</s>`).join(' ')}</div>`
    :'';

  const bonusBlock=dieValue!==null&&additive
    ?`<div class="op-nautical-bonus-plaque"><span class="op-chat-bonus" title="Bônus fixos">${esc(bonusDisplay)}</span></div>`
    :(!additive&&formula?`<div class="op-nautical-bonus-plaque"><small class="op-chat-formula">${esc(formula)}</small></div>`:'');

  const critBanner=isCritical
    ?`<div class="op-nautical-state-banner is-critical" role="status"><span class="op-chat-crit-pill"><i class="fa-solid fa-swords" aria-hidden="true"></i> CRÍTICO!</span></div>`
    :isFumble
      ?`<div class="op-nautical-state-banner is-fumble" role="status"><span class="op-chat-fumble-pill"><i class="fa-solid fa-skull" aria-hidden="true"></i> FALHA CRÍTICA!</span></div>`
      :'';

  const outcomeParts=[];
  if(checkOutcome&&typeof checkOutcome==='object'){
    const dc=Number(checkOutcome.difficulty??0);
    if(dc>0||checkOutcome.forcedSuccess){
      const ok=Boolean(checkOutcome.success);
      outcomeParts.push(`<span class="op-nautical-outcome-badge ${ok?'is-success':'is-failure'}" role="status"><i class="fa-solid ${ok?'fa-circle-check':'fa-circle-xmark'}" aria-hidden="true"></i><span>${ok?'SUCESSO':'FALHA'}</span></span>`);
      if(dc>0)outcomeParts.push(`<span class="op-nautical-outcome-dc">CD ${esc(dc)}</span>`);
    }
    if(checkOutcome.advantage&&!checkOutcome.disadvantage){
      outcomeParts.push(`<span class="op-nautical-mode-pill is-advantage"><i class="fa-solid fa-angles-up" aria-hidden="true"></i><span>Vantagem</span></span>`);
    }else if(checkOutcome.disadvantage&&!checkOutcome.advantage){
      outcomeParts.push(`<span class="op-nautical-mode-pill is-disadvantage"><i class="fa-solid fa-angles-down" aria-hidden="true"></i><span>Desvantagem</span></span>`);
    }
    if(checkOutcome.minTenApplied){
      outcomeParts.push(`<span class="op-nautical-mode-pill is-floor" title="Resultado Profissional: mínimo 10 no d20">Mín. 10</span>`);
    }
    if(checkOutcome.forcedSuccess){
      outcomeParts.push(`<span class="op-nautical-mode-pill is-floor" title="Sucesso garantido pela graduação">Garantido</span>`);
    }
  }
  const outcomeRow=outcomeParts.length?`<div class="op-nautical-outcome-row">${outcomeParts.join('')}</div>`:'';

  const notesList=actionableNotes.length
    ?`<ul class="op-chat-actionable op-nautical-actionable">${actionableNotes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`
    :'';

  const statusList=statusNotes.length
    ?statusNotes.map(n=>`<p class="op-chat-status">${esc(n)}</p>`).join('')
    :'';

  const diceDetailHTML=diceChips.length
    ?`<div class="op-chat-breakdown">${formula?`<small class="op-chat-formula">${esc(formula)}</small>`:''}<div>${diceChips.map(d=>`<span class="op-chat-dice"><small>d${esc(d.faces)}</small> ${d.results.map(r=>r.dropped?`<s title="Descartado">${esc(r.result)}</s>`:`<b>${esc(r.result)}</b>`).join(' ')}</span>`).join('')}</div>${additive?`<small>Bônus fixos: <b>${esc(bonusDisplay)}</b></small>`:''}</div>`
    :(formula?`<div class="op-chat-breakdown"><small class="op-chat-formula">${esc(formula)}</small></div>`:'');

  const sourcesHTML=(!blindControl&&(sourceSections.length||diceDetailHTML))
    ?`<details class="op-chat-drawer" data-op-sources-drawer><summary><i class="fa-solid fa-folder-open" aria-hidden="true"></i><span>Detalhes / Fontes</span></summary><div class="op-chat-drawer-body">${diceDetailHTML}${sourceSections.map(sec=>`<div class="op-chat-drawer-section">${sec.heading?`<h4 class="op-chat-drawer-heading">${esc(sec.heading)}</h4>`:''}${sec.rows?.length?`<dl class="op-chat-source-list">${sec.rows.map(r=>`<dt class="op-chat-source-val">${esc(r.value)}</dt><dd class="op-chat-source-label">${esc(r.source)}${r.type?` <span class="op-chat-source-type">${esc(r.type)}</span>`:''}</dd>`).join('')}</dl>`:''}${sec.notes?.length?`<ul class="op-chat-drawer-notes">${sec.notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}</div>`).join('')}</div></details>`
    :'';

  const cleanDesc=String(descriptionHTML??'').trim();
  const descHTML=(!blindControl&&cleanDesc)
    ?`<details class="op-chat-drawer op-chat-desc-drawer" data-op-description-drawer><summary><i class="fa-solid fa-scroll" aria-hidden="true"></i><span>Descrição</span></summary><div class="op-chat-drawer-body op-nautical-description">${cleanDesc}</div></details>`
    :'';

  const stageHTML=blindControl
    ?`<div class="op-nautical-blind-box"><i class="fa-solid fa-eye-slash" aria-hidden="true"></i><span>Rolagem oculta enviada ao Narrador.</span></div>`
    :`<div class="op-nautical-stage">
        <div class="op-nautical-results-wrap">
          <section class="op-nautical-grid" ${sectionLabel?`aria-label="${esc(sectionLabel)}"`:''}>
            <div class="op-nautical-col-total">${medallionSVG(total,{isCritical,isFumble})}${damageTypeBadge?`<span class="op-nautical-damage-type">${esc(damageTypeBadge)}</span>`:''}</div>
            <div class="op-nautical-divider" aria-hidden="true"></div>
            <div class="op-nautical-col-die">${crimsonDieSVG(dieValue,{faces,isMultiDice,isCritical,isFumble})}${advIndicator}${bonusBlock}</div>
          </section>
          ${critBanner}${outcomeRow}${notesList}
        </div>
      </div>`;

  const rollerHTML=rollerBadgeHTML({actorName:heading,rollerId,rollerName,rollerColor});
  const actorAttr=actorId?` data-op-actor-id="${esc(actorId)}"`:'';

  return `<article class="op-nautical-card ${stateCls} ${articleClass}"${actorAttr} aria-label="${esc(ariaLabel||bannerText)}">
    ${rivetsHTML()}
    <header class="op-nautical-header">
      <div class="op-nautical-portrait-frame"><img src="${esc(portrait)}" alt="${esc(heading)}" loading="lazy"></div>
      <div class="op-nautical-title-stack">
        <h3 class="op-nautical-actor-name">${esc(heading)}</h3>
        ${rollerHTML}
        <div class="op-nautical-ribbon"><i class="${esc(cat.icon)}" aria-hidden="true"></i><span>${esc(bannerText)}</span></div>
      </div>
    </header>
    <div class="op-chat-body op-nautical-body">
      ${stageHTML}
      ${extraBodyHTML}
      ${hitsHTML}
      ${areaHTML}
      ${applyBarHTML}
      ${statusList}
      ${modeSelectHTML}
      ${toolsHTML}
      ${sourcesHTML}
      ${descHTML}
      ${footerButtonsHTML?`<footer class="op-nautical-footer">${footerButtonsHTML}</footer>`:''}
    </div>
  </article>`;
}

export function renderPrivateNauticalCardHTML(authorName='Jogador',flavor='',{actorName='',rollerId='',rollerColor=''}={}){
  const label=flavor||`${authorName} rolou em segredo.`;
  const heading=String(actorName||authorName||'Jogador').trim()||'Jogador';
  const rollerHTML=rollerBadgeHTML({actorName:heading,rollerId,rollerName:authorName,rollerColor});
  return `<article class="op-nautical-card is-private" aria-label="Rolagem privada">
    ${rivetsHTML()}
    <header class="op-nautical-header">
      <div class="op-nautical-portrait-frame"><img src="${DEFAULT_ACTOR_PORTRAIT}" alt="${esc(heading)}"></div>
      <div class="op-nautical-title-stack">
        <h3 class="op-nautical-actor-name">${esc(heading)}</h3>
        ${rollerHTML}
        <div class="op-nautical-ribbon"><i class="fa-solid fa-eye-slash" aria-hidden="true"></i><span>${esc(label)}</span></div>
      </div>
    </header>
    <div class="op-chat-body op-nautical-body">
      <div class="op-nautical-stage">
        <div class="op-nautical-results-wrap">
          <section class="op-nautical-grid">
            <div class="op-nautical-col-total">${medallionSVG('?')}</div>
            <div class="op-nautical-divider" aria-hidden="true"></div>
            <div class="op-nautical-col-die">${crimsonDieSVG('?',{faces:20})}</div>
          </section>
        </div>
      </div>
    </div>
  </article>`;
}

export function buildRollCardPayload(rawRolls,{
  actor=null,
  speaker=null,
  flavor='',
  flags={},
  rawFlags={},
  meta=null
}={}){
  const rollMeta=flags?.rollCard??{};
  const selectedRolls=Number.isInteger(rollMeta.primaryRollIndex)&&Array.isArray(rawRolls)&&rawRolls[rollMeta.primaryRollIndex]
    ?[rawRolls[rollMeta.primaryRollIndex]]
    :rawRolls;
  const summary=extractRollSummary(selectedRolls,{
    totalOverride:rollMeta.totalOverride,
    naturalOverride:rollMeta.naturalOverride,
    advantage:rollMeta.advantage,
    disadvantage:rollMeta.disadvantage,
    critical:rollMeta.critical,
    fumble:rollMeta.fumble,
    noCritical:rollMeta.noCritical,
    preferTotalDelta:rollMeta.preferTotalDelta
  });
  const category=inferRollCategory({
    flavor,
    cardMeta:rollMeta,
    itemType:rollMeta.itemType??'',
    resolutionKind:rollMeta.resolutionKind??'',
    flags,
    rawFlags
  });
  const actorId=meta?.actorId||rollMeta.actorId||actor?.id||speaker?.actor||'';
  const actorName=meta?.actorName||rollMeta.actorName||actor?.name||speaker?.alias||'Aventureiro';
  const actorImg=meta?.actorImg||rollMeta.actorImg||actor?.img||DEFAULT_ACTOR_PORTRAIT;
  const rollerId=meta?.userId||rollMeta.rollerId||'';
  const rollerName=meta?.userName||rollMeta.rollerName||'';
  const rollerColor=meta?.userColor||rollMeta.rollerColor||'';
  const subtitle=rollMeta.subtitle||cleanActionSubtitle(category,flavor,rollMeta.title);
  const sourceSections=[];
  if(Array.isArray(rollMeta.sources)&&rollMeta.sources.length){
    sourceSections.push({heading:rollMeta.sourcesHeading||'Origens',rows:rollMeta.sources,notes:rollMeta.sourceNotes??[]});
  }else if(Array.isArray(rollMeta.sourceNotes)&&rollMeta.sourceNotes.length){
    sourceSections.push({heading:'Detalhes',rows:[],notes:rollMeta.sourceNotes});
  }
  return {
    actorId,
    actorName,
    actorImg,
    rollerId,
    rollerName,
    rollerColor,
    category:category.key,
    categoryLabel:category.label,
    subtitle,
    total:summary.total,
    dieValue:summary.dieValue,
    bonus:summary.bonus,
    faces:summary.faces,
    diceCount:summary.diceCount,
    isMultiDice:summary.isMultiDice,
    isAdvantage:summary.isAdvantage,
    isDisadvantage:summary.isDisadvantage,
    isCritical:summary.isCritical,
    isFumble:summary.isFumble,
    diceChips:summary.diceChips,
    keptValues:summary.keptValues,
    droppedValues:summary.droppedValues,
    formula:summary.formula,
    additive:summary.additive,
    checkOutcome:rollMeta.checkOutcome??null,
    actionableNotes:rollMeta.actionableNotes??[],
    statusNotes:rollMeta.statusNotes??[],
    sourceSections,
    descriptionHTML:rollMeta.descriptionHTML??''
  };
}

export async function enhanceNauticalRollMessage(message,html){
  if(!html)return;
  const host=typeof html.closest==='function'?html:html.querySelector?.('.message-content')?.closest?.('li.chat-message')??html;
  const contentBox=html.classList?.contains?.('message-content')?html:html.querySelector?.('.message-content')??html;
  if(!contentBox)return;
  if(!isAuthenticatedChatMessage(message)){
    await stripForgedChatDOM(message,contentBox,host);
    return;
  }
  const meta=resolveMessageRollMeta(message,message.speakerActor??null);
  if(contentBox.querySelector('.op-activity-chat')){
    host.classList?.add('op-has-nautical-card');
    if(meta.userName&&!contentBox.querySelector?.('[data-op-roller]')){
      const ribbon=contentBox.querySelector?.('.op-nautical-title-stack .op-nautical-ribbon');
      if(typeof ribbon?.insertAdjacentHTML==='function'){
        ribbon.insertAdjacentHTML('beforebegin',rollerBadgeHTML({actorName:meta.actorName,rollerId:meta.userId,rollerName:meta.userName,rollerColor:meta.userColor}));
      }
    }
    return;
  }
  const flags=message.flags?.['oprpg-native']??{};
  if(message?.isRoll&&message.rolls?.length&&flags.rollCard){
    host.classList?.add('op-has-nautical-card');

    if(!message.isContentVisible){
      const authorName=meta.userName||message.author?.name||message.alias||'Jogador';
      contentBox.innerHTML=renderPrivateNauticalCardHTML(authorName,message.flavor||'Rolagem privada',{actorName:meta.actorName,rollerId:meta.userId,rollerColor:meta.userColor});
      integrateFoundryChatChrome(message,host,contentBox.querySelector?.('.op-nautical-card'));
      return;
    }

    const actor=message.speakerActor??(message.speaker?.actor?globalThis.game?.actors?.get?.(message.speaker.actor):null)??null;
    const payload=buildRollCardPayload(message.rolls,{
      actor,
      speaker:message.speaker,
      flavor:message.flavor??'',
      flags,
      rawFlags:message.flags??{},
      meta
    });

    if(!payload.descriptionHTML&&flags.rollCard?.itemUUID&&typeof globalThis.fromUuid==='function'){
      try{
        const item=await fromUuid(flags.rollCard.itemUUID);
        if(item){
          const {enrichedItemDescription}=await import('./item-description.mjs');
          payload.descriptionHTML=await enrichedItemDescription(item,{secrets:false});
        }
      }catch{}
    }

    contentBox.innerHTML=renderNauticalRollCardHTML(payload);
    integrateFoundryChatChrome(message,host,contentBox.querySelector?.('.op-nautical-card'));
    return;
  }

  const existingNautical=contentBox.querySelector('.op-nautical-card');
  if(existingNautical){
    host.classList?.add('op-has-nautical-card');
    if(meta.userName&&!contentBox.querySelector?.('[data-op-roller]')){
      const ribbon=contentBox.querySelector?.('.op-nautical-title-stack .op-nautical-ribbon');
      if(typeof ribbon?.insertAdjacentHTML==='function'){
        ribbon.insertAdjacentHTML('beforebegin',rollerBadgeHTML({actorName:meta.actorName,rollerId:meta.userId,rollerName:meta.userName,rollerColor:meta.userColor}));
      }
    }
    integrateFoundryChatChrome(message,host,existingNautical);
  }
}

export function nauticalNoticeCardHTML({
  actor=null,
  speaker=null,
  title='Registro',
  subtitle='',
  category='feature',
  lines=[],
  trigger='',
  detailsHTML='',
  meta=null
}={}){
  const cat=categoryMeta(category);
  const actorId=meta?.actorId||actor?.id||speaker?.actor||'';
  const actorName=meta?.actorName||actor?.name||speaker?.alias||'Aventureiro';
  const actorImg=meta?.actorImg||actor?.img||DEFAULT_ACTOR_PORTRAIT;
  const user=globalThis.game?.user??null;
  const rollerId=meta?.userId||user?.id||'';
  const rollerName=meta?.userName||user?.name||'';
  const rollerColor=meta?.userColor||user?.color?.css||user?.color||'';
  const rollerHTML=rollerBadgeHTML({actorName,rollerId,rollerName,rollerColor});
  const ribbonText=String(subtitle||'').trim()||`${cat.label}: ${title}`;
  const cleanLines=(Array.isArray(lines)?lines:[lines]).map(l=>String(l??'').trim()).filter(Boolean);
  const triggerText=String(trigger??'').trim();
  const triggerHTML=triggerText
    ?`<p class="op-chat-status op-nautical-notice-trigger"><strong>Gatilho:</strong> ${esc(triggerText)}</p>`
    :'';
  const linesHTML=cleanLines.map(line=>`<p class="op-chat-status">${esc(line)}</p>`).join('');
  const cleanDetails=String(detailsHTML??'').trim();
  const drawerHTML=cleanDetails
    ?`<details class="op-chat-drawer op-chat-desc-drawer" data-op-description-drawer><summary><i class="fa-solid fa-scroll" aria-hidden="true"></i><span>Regras / Detalhes</span></summary><div class="op-chat-drawer-body op-nautical-description">${cleanDetails}</div></details>`
    :'';
  return `<article class="op-activity-chat op-nautical-card op-nautical-notice-card"${actorId?` data-op-actor-id="${esc(actorId)}"`:''} aria-label="${esc(title)}">
    ${rivetsHTML()}
    <header class="op-nautical-header">
      <div class="op-nautical-portrait-frame"><img src="${esc(actorImg)}" alt="${esc(actorName)}" loading="lazy"></div>
      <div class="op-nautical-title-stack">
        <h3 class="op-nautical-actor-name">${esc(actorName)}</h3>
        ${rollerHTML}
        <div class="op-nautical-ribbon"><i class="${esc(cat.icon)}" aria-hidden="true"></i><span>${esc(ribbonText)}</span></div>
      </div>
    </header>
    <div class="op-chat-body op-nautical-body">
      ${triggerHTML}
      ${linesHTML}
      ${drawerHTML}
    </div>
  </article>`;
}

export async function postNauticalNotice(actor,{
  title='Registro',
  subtitle='',
  category='feature',
  text='',
  lines=[],
  trigger='',
  detailsHTML='',
  roll=null,
  flags={},
  useRollMode=false
}={}){
  if(typeof globalThis.ChatMessage==='undefined')return null;
  const speaker=ChatMessage.getSpeaker({actor});
  const resolvedLines=[
    ...(String(text??'').trim()?[String(text).trim()]:[]),
    ...(Array.isArray(lines)?lines:[lines]).map(l=>String(l??'').trim()).filter(Boolean)
  ];
  const meta=actor?buildChatRollMeta(actor):null;
  const extraOpFlags=flags?.['oprpg-native']??{};

  if(roll){
    if(typeof roll.evaluate==='function'&&!roll._evaluated){
      await roll.evaluate();
    }
    const statusNotes=[
      ...(String(trigger??'').trim()?[`Gatilho: ${String(trigger).trim()}`]:[]),
      ...resolvedLines
    ];
    const data={
      speaker,
      flavor:title,
      rolls:[typeof roll.toJSON==='function'?roll.toJSON():roll],
      flags:{
        ...flags,
        'oprpg-native':{
          ...extraOpFlags,
          rollCard:{
            category,
            title,
            subtitle:subtitle||undefined,
            actorId:actor?.id??'',
            actorName:actor?.name??speaker?.alias??'Aventureiro',
            actorImg:actor?.img||DEFAULT_ACTOR_PORTRAIT,
            statusNotes,
            descriptionHTML:String(detailsHTML??'').trim()
          }
        }
      }
    };
    if(useRollMode&&typeof ChatMessage.applyRollMode==='function')ChatMessage.applyRollMode(data,globalThis.game?.settings?.get?.('core','rollMode')??'publicroll');
    else ChatMessage.applyMode?.(data);
    return globalThis.game?.user
      ?createAuthorizedChatMessage(data,{actor})
      :ChatMessage.create(data);
  }

  const content=nauticalNoticeCardHTML({actor,speaker,title,subtitle,category,lines:resolvedLines,trigger,detailsHTML,meta});
  const data={
    speaker,
    content,
    ...(Object.keys(flags).length?{flags}:{})
  };
  if(useRollMode&&typeof ChatMessage.applyRollMode==='function')ChatMessage.applyRollMode(data,globalThis.game?.settings?.get?.('core','rollMode')??'publicroll');
  else ChatMessage.applyMode?.(data);
  return globalThis.game?.user
    ?createAuthorizedChatMessage(data,{actor})
    :ChatMessage.create(data);
}
