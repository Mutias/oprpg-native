import {paragraphs} from './mastery-description.mjs';
import {rokushikiSpecializations,SPECIALIZATIONS} from './rokushiki-rules.mjs';
import {GUERRILHEIRO_CATALOG} from './guerrilheiro-catalog.mjs';
const STYLES=['espadachim-careca','black-leg','carateca-homem-peixe','guerrilheiro','ciborgue','rokushiki'];
const esc=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const classStyle=item=>item.system.tags?.find(tag=>STYLES.some(style=>tag==='style:'+style))?.slice(6)??(item.type==='style'&&STYLES.includes(item.system.identifier)?item.system.identifier:null);
const labels={
 'jujutsu-homem-peixe':['Hikishio','Uzushio','Nageru','Hinowara'],
 'godspeed':['Hard Walk','Speed Walk','Burst Walk','Blue Walk','Sky Walk','Stealth Walk'],
 'empunhadura':['Alcance','Poder','Ímpeto','Precisão','Rapidez','Estabilidade'],
 'doutrinamento':['Ataque de Oportunidade Estratégico','Camuflagem','Aprendizado Impetuoso','Sentido de Perigo','Treinamento Secreto','Ataque Extra'],
 'especialista-em-combate':['Técnica Cirúrgica','Técnica Extravagante','Técnica Escondida','Técnica Insistente','Técnica Otimizada','Técnica Veloz'],
 'arma-viva':['Técnica Assassina','Execução Impecável','Fôlego Treinado','Ataque de Oportunidade Traiçoeiro','Reação Defensiva','Habilidades Dominadas'],
 'corpo-robotico':['Autodestruição','Pele de Aço','Strong Hammer','Dureza Reforçada','Melhoria Animal','Mente Artificial','Pernas Adaptáveis','Visão Adaptável','Baú Secreto','Farol Especial','Hélice','Holograma','Mãos Auxiliares','Membros Remotos','Morte Forjada','Parte Localizadora'],
 'protocolo-de-combate-avancado':['Protocolo Ofensivo','Protocolo Defensivo','Protocolo Tático','Protocolo de Eficiência'],
 'cyborg-mod-visao-adaptavel':['Visão de Calor','Visão Noturna'],
 'cyborg-tech-giga-arm':['Giga-Defense','Giga-Grabber','Giga-Strong','Giga-Throw','Giga-Battle'],
 'cyborg-tech-mega-head':['Database','Hacking','Análise Certa','Visão Forense','Visão de Captura'],
 'taticas':['Forma Avançada','Forma Suprema'],
 'espada-lendaria':[],
 'filho-do-mar':['Bênção do Mar'],
 'mizugokoro':['Escudo Atmosférico']
};
const markers={
 'consciencia-expandida':[
  ['Dano contra objetos e estruturas','Jogadas de ataque',2,true],
  ['Materiais · ferro e carvalho','No 4º nível de Espadachim, essa',4,true],
  ['Materiais · aço e cerejeira','no 6º nível de Espadachim, ao aço',6,true],
  ['Materiais · aço temperado e Adam','e no 8º nível de Espadachim',8,true],
  ['Controle do Fio','2º NÍVEL — CONTROLE DO FIO',2],
  ['Transição de Postura','4º NÍVEL — TRANSIÇÃO DE POSTURA',4],
  ['Corte de Contenção','6º NÍVEL — CORTE DE CONTENÇÃO',6],
  ['Equilíbrio do Espadachim','6º NÍVEL — EQUILÍBRIO DO ESPADACHIM',6],
  ['Leitura de Aberturas','8º NÍVEL — LEITURA DE ABERTURAS',8],
  ['Corte Deliberado','10º NÍVEL — CORTE DELIBERADO',10],
  ['Cortar Mundos','Ao aplicar essa característica',2,true]
 ],
 'empunhadura':[
  ['Crítico · 19–20','A partir do 3º nível',3,true],['Crítico · 18–20','No 15º nível de Espadachim',15,true],['Crítico · 17–20','e, no 18º nível de Espadachim',18,true],
  ['Escolha de empunhadura','Além disso, você pode escolher',3,true],['Lâmina Forte','LÂMINA FORTE',3],['Lâmina Gentil','LÂMINA GENTIL',3],['Domínio das duas lâminas','No 6º nível de Espadachim',6,true]
 ],
 'godspeed':[['Speed Walk · 15 m','No 8º nível de Black Leg',8,true],['Speed Walk · 18 m','e no 12º nível de Black Leg',12,true]],
 'filho-do-mar':[['Escudo Marítimo','Totalmente submerso:',6],['Manipulação das Ondas','Manipulação das Ondas',6,true],['Ativação fora d’água','Em terra,',6,true]],
 'mizugokoro':[['Ultramarine','Totalmente submerso:',14],['Ativação fora d’água','Em terra,',14,true]],
 'taticas':[['Aprendizado Rápido','APRENDIZADO RÁPIDO',2],['Ataques Incapacitantes','ATAQUES INCAPACITANTES',2],['Caminho das Sombras','CAMINHO DAS SOMBRAS',2]],
 'espada-lendaria':[['Corte Negro','Corte Negro.',19],['Domínio Negro','Domínio Negro.',19],['Sentença da Lâmina','Sentença da Lâmina.',19]],
 'pernas-fortes-maos-gentis':[['Kicker','KICKER',1]],
 'diable-jambe':[['Resistência a Fogo','Você se torna resistente',3,true],['Dano nos ataques comuns','Suas jogadas de ataque',3,true],['Dano de Fogo · d6','Esse dano aumenta para 1d6',7,true],['Dano de Fogo · d8','e para 1d8 no 11º nível',11,true],['Dano nas técnicas','Ao executar uma Técnica',3,true],['Sequência de acertos','Ao acertar duas jogadas',3,true],['Usos e recuperação','O Diable Jambe pode',3,true]],
 'roubar-tecnicas':[['Requisitos da técnica','Para ser roubada',10,true],['Aprender de aliados','Você pode tentar aprender uma Técnica de uma criatura aliada',10,true],['Coleção de técnicas','Você pode manter um número',10,true],['PP máximos da coleção','Cada Técnica mantida',10,true],['Técnicas roubadas aprimoradas','Suas Técnicas roubadas',10,true],['Técnicas próprias preparadas','Depois de um descanso longo',10,true],['Técnica com ação bônus','Uma vez entre descansos longos',10,true],['Potencializar técnica própria','Ao executar uma Técnica não roubada',10,true]],
 'honra-de-um-espadachim':[['Aceitar um ataque que errou','Pode aceitar o dano',5,true],['Reação adicional','Uma vez por rodada',5,true],['Recuperar PP ao sofrer dano','Ao sofrer dano de criatura hostil',5,true],['Ataques de oportunidade · manual','Ataques de oportunidade sofridos',5,true]],
 'aura-demoniaca':[['Dano dos ataques comuns','Enquanto a forma estiver ativa',14,true],['Vantagem e salvaguardas das técnicas','Suas Técnicas com arma cortante',14,true],['Ruptura da Guarda','Ruptura da Guarda:',14],['Postura ilusória','A ilusão multiplica',14,true],['Aplicação pontual','Aplicação pontual:',14]],
 'apogeu':[['Técnicas de 1º grau','1º grau:',15],['Técnicas de 2º a 5º grau','2º a 5º grau:',15],['Alcance','Alcance:',15],['Ordem das reduções','Calcule primeiro',15,true],['Exemplo','Exemplo:',15]],
 'mira-robotica':[['Dano ao errar ataques comuns','A partir do 2º nível',2,true],['Dano ao errar técnicas','No caso de jogadas de ataque',2,true],['Técnicas com vários alvos','Quando a Técnica causar',2,true],['Sabedoria no ataque e dano','Além disso, jogadas',2,true]],
 'guerreiro-da-ciencia':[['Giga-Arm','GIGA-ARM',3],['Mega-Head','MEGA-HEAD',3],['Proto-Body','PROTO-BODY',3]],
 'especialista-em-combate':[['Combinar Efeitos Especiais','Alternativamente, você pode combinar dois',3,true]],
 'nitoryu':[['Cortes Cruzados · 2d6','Cortes Cruzados:',1],['Cortes Cruzados · 3d6','3d6 no nível 11',11,true]],
 'hattoryu':[['Manto de Lâminas · d4','Manto de Lâminas:',1],['Manto de Lâminas · d6','1d6 no nível 5',5,true],['Manto de Lâminas · d8','1d8 no 9',9,true],['Manto de Lâminas · d10','1d10 no 13',13,true],['Manto de Lâminas · d12','1d12 no 17',17,true]],
 'cyborg-mod-pele-de-aco':[['Pele de Aço · CR 19','aumentando para 19',6,true],['Pele de Aço · CR 21','e 21 no 13º nível',13,true],['Como aplicar a CR','Esses valores substituem',1,true]],
 'shoot':[['Kick Festival','Além disso, sempre que',6,true],['Parage Shoot','PARAGE SHOOT',6]],
 'hell-memories':[['Diable Jambe sem limite','A característica “Diable Jambe”',19,true],['Ifrit Jambe · usos','A característica “Ifrit Jambe”',19,true],['Queimado','Sempre que você causa',19,true],['Ignorar invulnerabilidade','O dano causado pelas características',19,true],['Vulnerabilidade a Fogo','Criaturas que não possuam',19,true],['Dados adicionais nas técnicas','As técnicas de Black Leg',19,true]]
};
const choiceCatalogs={
 'mestre-das-armas':['MESTRE AÇOITADOR','Não é possível usar duas'],
 'especialista-em-combate':['Técnica Cirúrgica:','Alternativamente, você pode combinar dois'],
 'corpo-robotico':['MODIFICAÇÃO SIMPLES'],
 'guerreiro-da-ciencia':['GIGA-ARM'],
 'arma-viva':['Técnica Assassina:'],
 '6-habilidades':['Além disso, conforme seu treinamento']
};
const structureRows={
 'consciencia-expandida':[[2,'Pequeno ou menor','Sem custo','Sem preparação'],[6,'Médio','1 PP','Sem preparação'],[13,'Grande ou Enorme','2 PP + 1 Exaustão','30 segundos'],[16,'Imenso ou maior','3 PP + 1 Exaustão','1 minuto']],
 'pernas-fortes-maos-gentis':[[1,'Pequeno ou menor','Sem custo','Sem preparação'],[6,'Médio','1 PP','Sem preparação'],[11,'Grande ou Enorme','2 PP + 1 Exaustão','30 segundos'],[16,'Imenso ou maior','3 PP + 2 Exaustão','1 minuto']]
};
export function classRuleText(item){
 if(item.system.identifier?.startsWith('guerrilheiro-special-')){
  const reference=GUERRILHEIRO_CATALOG.find(i=>i.system.identifier===item.system.identifier);
  if(reference&&item.system.description===reference.system.description){
   const parent=GUERRILHEIRO_CATALOG.find(i=>i.system.identifier==='especialista-em-combate'),text=classRuleText(parent),start=text.indexOf(reference.name+':');
   if(start>=0){const from=start+reference.name.length+1,ends=[...labels['especialista-em-combate'].map(name=>text.indexOf(name+':',from)),text.indexOf('Alternativamente, você pode combinar dois',from)].filter(at=>at>=from);return text.slice(from,Math.min(...ends,text.length)).trim();}
  }
 }
 const document=new DOMParser().parseFromString(item.system.description??'','text/html');
 for(const node of document.querySelectorAll('script,style,.secret'))node.remove();
 const body=document.querySelector('.op-rule-full .op-rule-body')??document.body;
 for(const br of body.querySelectorAll('br'))br.replaceWith(' ');
 for(const block of body.querySelectorAll('p,li,div,h1,h2,h3,h4,h5,h6,td,th'))block.append(' ');
 return body.textContent.replace(/\s+/gu,' ').trim();
}
export function splitClassRule(text,id,{level=Infinity,baseLevel=1,benefits=[],specializations=[],full=false}={}){
 if(!full){
  if(id==='golpe-concentrado')text=text.replace('1d10 de dano',`${level>=11?'2d10':'1d10'} de dano`).replace(/ No 11º nível, esse dano aumenta para 2d10\./u,'');
  if(id==='cyborg-mod-dureza-reforcada')text=text.replace(/role 1d8 para reduzir o dano \(aumenta para 1d10 no 9º nível e 2d10 no 15º nível de Ciborgue\)/u,`role ${level>=15?'2d10':level>=9?'1d10':'1d8'} para reduzir o dano`);
  if(id==='seiken')text=text.replace(/1d6 \+ Força; 2d6 no nível 3, 6d6 no 6, 9d6 no 9/u,`${level>=9?'9d6':level>=6?'6d6':level>=3?'2d6':'1d6'} + Força`);
  if(id==='potencializador')text=text.replace(/19\s*-20, que aumenta para 18-20 no 12º nível de Guerrilheiro\s*\./u,`${level>=12?'18–20':'19–20'}.`);
  if(id==='postura-aperfeicoada')text=text.replace('um dos “Traços Inatos”',level>=15?'dois dos “Traços Inatos”':'um dos “Traços Inatos”').replace('escolha um Traço Inato',level>=15?'escolha dois Traços Inatos':'escolha um Traço Inato').replace(/ No 15º nível(?: de Espadachim)?,[\s\S]*$/u,'');
  if(id==='ataque-atordoante'&&level<14)text=text.replace(/ No nível 14,[\s\S]*$/u,'');
  if(id==='enfer-de-flammes'){
   const end=text.indexOf(' Após usar esta característica');
   if(end>=0)text=text.slice(0,end)+(level>=15?' Pode ser usada até 3 vezes por descanso longo, mas apenas uma vez por encontro.':' Após usar esta característica, você não poderá usá-la novamente até o término de um descanso longo.');
  }
 }
 if(id==='consciencia-expandida')text=text.slice(Math.max(0,text.indexOf('A partir do 2º nível')))
  .replace('Espadachim , essa','Espadachim, essa')
  .replace(/ CORTAR MUNDOS Nível Tamanho do Objeto ou Construção .*?1 minuto/u,'');
 if(id==='empunhadura')text=text.replace(/4 AUMENTO NO VALOR DE ATRIBUTO \(AVA\) HONRA DE UM ESPADACHIM AURA BESTIAL /u,'');
 if(id==='pernas-fortes-maos-gentis')text=text.replace(/KICKER Nível Tamanho[\s\S]*?(?=Além disso,)/u,'');
 for(const [key,stop]of [['analise-aprofundada','PONTOS DE ROKUSHIKI'],['mestre-ciborgue','A partir do 19º nível']])if(id===key&&text.includes(stop))text=text.slice(0,text.indexOf(stop));
 if(['especialista-em-combate','guerreiro-da-ciencia','arma-viva'].includes(id)&&text.includes('AUMENTO NO VALOR DE ATRIBUTO (AVA)'))text=text.slice(0,text.indexOf('AUMENTO NO VALOR DE ATRIBUTO (AVA)'));
 if(id==='mestre-ciborgue'&&text.includes('PILOTO AUTOMÁTICO'))text=text.slice(0,text.indexOf('PILOTO AUTOMÁTICO'));
 if(!full&&choiceCatalogs[id]){
  const [start,end]=choiceCatalogs[id],at=text.indexOf(start);
  if(at>=0)text=text.slice(0,at)+(end&&text.includes(end)?text.slice(text.indexOf(end)):'');
 }
 if(id==='pernas-fortes-maos-gentis'&&!full){const start=text.indexOf('KICKER'),end=text.indexOf('Alternativamente');text=start>=0?text.slice(start,end>=0?end:undefined):text;}
 const specs=[...(markers[id]??[]),...(labels[id]??[]).map(name=>[name,name+':',baseLevel])];
 if(id.startsWith('guerrilheiro-apt-'))for(const match of text.matchAll(/([A-ZÁÉÍÓÚÇ][\p{L} -]{2,35}):/gu))specs.push([match[1],match[0],baseLevel]);
 if(id==='rokushiki-aperfeicoado')for(const [key,name]of Object.entries(SPECIALIZATIONS))specs.push([name,name+':',10,false,key]);
 let parts=[];
 for(const [name,needle,min,keep=false,choice]of specs){let from=0,at;while((at=text.indexOf(needle,from))>=0){parts.push({name,at,start:at+(keep?0:needle.length),level:min,choice});from=at+needle.length;}}
 parts.sort((a,b)=>a.at-b.at);
 parts=parts.filter((p,i)=>!i||p.at!==parts[i-1].at);
 if(parts.length){if(parts[0].at)parts.unshift({name:'Funcionamento',at:0,start:0,level:baseLevel});parts=parts.map((p,i)=>({...p,text:text.slice(p.start,parts[i+1]?.at??text.length).trim()}));}
 else parts=[{name:itemName(id),generic:true,text,level:baseLevel}];
 let topic='',grip='';
 const eligible=parts.map((p,index)=>{
  const namedTopic=['Aprendizado Rápido','Ataques Incapacitantes','Caminho das Sombras'].includes(p.name);
  if(namedTopic)topic=p.name;
  if(p.name.startsWith('Forma '))p.name=topic+' · '+p.name;
  if(['Lâmina Forte','Lâmina Gentil'].includes(p.name))grip=p.name;
  if(id==='empunhadura'&&grip&&['Alcance','Poder','Ímpeto','Precisão','Rapidez','Estabilidade',grip].includes(p.name)){p.choice=grip;p.name=grip+(p.name===grip?'':' · '+p.name);if(!full&&!benefits.some(b=>b.key==='Espadachim · '+grip))p.level=Math.max(6,p.level);}
  const minimum=p.text.match(/^(?:A partir do|No)\s+(\d+)º\s+nível|^(?:No|A partir do) nível\s+(\d+)/iu);
  if(minimum)p.level=Math.max(p.level,Number(minimum[1]??minimum[2]));
  let html=paragraphs(p.text);
  if(structureRows[id]&&['Cortar Mundos','Kicker'].includes(p.name))html+='<table class="op-class-rule-table"><thead><tr><th>Nível</th><th>Objeto / estrutura</th><th>Custo</th><th>Preparação</th></tr></thead><tbody>'+structureRows[id].filter(row=>full||row[0]<=level).map(row=>'<tr>'+row.map(value=>'<td>'+esc(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  return {...p,key:id+'-'+index,html};
 }).filter(p=>p.text&&!(p.name==='Funcionamento'&&['consciencia-expandida','godspeed','doutrinamento'].includes(id))&&(full||p.level<=level&&(!p.choice||(id==='empunhadura'?(level>=6||benefits.some(b=>b.key==='Espadachim · '+p.choice)):specializations.includes(p.choice)))));
 return full?eligible:currentClassSections(eligible,id,level);
}
const itemName=id=>id.replaceAll('-',' ').replace(/^./u,c=>c.toLocaleUpperCase('pt-BR'));
const clean=text=>text.replace(/^[;,\s]+|[;,\s]+$/gu,'').replace(/^(?:A partir do|No) \d+º nível(?: de [^,]+)?,\s*/iu,'').trim();
function mergeSections(rows,match,name,build){
 const members=rows.filter(match);if(!members.length)return rows;
 const first=members[0],latest=members.reduce((a,b)=>a.level>=b.level?a:b),body=build(members,latest);
 const merged={...first,generic:false,name,level:latest.level,...body};
 merged.html??=paragraphs(merged.text);
 return rows.flatMap(row=>row===first?[merged]:members.includes(row)?[]:[row]);
}
function currentClassSections(rows,id,level){
 const scale=(match,name,rewrite)=>{rows=mergeSections(rows,match,name,(members,latest)=>({text:clean(rewrite(members[0].text,latest,members)),html:undefined}));};
 if(id==='empunhadura'){
  scale(p=>p.name.startsWith('Crítico · '),'Crítico',(base,latest)=>{
   const margin=latest.text.match(/(\d+)\s*[-–]\s*20/u)?.[1]??'19',dice=latest.text.match(/permitindo (dois|três)/u)?.[1];
   return base.replace(/19\s*[-–]\s*20/u,margin+'–20').replace('um dado de dano adicional da arma',dice?dice+' dados de dano adicionais da arma':'um dado de dano adicional da arma');
  });
  for(const grip of ['Lâmina Forte','Lâmina Gentil'])rows=mergeSections(rows,p=>p.name===grip||p.name.startsWith(grip+' · '),grip,(members)=>{
   const intro=level>=6?'Enquanto empunhar ao menos uma arma cortante, você recebe os benefícios abaixo.':clean(members[0].text);
   const details=members.slice(1),text=intro+' '+details.map(p=>p.name.slice(grip.length+3)+': '+clean(p.text)).join(' ');
   return {text,html:paragraphs(intro)+details.map(p=>'<h5>'+esc(p.name.slice(grip.length+3))+'</h5>'+paragraphs(clean(p.text))).join('')};
  });
  rows=rows.filter(p=>!['Escolha de empunhadura','Domínio das duas lâminas'].includes(p.name));
 }
 if(['nitoryu','hattoryu'].includes(id))scale(()=>true,id==='nitoryu'?'Cortes Cruzados':'Manto de Lâminas',(base,latest)=>base.replace(/\d+d\d+/u,latest.text.match(/\d+d\d+/u)?.[0]??base.match(/\d+d\d+/u)?.[0]));
 if(id==='godspeed')scale(p=>p.name.startsWith('Speed Walk'),'Speed Walk',(base,latest)=>base.replace(/\d+ metros/u,(latest.text.match(/\d+ metros/u)?.[0]??base.match(/\d+ metros/u)?.[0])));
 if(id==='diable-jambe')scale(p=>p.name==='Dano nos ataques comuns'||p.name.startsWith('Dano de Fogo ·'),'Dano nos ataques comuns',(base,latest)=>base.replace(/\d+d\d+/u,latest.text.match(/\d+d\d+/u)?.[0]??base.match(/\d+d\d+/u)?.[0]));
 if(id==='cyborg-mod-pele-de-aco')rows=mergeSections(rows,()=>true,'Pele de Aço',(members)=>{
  const latest=members.filter(p=>p.name.startsWith('Pele de Aço ·')).at(-1),value=latest?.text.match(/(?:para |e )(\d+)/u)?.[1]??'17';
  const text=clean(members[0].text.replace(/fixada em \d+/u,'fixada em '+value))+'. '+(members.find(p=>p.name==='Como aplicar a CR')?.text??'');return {text,html:paragraphs(text)};
 });
 if(id==='consciencia-expandida')rows=mergeSections(rows,p=>p.name==='Dano contra objetos e estruturas'||p.name.startsWith('Materiais ·'),'Dano contra objetos e estruturas',(members)=>{
  const extra=members.slice(1).map(p=>p.name.replace('Materiais · ','')).join('; '),text=members[0].text+(extra?' Materiais adicionais: '+extra+'.':'');return {text,html:paragraphs(text)};
 });
 if(id==='taticas')for(const name of ['Aprendizado Rápido','Ataques Incapacitantes','Caminho das Sombras'])rows=mergeSections(rows,p=>p.name===name||p.name.startsWith(name+' · '),name,(members)=>{
  let base=clean(members[0].text);const advanced=members.find(p=>p.name.endsWith('Forma Avançada'));
  if(name==='Aprendizado Rápido'&&advanced)base=base.replace('adicionar seu Bônus de Proficiência','adicionar o dobro do seu Bônus de Proficiência');
  const rest=members.slice(1).filter(p=>name!=='Aprendizado Rápido'||p!==advanced),text=[base,...rest.map(p=>clean(p.text))].join(' ');return {text,html:paragraphs(text)};
 });
 if(['diable-jambe','hell-memories','mira-robotica','honra-de-um-espadachim','aura-demoniaca','apogeu','roubar-tecnicas'].includes(id)||id.startsWith('cyborg-tech-')||id.startsWith('guerrilheiro-apt-'))rows=mergeSections(rows,()=>true,itemName(id),(members)=>({generic:true,text:members.map(p=>clean(p.text)).join(' '),html:members.map(p=>(p.name==='Funcionamento'?'':'<h5>'+esc(p.name)+'</h5>')+p.html).join('')}));
 return rows;
}
export function classFeatureSections(item,system,{full=false}={}){
 if(!classStyle(item)||item.type!=='feature')return [];
 const style=classStyle(item),receipts=(system?.progression?.receipts??[]).filter(r=>r.styleKey===style),level=item.flags?.['oprpg-native']?.masteryGift?Infinity:(system?.progression?.styles??[]).find(s=>s.identifier===style)?.levels??0;
 const text=classRuleText(item),start=text.match(/^A partir do (?:(\d+)º nível|nível (\d+))/iu),baseLevel=Math.max(item.system.levelRequirement??1,Number(start?.[1]??start?.[2]??1));
 return splitClassRule(text,item.system.identifier,{level,baseLevel,benefits:receipts.flatMap(r=>r.benefits??[]),specializations:rokushikiSpecializations(system),full});
}
export function classDescriptionHTML(item){
 if(!classStyle(item)||!['style','feature'].includes(item.type)||/<(?:img|table|pre|a)\b|class=["'][^"']*\bsecret\b/iu.test(item.system.description??''))return null;
 const owned=item.type==='feature'&&item.actor;
 const sections=item.type==='feature'?classFeatureSections(item,item.actor?.system,{full:!owned}):[];
 let html=sections.length?sections.map(p=>(p.generic?'':'<h4>'+esc(p.name)+'</h4>')+p.html).join(''):paragraphs(classRuleText(item));
 if(owned){const reference=classFeatureSections(item,item.actor.system,{full:true});html+='<details><summary>Regra completa e progressão</summary>'+reference.map(p=>(p.generic?'':'<h4>'+esc(p.name)+'</h4>')+p.html).join('')+'</details>';}
 if(item.type==='style'){
  const text=classRuleText(item),headings=['PON TOS DE VIDA','PONTOS DE VIDA','PROFICIÊNCIAS','INFORMAÇÕES GERAIS','O CAMINHO DA ESPADA','TREINAMENTO INCESSANTE','ESPADAS','ARTE DAS PERNAS','PAIXÃO ARDENTE','RESTRIÇÃO VOCACIONAL','ARTE DO COMBATE','ESTRATEGISTAS','MESTRES DE ARMAS','CRIAÇÃO DO CIBORGUE','FONTE DE ENERGIA','APARÊNCIA CIBORGUE','SEMPRE PRONTO','APRIMORAMENTOS HUMANOS','MENTE E CORPO TREINADOS'].map(name=>({name,at:text.indexOf(name)})).filter(h=>h.at>=0).sort((a,b)=>a.at-b.at);
  if(headings.length){
   const prefix=text.slice(0,headings[0].at).trim();
   html=(prefix.length>60?paragraphs(prefix):'')+headings.map((h,i)=>'<h4>'+esc(h.name.replace('PON TOS','PONTOS').toLocaleLowerCase('pt-BR').replace(/^./u,c=>c.toLocaleUpperCase('pt-BR')))+'</h4>'+paragraphs(text.slice(h.at+h.name.length,headings[i+1]?.at??text.length).trim())).join('');
  }
 }
 return '<div class="op-mastery-text op-class-rule">'+html+'</div>';
}
