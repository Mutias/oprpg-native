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
 // Adestrador (p.135)
 'adestrador:vinculo-animal':{action:'companion'},
 'adestrador:treinamento-animal':{action:'companionTrain'},
 'adestrador:adestrar-animais':test(10,0,{challengeCD:true,presets:[preset('Adestrar / Montar (24 h)',10),preset('Comunicar / Acalmar',10),preset('Afugentar',10)]}),
 // Arqueólogo (pp.136-137)
 'arqueologo:explorador-atento':{action:'uses',uses:1,recovery:'shortOrLong',useLabel:'Salvador',presets:[preset('Salvador (reação · 1/descanso)',0),preset('Guia (exploração c/ vantagem)',0),preset('Solucionador (puzzle · 3 sem usar)',0)]},
 'arqueologo:encontrar-tesouro':test(0,0,{dynamicCD:true,noAutoSuccess:true,rollTreasure:true}),
 'arqueologo:poneglyphs':test(20,0,{retryReduction:5,presets:[preset('Histórico',20),preset('Instrutivo',25),preset('Caminho',30)]}),
 // Botânico (p.138)
 'botanico:cultivar-pop-green':{action:'popGreen'},
 'botanico:criar-vivre-card':{action:'vivreCard'},
 'botanico:revestir-com-resina':{action:'resinCoating',shipTarget:true},
 'botanico:geomante':test(17,0,{craftKind:'geomancer',presets:[preset('Pasta Curativa (Florestas Verdes)',17,0,{compoundId:'pasta-curativa'}),preset('Incenso do Predador (Cavernas)',17,0,{compoundId:'incenso-do-predador'}),preset('Pedra-Fumaça (Montanhas)',17,0,{compoundId:'pedra-fumaca'}),preset('Líquido Aromático (Pântanos)',17,0,{compoundId:'liquido-aromatico'}),preset('Areia Refrescante (Desertos)',17,0,{compoundId:'areia-refrescante'}),preset('Essência do Calor (Tundra)',17,0,{compoundId:'essencia-do-calor'}),preset('Resina Obsidiana (Áreas Vulcânicas)',17,0,{compoundId:'resina-obsidiana'})]}),
 'botanico:herbalismo':test(0,0,{dynamicCD:true,presets:[preset('Investigação (ervas/rastros)',0,0,{skill:'investigation'}),preset('Medicina (ervas curativas)',0,0,{skill:'medicine'}),preset('Sobrevivência (coleta)',0,0,{skill:'survival'})]}),
 // Caçador de Recompensas (p.139)
 'cacador-de-recompensas:encontrar-um-alvo':test(12,0,{variableCost:true,retryReduction:2,presets:[preset('Pessoa comum',12),preset('Figura pública',14),preset('Criminoso procurado',16),preset('Identidade oculta',25),preset('Entidade',30)]}),
 'cacador-de-recompensas:alvo-marcado':{action:'markTarget'},
 'cacador-de-recompensas:contratos-clandestinos':test(0,0,{dynamicCD:true,bountyCalc:true}),
 // Carpinteiro (p.140)
 'carpinteiro:trabalho-em-madeira':{action:'shipService',shipTarget:true,serviceKind:'woodwork'},
 'carpinteiro:conserto-em-madeira':{action:'shipRepair',shipTarget:true,advanced:false,presets:[preset('Normal (99% ou menos)',0,15000,{time:'1d6'}),preset('Danificado (80% ou menos)',0,100000,{time:'2d6'}),preset('Muito danificado (50% ou menos)',0,300000,{time:'4d6'})]},
 'carpinteiro:confeccao-rapida':{action:'cost',cost:22000,kit:'kit-de-construcao',kitFormula:'1d4',presets:[preset('Bote (30 min)',0,22000),preset('Barricada / Escada (10 min)',0,15000),preset('Móvel / Caixote (15 min)',0,10000),preset('Reparo simples (5 min)',0,8000)]},
 'carpinteiro:reparo-emergencial-reforcar-estruturas':test(15,0,{action:'repair',shipTarget:true,kit:'kit-de-construcao',kitFormula:'1d4',pool:'30d10 + 50',time:'2d6'}),
 // Cientista (pp.141-142)
 'cientista:fator-linhagem':{action:'analyzeLineage'},
 'cientista:green-blood':test(17,200000000,{craftKind:'green-blood'}),
 'cientista:akuma-no-mi-artificial':test(17,2500000000,{craftKind:'akuma-artificial'}),
 'cientista:clonagem':test(15,1000000000,{variableCost:true}),
 'cientista:melhoria-genetica':{action:'genetic',cost:1000000},
 'cientista:objeto-usuario':{action:'cost',cost:500000000,grantNote:'Objeto Usuário criado (aplica Akuma no Mi ao objeto conforme aprovação do Narrador).'},
 'cientista:criar-raid-suit':{action:'cost',cost:1000000000,craftKind:'raid-suit'},
 'cientista:ciborguizacao':{action:'cyborgize',cost:10000000},
 'cientista:centelha-de-mother-flame':{action:'motherFlame',cost:50000000000,shipTarget:true},
 'cientista:capacidade-genial-regra-opcional':{action:'uses',uses:1,recovery:'long',useLabel:'Capacidade Genial'},
 // Contrabandista (p.143)
 'contrabandista:aquisicao-sombria':{action:'smuggle',presets:[preset('Item comum',0,0,{multiplier:2}),preset('Item raro / restrito',0,0,{multiplier:3}),preset('Item ilegal / proibido',0,0,{multiplier:5})]},
 'contrabandista:membro-do-submundo':test(16,0,{presets:[preset('Contatar informante / corretor',16),preset('Esconderijo seguro',14),preset('Documentos falsos',16),preset('Rota de fuga',15),preset('Passagem secreta / suborno',18)]}),
 'contrabandista:coiote':{action:'coyote'},
 // Cozinheiro (p.144)
 'cozinheiro:refeicao-do-chef':{action:'meal',cost:3000,kit:'kit-de-temperos',kitFormula:'1d4',parameters:[p('exhaustion','Exaustão adicional recuperada no descanso longo',1),p('dailyHealing','Cura diária de Nutrição Superior','2 * @nivel')]},
 'cozinheiro:preparo-perfeito':{action:'perfect',parameters:[p('uses','Usos por descanso longo','min(3, max(1, @con))'),p('healing','Cura por modificador de Constituição',5)]},
 'cozinheiro:alimento-energetico':{action:'caloric',multiTarget:true,parameters:[p('reserve','Dados Calóricos por descanso longo','1 + floor(@nivel / 2)'),p('die','Faces do dado de recuperação',6),p('cap','Limite de PP por nível do beneficiado',2)]},
 // Engenheiro (pp.145-146)
 'engenheiro:criar-submarino':{action:'shipService',shipTarget:true,serviceKind:'submarine'},
 'engenheiro:engenharia-avancada':{action:'shipService',shipTarget:true,serviceKind:'advanced',presets:[preset('Canhão de Energia',0,0,{subKind:'energyCannon'}),preset('Gerador de Energia',0,0,{subKind:'generator'}),preset('Sala das Máquinas',0,0,{subKind:'engineRoom'}),preset('Mini Submarino',0,0,{subKind:'miniSub'}),preset('Propulsão a Jato',0,0,{subKind:'jet'}),preset('Revestir com Kairoseki',0,0,{subKind:'kairoseki'})]},
 'engenheiro:criar-arma-de-grande-porte':{action:'installCannon',shipTarget:true,presets:[preset('Canhão Comum',0,0,{cannonModel:'common'}),preset('Canhão Aprimorado',0,0,{cannonModel:'improved'}),preset('Canhão Superior',0,0,{cannonModel:'superior'}),preset('Canhão de Longo Alcance',0,0,{cannonModel:'long'}),preset('Canhão de Energia',0,0,{cannonModel:'energy'})]},
 'engenheiro:conserto-avancado':{action:'shipRepair',shipTarget:true,advanced:true,presets:[preset('Normal (99% ou menos)',0,150000,{time:'2d6'}),preset('Danificado (70% ou menos)',0,1000000,{time:'4d6'}),preset('Muito danificado (30% ou menos)',0,3000000,{time:'8d6'})]},
 'engenheiro:construir-robo':{action:'buildRobot',cost:500000000,presets:[preset('Construir Robô (40 dias)',0,500000000,{robotMode:'build'}),preset('Ordem: Atacar',0,0,{robotMode:'order-attack'}),preset('Ordem: Defender (½ dano)',0,0,{robotMode:'order-defend'}),preset('Protocolo: Vingança/Salvar/Proteger',0,0,{robotMode:'protocol'})]},
 // Espião (p.147)
 'espiao:infiltrador':test(16,250000,{nat20Note:'20 natural: disfarce/identidade perfeita — indetectável por meios comuns!',presets:[preset('Criar identidade',16,250000),preset('Confeccionar máscara',0,0,{kit:'caixa-de-maquiagem',kitFormula:'1d4',roll:'1d20'})]}),
 'espiao:linguagem-de-espiao':test(14,0,{attribute:'presence',skill:'performance',presets:[preset('Transmitir mensagem oculta',14,0,{attribute:'presence',skill:'performance'}),preset('Instruir aliado (1×/dia)',0,0)]}),
 'espiao:dispositivo-de-espiao':{action:'spyGadget'},
 // Farmacêutico (p.148)
 'farmaceutico:drogas-especiais':{action:'craftDrug',presets:[preset('Rompante Lunar',0,250000,{drugId:'rompante-lunar'}),preset('Remédio Milagroso da Tribo Mink',0,500000,{drugId:'remedio-milagroso-mink'}),preset('Rumble Ball · 3 pílulas',0,100000,{drugId:'rumble-ball'}),preset('Energy Steroids',0,1000000,{drugId:'energy-steroids'}),preset('Antídoto Universal',0,300000,{drugId:'antidoto-universal'})]},
 'farmaceutico:controle-de-doencas':test(16,0,{presets:[preset('Analisar agente',16,0,{time:'3d6'}),preset('Criar cura · 5 doses',15,0,{craftKind:'disease-cure',quantity:5}),preset('Criar cura em massa',18,0,{craftKind:'disease-cure',quantity:1,mass:true})]}),
 'farmaceutico:toxicologia':test(0,0,{dynamicCD:true,presets:[preset('Investigação / Percepção (vantagem)',0,0,{skill:'investigation',autoAdvantage:true}),preset('Medicina (diagnosticar/tratar)',0,0,{skill:'medicine'}),preset('Sobrevivência (identificar/colher)',0,0,{skill:'survival'}),preset('Prestidigitação (aplicar veneno)',0,0,{skill:'sleightOfHand'})]}),
 // Ferreiro (p.149)
 'ferreiro:forjar-equipamentos':test(16,0,{attributeChoices:['strength','dexterity','wisdom'],variableCost:true}),
 'ferreiro:laminas':{action:'forgeBlade',cost:20000,variableCost:true,kit:'lingote-de-metal',kitFormula:'1',presets:[preset('Registrar Lâmina Comum (+1 PF a cada 10)',0,20000,{upgradeId:'common'}),preset('Wazamono (2 PF)',0,20000,{upgradeId:'wazamono'}),preset('Ryo Wazamono (4 PF)',0,20000,{upgradeId:'ryo-wazamono'}),preset('Ô Wazamono (6 PF)',0,20000,{upgradeId:'o-wazamono'}),preset('Saijo Ô Wazamono (10 PF)',0,20000,{upgradeId:'saijo-o-wazamono'}),preset('Expertise (1 PF)',0,20000,{upgradeId:'expertise'}),preset('Supremacia (2 PF)',0,20000,{upgradeId:'supremacia'}),preset('Densidade (1 PF)',0,20000,{upgradeId:'densidade'}),preset('Dureza (1 PF)',0,20000,{upgradeId:'dureza'}),preset('Balanço (2 PF)',0,20000,{upgradeId:'balanco'}),preset('Fio (2 PF · +1 passo de dano)',0,20000,{upgradeId:'fio'})]},
 'ferreiro:aprimorar-consertar-equipamento':test(16,20000,{attributeChoices:['strength','dexterity','wisdom'],variableCost:true,kit:'lingote-de-metal',kitFormula:'1',nat1Breaks:true,presets:[preset('Revestir c/ Kairoseki (1 arma ou 10 mun.)',16,20000,{modKind:'kairoseki'}),preset('Criar 20 munições 1d12',16,20000,{modKind:'ammo-1d12'}),preset('Ampliar alcance (+6 m / +6 m)',16,20000,{modKind:'range'}),preset('Bônus de acerto +3 (degrada em 3 enc.)',16,20000,{modKind:'hit-bonus'}),preset('Consertar equipamento',16,20000,{modKind:'repair'})]}),
 // Informante (p.150)
 'informante:chantagem':test(17),
 'informante:buscar-tripulante':test(14,0,{searchCrew:true,presets:Object.entries({Adestrador:14,Botânico:17,'Caçador de Recompensas':14,Carpinteiro:14,Cientista:20,Contrabandista:16,Cozinheiro:14,Engenheiro:17,Espião:20,Farmacêutico:18,Ferreiro:15,Inventor:19,Jornalista:16,Médico:16,Músico:16,Navegador:14,Psiquiatra:16,Timoneiro:14}).map(([name,cd])=>preset(name,cd))}),
 'informante:sempre-informado':test(14,0,{presets:[preset('Identificar figura importante (CD 14)',14),preset('Barganha (−40% no preço intermediado)',0,0,{bargain:true})]}),
 'informante:analisar-e-buscar-informacoes':test(15,0,{presets:[preset('Consultar arquivos',15),preset('Acontecimentos recentes',17)]}),
 // Inventor (p.151)
 'inventor:criar-engenhoca':test(18,450000,{allowNewTech:true,craftKind:'inventor-gadget',materials:true,presets:[preset('Cool Shooter',18,450000,{gadgetId:'cool-shooter'}),preset('Clima-Tact',14,90000,{gadgetId:'clima-tact'}),preset('Perfect Clima-Tact',15,180000,{gadgetId:'perfect-clima-tact'}),preset('Sorcery Clima-Tact',18,300000,{gadgetId:'sorcery-clima-tact'}),preset('Burn Bazooka',17,500000,{gadgetId:'burn-bazooka'}),preset('Eisen Whip',16,180000,{gadgetId:'eisen-whip'}),preset('Burn Blade',17,150000,{gadgetId:'burn-blade'}),preset('Flash Gun',17,150000,{gadgetId:'flash-gun'}),preset('Jet Board / Jet Gauntlet',17,80000,{gadgetId:'jet-board-gauntlet'}),preset('Heat Javelin',17,120000,{gadgetId:'heat-javelin'}),preset('Kabuto',15,70000,{gadgetId:'kabuto'}),preset('Jet Ski',16,47000,{gadgetId:'jet-ski'}),preset('Cutter Shell',17,250000,{gadgetId:'cutter-shell'}),preset('Milky Arrow',15,3000,{gadgetId:'milky-arrow'})]}),
 'inventor:engenhocas-avancadas':test(18,6000000,{craftKind:'inventor-gadget',materials:true,presets:[preset('Bubble Gun',18,6000000,{gadgetId:'bubble-gun'}),preset('Bubble Shield',18,3500000,{gadgetId:'bubble-shield'}),preset('GP Flower',18,250000,{gadgetId:'gp-flower'}),preset('Disparador de Pop Green',18,90000,{gadgetId:'disparador-pop-green'})]}),
 'inventor:invencao-improvisada-regra-opcional':test(0,0,{dynamicCD:true}),
 // Jornalista (p.152)
 'jornalista:interpretar-fatos':test(0,0,{dynamicCD:true,nat20Note:'20 natural: análise extraordinária — o Narrador revela um detalhe oculto extra.'}),
 'jornalista:apurar-a-verdade':test(17,0,{skill:'insight'}),
 'jornalista:registro-impecavel':test(0,0,{dynamicCD:true,autoAdvantage:true}),
 'jornalista:coletor-de-provas':test(15,0,{skill:'investigation'}),
 'jornalista:rede-de-informacoes':{action:'uses',uses:1,recovery:'long'},
 'jornalista:fake-news':{action:'roll',roll:'1d6',rollLabel:'Dias até possível retratação'},
 'jornalista:manipular-narrativas':test(15,0,{attribute:'presence',skill:'persuasion',presets:[preset('Convencer multidão / NPC',15,0,{attribute:'presence',skill:'persuasion'}),preset('Disseminar narrativa pela imprensa',15,0,{attribute:'presence',skill:'persuasion'})]}),
 'jornalista:pressao-da-imprensa':{action:'roll',roll:'1d6',rollLabel:'Semanas de pressão'},
 // Médico (pp.153-154)
 'medico:tratar-ferimentos':{action:'treat',shipRoom:'enfermaria',kit:'kit-medico',kitFormula:'1d4',parameters:[p('reserve','Dados Curativos por descanso longo','2 * @nivel'),p('die','Faces do dado de recuperação',6),p('cap','Limite de cura por nível do beneficiado',20)]},
 'medico:especialista-em-cura':{parameters:[p('fixedHealing','Multiplicador de cura fixa externa',1.5),p('minimum','Mínimo proporcional da cura com dados externa',0.5),p('step','Aumentar dados de cura externa (1: sim)',1)]},
 'medico:paramedicina':test(18,0,{action:'paramedic',kit:'kit-de-primeiros-socorros',kitFormula:'1d4',parameters:[p('temporary','PV temporários',50),p('healing','Fração dos PV máximos recuperada',0.5)]}),
 'medico:tratar-doencas':test(18,0,{kit:'kit-medico',kitFormula:'1d4',patientCD:true,presets:[preset('Doença específica',18),preset('Doença não especificada',16,30000,{time:'1d4 + 1'})]}),
 'medico:inspecao-medica':{action:'inspection',multiTarget:true},
 'medico:cirurgia':test(16,75000,{kit:'kit-medico',kitFormula:'1d4',patientCD:true,presets:[preset('Costela quebrada',16,75000),preset('Hemorragia interna',16,75000),preset('Membro deslocado',13,75000),preset('Crânio fraturado',15,100000),preset('Corte profundo',15,100000),preset('Membro quebrado',16,100000),preset('Fratura exposta',17,125000),preset('Órgão perfurado',17,125000),preset('Membro decepado',18,125000)]}),
 // Músico (p.155)
 'musico:alma-de-artista':{action:'uses',uses:3,recovery:'long',useLabel:'Exigir nova salvaguarda'},
 'musico:repertorio-encantador':{action:'endSong'},
 ...Object.fromEntries(['da-paz','da-seducao','do-heroi','de-ninar','da-distracao','da-danca-irresistivel','do-desrespeito'].map(name=>['musico:musica-'+name,{action:'song',songId:'musica-'+name,multiTarget:name==='de-ninar'||name==='da-paz'||name==='da-distracao'||name==='da-danca-irresistivel',parameters:[p('save','CD da salvaguarda de Presença','8 + @prof + @pre'),p('range','Alcance em metros',15)],...(name==='de-ninar'?{roll:'30d10'}:{})}])),
 // Navegador (p.156)
 'navegador:navegacao':test(0,0,{dynamicCD:true,shipTarget:true,presets:[preset('Blues',12),preset('Paradise',16),preset('Novo Mundo',18),preset('Outros mares',14)]}),
 'navegador:previsao-maritima':test(12,0,{time:'1d4',shipTarget:true,presets:[preset('Blues',12),preset('Paradise',16),preset('Novo Mundo',18),preset('Outros mares',14)]}),
 'navegador:criar-mapa':test(10,0,{shipTarget:true,craftKind:'sea-map',presets:[preset('Blues',10),preset('Paradise',14),preset('Novo Mundo',16),preset('Outros mares',12)]}),
 // Psiquiatra (p.157)
 'psiquiatra:perspicacia-psicologica':test(16,0,{skill:'insight'}),
 'psiquiatra:analise-comportamental':test(16,0,{skill:'insight'}),
 'psiquiatra:diagnosticando':{action:'mentalPoints'},
 'psiquiatra:terapia-de-crise':{action:'condition'},
 'psiquiatra:discurso-desmotivacional':test(17,0,{skill:'insight',targetEffect:'demotivate'}),
 'psiquiatra:xadrez-mental':test(0,0,{skill:'insight',dynamicCD:true}),
 'psiquiatra:aprimorar-personalidade':{action:'personalityCare',multiTarget:true},
 // Timoneiro (p.158)
 'timoneiro:combate':{action:'maneuver',shipTarget:true,parameters:[p('reserve','Dados de Manobra por descanso longo','2 * @nivel'),p('die','Faces do dado de redução',10)]},
 'timoneiro:conducao':{action:'shipStatus',shipTarget:true,statusKind:'conducao'},
 'timoneiro:controle':{action:'shipControl',shipTarget:true,presets:[preset('Cavalgar Correntes',0,0,{controlAction:'rideCurrent'}),preset('Impulso (3 manobras · +6 nós)',0,0,{controlAction:'impulse'}),preset('Surf Naval (4 manobras · desvant.)',0,0,{controlAction:'surf'})]},
 'timoneiro:manobrar-desastres-naturais':{action:'shipDisaster',shipTarget:true,presets:[preset('Teste de Desastre Natural',0,0,{disasterAction:'check'}),preset('Reação Instintiva (1×/viagem)',0,0,{disasterAction:'instinctive'}),preset('Controle Sob Pressão (1×/viagem)',0,0,{disasterAction:'pressure'})]},
 // Sem Profissão (p.134)
 'sem-profissao:ajudante-perfeito':{action:'uses',uses:3,recovery:'long',allyHelp:true,parameters:[p('bonus','Bônus no teste do aliado',5)]}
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
