export const rangedKey=item=>item?.system?.origin==='official'&&item.system.tags?.includes('style:atirador')?item.system.identifier:null;
export const rangedTargets=new Set(['ultimo-recurso','stunning-shot','execucao','zona-do-atirador','covering','quick-fire','tiro-de-advertencia','saida-forcada','mira-cruel','headshot']);

export function ranged(item){
 const id=rangedKey(item),book=item.flags?.['oprpg-native']?.bookTechnique;
 if(!book||!id)return item;
 const {activity,resolution}=item.system;
 if(rangedTargets.has(id))book.resolution.techniqueTarget=true;
 if(id==='stunning-shot')Object.assign(book.resolution,{secondaryStatus:'stunned',secondaryStatusNextTurn:true});
 if(id==='execucao')book.resolution.executeBelow=150;
 if(id==='acerto-debilitante'||id==='quick-draw'){
  resolution.kind='utility';
  if(id==='quick-draw'){activity.damageFormula='';activity.area={shape:'none'};}
 }
 if(id==='overwatch'){
  Object.assign(activity,{area:{shape:'circle',distance:3},ammunitionCost:0});
  book.resolution.manualRegion=true;
 }
 if(resolution.kind==='utility'){
  delete resolution.saveAttribute;
  delete resolution.onSave;
  delete resolution.addAttributeToAttack;
  delete resolution.damageType;
 }else if(resolution.kind==='save'){
  delete resolution.addAttributeToAttack;
 }else if(resolution.kind==='attack'){
  delete resolution.onSave;
  if(['covering','execucao','tiro-certeiro','zona-do-atirador','headshot'].includes(id)){
   delete resolution.saveAttribute;
  }
 }
 for(const variant of item.system.variants??[]){
  if(!variant?.resolution)continue;
  if(variant.resolution.kind==='save'){
   delete variant.resolution.addAttributeToAttack;
   delete variant.resolution.saveDisadvantage;
  }else if(variant.resolution.kind==='attack'){
   delete variant.resolution.onSave;
  }else if(variant.resolution.kind==='utility'){
   delete variant.resolution.saveAttribute;
   delete variant.resolution.onSave;
   delete variant.resolution.addAttributeToAttack;
  }
 }
 return item;
}


export function keyOf(item){return item.system?.origin==='official'&&['technique','auxiliary'].includes(item.type)&&
  item.system.tags?.some(tag=>['style:aventureiro','style:ninja','style:okama-kenpo'].includes(tag))?item.system.identifier:null;}
export function targetsActor(key){return ['ninpo-kanashibari-no-jutsu','grand-fouette-ano-natsu-no-hi-no-memoir',
  'ninpo-kintama-tsubushi','whiplash','prison-whip','power-whip','newkama-kenpo-ogi-mudade-shori-ken',
  'laco-de-dominacao','pain-whip','ballet-chop','conforto','keri-pointe','furia-okama'].includes(key);}

export function special(item){
  const key=keyOf(item),book=item.flags?.['oprpg-native']?.bookTechnique;
  if(!book||!targetsActor(key))return item;
  book.resolution.techniqueTarget=true;
  if(key==='whiplash'&&book.variants?.['golpe-focado'])book.variants['golpe-focado'].techniqueTarget=true;
  if(key==='laco-de-dominacao')item.system.activity.damageFormula='3d8';
  if(key==='grand-fouette-ano-natsu-no-hi-no-memoir')delete book.resolution.secondarySaveAttribute;
  return item;
}


const styles={
  brutamontes:['shinsoku-hakujaku','kosanze-ragnaraku','mahoroba','yamantaka','raimei-hakke','gundari-ryuseigun','oni-no-youna'],
  espadachim:['ittoryu-baki','ittoryu-dai-shinkan','kamusari','kiri-shigure','ittoryu-iai-shishi-sonson','clear-lance','biken-blue-bird','kiai-no-tate'],
  lutador:['power-shoot','hard-block','kick-course','kick-overdrive','dempsey-roll','berserker-barrage'],
  samurai:['kiri-zutsumi','kiri-shigure','engetsu','mangetsu']
};
const defenses={'hard-block':[6,2,20],'yamantaka':[10,2,20],'mangetsu':[2,1,7],'kiri-shigure':[2,1,10]};

export function martial(item){
  const id=item.system?.identifier;
  if(!Object.entries(styles).some(([style,ids])=>ids.includes(id)&&item.id===item.type+'-'+id+'-'+style))return item;
  const system={...item.system,variants:[...(item.system.variants??[])]};
  const flags=item.flags?.['oprpg-native']??{},original=flags.bookTechnique??{};
  const book={...original,resolution:{...original.resolution},variants:{...original.variants}};
  function add(key,name,activity={},resolution={kind:'utility'}){
    if(system.variants.some(v=>v.id===key))return;
    system.variants.push({id:key,name,activity:{...system.activity,damageFormula:'',...activity},resolution});
  }
  const reaction={activation:'reaction',requirements:'Reação'};
  if(id==='clear-lance')add('movimento','Somente deslocamento · 2 PP',{powerCost:2});
  if(id==='biken-blue-bird')add('barreira','Barreira de ar · reação',{...reaction,requirements:'1 Arma Cortante, Reação',range:'Cone de 6 metros atrás do usuário'});
  if(id==='kick-course')add('voluntario','Lançar aliado voluntário · até 30 m',{range:'Toque · lançamento de até 30 metros',requirements:'Ação Poderosa, criatura voluntária Média ou menor'});
  if(id==='berserker-barrage')add('reacao','Reação a 0 PV · 10d10 · 0 PP',{...reaction,powerCost:0,damageFormula:'10d10'}, {...system.resolution});
  if(id==='dempsey-roll')add('ataques','Atacar · dois ataques adicionais',{powerCost:0,duration:'Até o final do seu turno'});
  if(id==='engetsu')add('salvaguarda','Reação · vantagem em Força ou Destreza · 1 PP',{...reaction,powerCost:1,range:'Pessoal'});
  if(id==='mangetsu')add('exaustao','Reduzir 1 nível de exaustão · 5 PP',{duration:'Instantâneo'});
  if(id==='kiri-shigure')add('refletir','Refletir ataque totalmente reduzido',{powerCost:0,activation:'other',requirements:'Kiri Shigure reduziu todo o dano',range:'Cone de 6 metros à frente'},{kind:'save',saveAttribute:'dexterity',onSave:'half',countsAsTechnique:false});
  if(defenses[id]){
    const [base,step,max]=defenses[id];
    for(let dice=base;dice<=max;dice+=step){
      const cost=system.activity.powerCost+(dice-base)/step;
      const label=dice+(id==='mangetsu'?'d10 PVT':'d8 de redução')+' · '+cost+' PP';
      if(dice>base)add('ampliar-'+dice,label,{powerCost:cost});
      if(id==='kiri-shigure')add(dice===base?'defletir':'defletir-'+dice,'Defletir · '+label,{powerCost:cost,range:'Atacante visível a até 9 metros'});
    }
  }
  for(const key of ['primary',...system.variants.map(v=>v.id)]){
    const rule={martial:id,martialVariant:key};
    if(id==='kosanze-ragnaraku'&&key==='cone')Object.assign(rule,{secondarySaveAttribute:'dexterity',secondaryStatus:'prone'});
    if(['mahoroba','power-shoot','kamusari'].includes(id))Object.assign(rule,{techniqueCollision:id==='kamusari'?'3d8':'2d8',pushMaximumTargetSize:'large',push:id==='kamusari'?9:6});
    if(id==='raimei-hakke')rule.styleCriticalDice=4;
    if(id==='ittoryu-baki')rule.swordsmanEffect={kind:'baki',name:'Baki · próximo ataque comum com vantagem',point:'persistent'};
    if(id==='ittoryu-dai-shinkan')Object.assign(rule,{secondarySaveAttribute:'constitution',secondaryStatus:'stunned',statusNextTurn:true});
    if(id==='ittoryu-iai-shishi-sonson')rule.swordsmanSelfEffect='sonson';
    if(id==='clear-lance'&&key==='primary')rule.swordsmanSelfEffect='clear';
    if(id==='kiai-no-tate')rule.swordsmanSelfEffect='kiai';
    if(id==='biken-blue-bird'&&key==='barreira')rule.swordsmanShield='blue-bird';
    if(defenses[id]&&key!=='exaustao'&&key!=='refletir'){
      const dice=Number(key.match(/-(\d+)$/)?.[1]??defenses[id][0]);
      rule.martialFormula=dice+(id==='mangetsu'?'d10':'d8');
      if(id==='kiri-shigure')Object.assign(rule,{swordsmanShield:'kiri',swordsmanDeflect:key.startsWith('defletir'),swordsmanProtectionRange:'Cone de 12 metros atrás do usuário',swordsmanReflectionRange:key.startsWith('defletir')?'Atacante visível a até 9 metros':'Cone de 6 metros à frente'});
    }
    if(key==='primary')Object.assign(book.resolution,rule);
    else book.variants[key]={...book.variants[key],...rule};
  }
  return {...item,system,flags:{...item.flags,'oprpg-native':{...flags,bookTechnique:book}}};
}
