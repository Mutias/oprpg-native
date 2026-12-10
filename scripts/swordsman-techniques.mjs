const STYLE='espadachim-careca';
// The campaign revision explicitly reuses the Jogador 2.1 techniques (pp.77–78).
export function swordsmanTechniques(base){
  const profiles={
    'ittoryu-baki':[1,1,2,'2d10','Até 9 metros, Linha','attack','slashing'],
    'trueno-bastardo':[3,2,4,'4d10','Toque','attack','slashing'],
    'ittoryu-iai-shishi-sonson':[6,3,6,'6d10','Toque','attack','slashing'],
    'ittoryu-sanjuroku-36-pound-hou':[9,4,6,'8d6','Até 27 metros, Cone','save','slashing'],
    'biken-blue-bird':[12,5,8,'10d10','Toque','attack','piercing'],
    'ittoryu-dai-shinkan':[16,6,12,'9d10','Toque','attack','slashing'],
    kamusari:[20,7,14,'14d10','Toque','attack','slashing']
  };
  return base.filter(item=>item.system.tags?.includes('style:espadachim')&&['technique','auxiliary'].includes(item.type)).map(item=>{
    const data=structuredClone(item),id=data.system.identifier,profile=profiles[id],aux={
      'kiri-shigure':[1,2,'reaction','Toque'],
      'clear-lance':[6,6,'bonus','Até 21 metros, Linha'],
      'kiai-no-tate':[12,10,'reaction','Pessoal']
    }[id];
    data.id=data.id.replace(/-espadachim$/,`-${STYLE}`);
    const metadata={primary:{activity:{swordsmanMinimumLevel:profile?.[0]??aux?.[0],...(profile?{swordsmanGrade:profile[1]}:{})},resolution:{}}};
    data.flags={'oprpg-native':{swordsmanReviewed:1,swordsmanProfiles:metadata}};
    data.system={...data.system,tags:[`style:${STYLE}`],contentVersion:'2.1-careca-2',rulesReviewed:true,variants:[]};
    if(profile){
      const [level,grade,powerCost,damageFormula,range,kind,damageType]=profile;
      Object.assign(data.system,{grade,levelRequirement:level});
      data.system.activity={...data.system.activity,powerCost,damageFormula,range,activation:'powerful',proficient:true,requirements:'1 Arma Cortante, Ação Poderosa'};
      data.system.resolution={kind,damageType,saveAttribute:'dexterity',onSave:kind==='save'?'half':'none',addAttributeToAttack:true};
    }else if(aux){
      const [level,powerCost,activation,range]=aux;
      data.system.levelRequirement=level;
      data.system.activity={...data.system.activity,powerCost,activation,range,damageFormula:'',requirements:id==='kiai-no-tate'?'Reação':`1 Arma Cortante, ${activation==='bonus'?'Ação Bônus':'Reação'}`};
      data.system.resolution={kind:'utility'};
    }else throw new Error(`Técnica do Espadachim sem perfil: ${id}`);
    const resolution=metadata.primary.resolution;
    if(id==='ittoryu-baki')resolution.swordsmanEffect={kind:'baki',name:'Baki · próximo ataque comum com vantagem',point:'persistent'};
    if(id==='trueno-bastardo')Object.assign(resolution,{secondarySaveAttribute:'constitution',secondaryStatus:'bleeding'});
    if(id==='ittoryu-dai-shinkan')Object.assign(resolution,{secondarySaveAttribute:'constitution',secondaryStatus:'stunned',statusNextTurn:true});
    if(id==='kamusari')Object.assign(resolution,{secondarySaveAttribute:'strength',push:9,swordsmanCollision:'3d8',pushMaximumTargetSize:'large'});
    if(id==='ittoryu-iai-shishi-sonson')resolution.swordsmanSelfEffect='sonson';
    if(id==='clear-lance')resolution.swordsmanSelfEffect='clear';
    if(id==='kiai-no-tate')resolution.swordsmanSelfEffect='kiai';
    if(id==='kiri-shigure')resolution.swordsmanShield='kiri';
    const variant=(key,name,activity={},changes={},minimum=data.system.levelRequirement,grade=data.system.grade)=>{
      const requirements=(/Arma Cortante/i.test(data.system.activity.requirements)?'1 Arma Cortante, ':'')+({powerful:'Ação Poderosa',bonus:'Ação Bônus',reaction:'Reação'}[activity.activation??data.system.activity.activation]??'Conforme a fonte');
      data.system.variants.push({id:key,name,activity:{...data.system.activity,...activity,requirements},resolution:{...data.system.resolution,...changes}});
      metadata[key]={activity:{swordsmanMinimumLevel:minimum,...(grade?{swordsmanGrade:grade}:{})},resolution:{...resolution,...changes}};
    };
    if(id==='ittoryu-baki')variant('yakkodori','Yakkodori · 3º grau',{powerCost:5,damageFormula:'6d10',range:'Até 21 metros, Linha'},{},6,3);
    if(id==='trueno-bastardo')variant('cone','Corte voador · cone',{damageFormula:'4d6',range:'Até 15 metros, Cone'},{kind:'save',saveAttribute:'dexterity',onSave:'half',saveDisadvantage:true,secondarySaveAttribute:null,secondaryStatus:null},3,2);
    if(id==='ittoryu-iai-shishi-sonson')variant('shi-shishi-sonson','Shi Shishi Sonson · 5º grau',{powerCost:10,damageFormula:'10d10'},{},12,5);
    if(id==='ittoryu-sanjuroku-36-pound-hou')variant('360-pound-hou','Sanbyakurokuju (360) Pound Hou · 6º grau',{powerCost:9,damageFormula:'12d6',range:'Até 33 metros, Cone'},{},16,6);
    if(id==='biken-blue-bird')variant('barreira','Barreira de ar · reação',{activation:'reaction',damageFormula:'',range:'Cone de 6 metros atrás do usuário'},{kind:'utility',swordsmanShield:'blue-bird'},12,5);
    if(id==='clear-lance')variant('movimento','Somente deslocamento · 2 PP',{powerCost:2},{swordsmanSelfEffect:null},6);
    if(id==='kiri-shigure')variant('defletir','Defletir ataque à distância',{range:'Atacante visível a até 9 metros'},{swordsmanShield:'kiri',swordsmanDeflect:true},1);
    return data;
  });
}
