import {PROFESSION_BOOK} from './profession-book-text.mjs';
import {contentArtwork,catalogArtwork} from './content-art.mjs';

export const PROFESSION_RANKS={professional:'Profissional',specialist:'Especialista',master:'Mestre',grandMaster:'Grão-Mestre'};
export const professionMeta=item=>item?.flags?.['oprpg-native']?.profession;
const p=(key,label,formula,dice=false)=>({key,label,formula:String(formula),dice});
export function professionEffect(name,parameters,rules=[]){return {_id:'OPProfessionFX01',name:name+' · automação',transfer:true,img:'icons/svg/book.svg',system:{changes:[]},flags:{'oprpg-native':{classAutomation:{version:1,style:'profession',identifier:name,parameters,rules}}}};}
export const professionGradeParameters=()=>[p('specialistDiscount','Desconto de Especialista (%)',10),p('masterDiscount','Desconto de Mestre (%)',20),p('grandMasterDiscount','Desconto de Grão-Mestre (%)',50),p('specialistCD','Redução de CD · Especialista',1),p('masterCD','Redução de CD · Mestre',2),p('grandMasterCD','Redução de CD · Grão-Mestre',3),p('specialistDie','Dado mínimo de cura · Especialista',8),p('masterDie','Dado mínimo de cura · Mestre',10),p('grandMasterDie','Dado mínimo de cura · Grão-Mestre',12)];
const test=(difficulty,cost=0,extra={})=>({action:'test',difficulty,cost,...extra});
const preset=(name,difficulty,cost=0,extra={})=>({name,difficulty,cost,...extra});
// Only fixed checks and prices receive graduation adjustments. Inventory prices never do.
export const PROFESSION_ACTIONS={
 'adestrador:adestrar-animais':test(10,0,{challengeCD:true}),
 'arqueologo:explorador-atento':{action:'uses',uses:1,recovery:'shortOrLong',useLabel:'Salvador'},
 'arqueologo:encontrar-tesouro':test(0,0,{dynamicCD:true}),
 'arqueologo:poneglyphs':test(20,0,{presets:[preset('Histórico',20),preset('Instrutivo',25),preset('Caminho',30)]}),
 'botanico:geomante':test(17),
 'cacador-de-recompensas:encontrar-um-alvo':test(12,0,{variableCost:true,presets:[preset('Pessoa comum',12),preset('Figura pública',14),preset('Criminoso procurado',16),preset('Identidade oculta',25),preset('Entidade',30)]}),
 'cacador-de-recompensas:contratos-clandestinos':test(0,0,{dynamicCD:true}),
 'carpinteiro:conserto-em-madeira':{action:'cost',presets:[preset('Normal',0,15000,{time:'1d6'}),preset('Danificado',0,100000,{time:'2d6'}),preset('Muito danificado',0,300000,{time:'4d6'})]},
 'carpinteiro:confeccao-rapida':{action:'cost',cost:22000,kit:'kit-de-construcao',kitFormula:'1d4'},
 'carpinteiro:reparo-emergencial-reforcar-estruturas':test(15,0,{action:'repair',kit:'kit-de-construcao',kitFormula:'1d4',pool:'30d10 + 50',time:'2d6'}),
 'cientista:green-blood':test(17,200000000),
 'cientista:akuma-no-mi-artificial':test(17,2500000000),
 'cientista:clonagem':test(15,1000000000,{variableCost:true}),
 'cientista:melhoria-genetica':{action:'cost',cost:1000000},
 'cientista:objeto-usuario':{action:'cost',cost:500000000},
 'cientista:criar-raid-suit':{action:'cost',cost:1000000000},
 'cientista:ciborguizacao':{action:'cost',cost:10000000},
 'cientista:centelha-de-mother-flame':{action:'cost',cost:50000000000},
 'contrabandista:membro-do-submundo':test(16),
 'cozinheiro:refeicao-do-chef':{action:'meal',cost:3000,kit:'kit-de-temperos',kitFormula:'1d4',parameters:[p('exhaustion','Exaustão adicional recuperada no descanso longo',1),p('dailyHealing','Cura diária de Nutrição Superior','2 * @nivel')]},
 'cozinheiro:preparo-perfeito':{action:'perfect',parameters:[p('uses','Usos por descanso longo','min(3, max(1, @con))'),p('healing','Cura por modificador de Constituição',5)]},
 'cozinheiro:alimento-energetico':{action:'caloric',parameters:[p('reserve','Dados Calóricos por descanso longo','1 + floor(@nivel / 2)'),p('die','Faces do dado de recuperação',6),p('cap','Limite de PP por nível do beneficiado',2)]},
 'engenheiro:conserto-avancado':{action:'cost',presets:[preset('Normal',0,150000,{time:'2d6'}),preset('Danificado',0,1000000,{time:'4d6'}),preset('Muito danificado',0,3000000,{time:'8d6'})]},
 'engenheiro:construir-robo':{action:'cost',cost:500000000},
 'espiao:infiltrador':test(16,250000,{presets:[preset('Criar identidade',16,250000),preset('Confeccionar máscara',0,0,{kit:'caixa-de-maquiagem',kitFormula:'1d4',roll:'1d20'})]}),
 'espiao:linguagem-de-espiao':test(14,0,{attribute:'presence',skill:'performance'}),
 'farmaceutico:drogas-especiais':{action:'cost',presets:[preset('Rompante Lunar',0,250000),preset('Remédio Milagroso da Tribo Mink',0,500000),preset('Rumble Ball · 3 pílulas',0,100000),preset('Energy Steroids',0,1000000),preset('Antídoto Universal',0,300000)]},
 'farmaceutico:controle-de-doencas':test(16,0,{presets:[preset('Analisar agente',16,0,{time:'3d6'}),preset('Criar cura · 5 doses',15),preset('Criar cura em massa',18)]}),
 'ferreiro:forjar-equipamentos':test(16,0,{attributeChoices:['strength','dexterity','wisdom'],variableCost:true}),
 'ferreiro:laminas':{action:'cost',cost:20000,variableCost:true,kit:'lingote-de-metal',kitFormula:'1'},
 'ferreiro:aprimorar-consertar-equipamento':test(16,20000,{attributeChoices:['strength','dexterity','wisdom'],variableCost:true,kit:'lingote-de-metal',kitFormula:'1'}),
 'informante:chantagem':test(17),
 'informante:buscar-tripulante':test(14,0,{presets:Object.entries({Adestrador:14,Botânico:17,'Caçador de Recompensas':14,Carpinteiro:14,Cientista:20,Contrabandista:16,Cozinheiro:14,Engenheiro:17,Espião:20,Farmacêutico:18,Ferreiro:15,Inventor:19,Jornalista:16,Médico:16,Músico:16,Navegador:14,Psiquiatra:16,Timoneiro:14}).map(([name,cd])=>preset(name,cd))}),
 'informante:sempre-informado':test(14),
 'informante:analisar-e-buscar-informacoes':test(15,0,{presets:[preset('Consultar arquivos',15),preset('Acontecimentos recentes',17)]}),
 'inventor:criar-engenhoca':test(18,450000,{presets:[preset('Cool Shooter',18,450000),preset('Clima-Tact',14,90000),preset('Perfect Clima-Tact',15,180000),preset('Sorcery Clima-Tact',18,300000),preset('Burn Bazooka',17,500000),preset('Eisen Whip',16,180000),preset('Burn Blade',17,150000),preset('Flash Gun',17,150000),preset('Jet Board / Jet Gauntlet',17,80000),preset('Heat Javelin',17,120000),preset('Kabuto',15,70000),preset('Jet Ski',16,47000),preset('Cutter Shell',17,250000),preset('Milky Arrow',15,3000)],materials:true}),
 'inventor:engenhocas-avancadas':test(18,6000000,{presets:[preset('Bubble Gun',18,6000000),preset('Bubble Shield',18,3500000),preset('GP Flower',18,250000),preset('Disparador de Pop Green',18,90000)],materials:true}),
 'inventor:invencao-improvisada-regra-opcional':test(0,0,{dynamicCD:true}),
 'jornalista:interpretar-fatos':test(0,0,{dynamicCD:true}),
 'jornalista:apurar-a-verdade':test(17,0,{skill:'insight'}),
 'jornalista:coletor-de-provas':test(15,0,{skill:'investigation'}),
 'jornalista:rede-de-informacoes':{action:'uses',uses:1,recovery:'long'},
 'jornalista:fake-news':{action:'roll',roll:'1d6',rollLabel:'Dias até possível retratação'},
 'jornalista:manipular-narrativas':test(15,0,{attribute:'presence',skill:'persuasion'}),
 'jornalista:pressao-da-imprensa':{action:'roll',roll:'1d6',rollLabel:'Semanas de pressão'},
 'medico:tratar-ferimentos':{action:'treat',kit:'kit-medico',kitFormula:'1d4',parameters:[p('reserve','Dados Curativos por descanso longo','2 * @nivel'),p('die','Faces do dado de recuperação',6),p('cap','Limite de cura por nível do beneficiado',20)]},
 'medico:especialista-em-cura':{parameters:[p('fixedHealing','Multiplicador de cura fixa externa',1.5),p('minimum','Mínimo proporcional da cura com dados externa',0.5),p('step','Aumentar dados de cura externa (1: sim)',1)]},
 'medico:paramedicina':test(18,0,{action:'paramedic',kit:'kit-de-primeiros-socorros',kitFormula:'1d4',parameters:[p('temporary','PV temporários',50),p('healing','Fração dos PV máximos recuperada',0.5)]}),
 'medico:tratar-doencas':test(18,0,{kit:'kit-medico',kitFormula:'1d4',patientCD:true,presets:[preset('Doença específica',18),preset('Doença não especificada',16,30000,{time:'1d4 + 1'})]}),
 'medico:cirurgia':test(16,75000,{kit:'kit-medico',kitFormula:'1d4',patientCD:true,presets:[preset('Costela quebrada',16,75000),preset('Hemorragia interna',16,75000),preset('Membro deslocado',13,75000),preset('Crânio fraturado',15,100000),preset('Corte profundo',15,100000),preset('Membro quebrado',16,100000),preset('Fratura exposta',17,125000),preset('Órgão perfurado',17,125000),preset('Membro decepado',18,125000)]}),
 'musico:alma-de-artista':{action:'uses',uses:3,recovery:'long',useLabel:'Exigir nova salvaguarda'},
 ...Object.fromEntries(['da-paz','da-seducao','do-heroi','de-ninar','da-distracao','da-danca-irresistivel','do-desrespeito'].map(name=>['musico:musica-'+name,{action:'song',parameters:[p('save','CD da salvaguarda de Presença','8 + @prof + @pre'),p('range','Alcance em metros',15)],...(name==='de-ninar'?{roll:'30d10'}:{})}])),
 'navegador:navegacao':test(0,0,{dynamicCD:true}),
 'navegador:previsao-maritima':test(12,0,{time:'1d4',presets:[preset('Blues',12),preset('Paradise',16),preset('Novo Mundo',18),preset('Outros mares',14)]}),
 'navegador:criar-mapa':test(10,0,{presets:[preset('Blues',10),preset('Paradise',14),preset('Novo Mundo',16),preset('Outros mares',12)]}),
 'psiquiatra:perspicacia-psicologica':test(16,0,{skill:'insight'}),
 'psiquiatra:analise-comportamental':test(16,0,{skill:'insight'}),
 'psiquiatra:terapia-de-crise':{action:'condition'},
 'psiquiatra:discurso-desmotivacional':test(17,0,{skill:'insight'}),
 'psiquiatra:xadrez-mental':test(0,0,{skill:'insight',dynamicCD:true}),
 'timoneiro:combate':{action:'maneuver',parameters:[p('reserve','Dados de Manobra por descanso longo','2 * @nivel'),p('die','Faces do dado de redução',10)]},
 'sem-profissao:ajudante-perfeito':{action:'uses',uses:3,recovery:'long',parameters:[p('bonus','Bônus no teste do aliado',5)]}
};

export function professionFeatures(profession){
 const book=PROFESSION_BOOK[profession.system.identifier];if(!book)return [];
 return book.features.map(section=>{
  const config={action:'reference',...PROFESSION_ACTIONS[profession.system.identifier+':'+section.id]},parameters=[...(config.parameters??[])];
  if(config.difficulty)parameters.push(p('difficulty','CD base predeterminada',config.difficulty));
  if(config.cost)parameters.push(p('cost','Custo predeterminado em Bellys',config.cost));
  if(config.uses)parameters.push(p('uses','Usos por recuperação',config.uses));
  if(config.roll)parameters.push(p('roll','Fórmula da rolagem',config.roll,true));
  if(config.pool)parameters.push(p('pool','PV paralelos',config.pool,true));
  for(const [index,preset] of (config.presets??[]).entries()){
   if(preset.difficulty)parameters.push(p('difficulty-'+index,'CD · '+preset.name,preset.difficulty));
   if(preset.cost)parameters.push(p('cost-'+index,'Bellys · '+preset.name,preset.cost));
  }
  const uses=config.uses>0?{value:config.uses,max:config.uses,recovery:config.recovery??'long'}:undefined;
  const featureImg=catalogArtwork({type:'feature',system:{identifier:`profession-${profession.system.identifier}-${section.id}`}})??contentArtwork(profession);
  return {id:`profession-feature-${profession.system.identifier}-${section.id}`,type:'feature',name:section.name,img:featureImg,system:{identifier:`profession-${profession.system.identifier}-${section.id}`,origin:'official',contentVersion:'2.1',rulesReviewed:true,source:`Jogador 2.1, p.${section.page}`,description:section.html,tags:['profession:'+profession.system.identifier],...(uses?{uses}:{}),activity:{activation:config.action==='reference'?'passive':'other'},resolution:{kind:'utility'}},effects:parameters.length?[professionEffect(section.name,parameters)]:[],flags:{'oprpg-native':{professionReviewed:true,classEffectsVersion:1,profession:{kind:'feature',profession:profession.system.identifier,feature:section.id,...config}}}};
 });
}
