export const WEAPON_NON_EXPERTISE_IDS=new Set([
 'escopeta',
 'metralhadora',
 'dinamite',
 'ataque-desarmado',
 'chute-black-leg',
 'guerrilheiro-corporal',
 'cyborg-corporal',
 'rokushiki-corporal'
]);

const expertiseEntry=(id,name,weaponLabel,description,profile)=>Object.freeze({id,name,weaponLabel,description,profile:Object.freeze(profile)});

export const WEAPON_EXPERTISES=Object.freeze({
 'adaga-kunai':expertiseEntry('adaga-kunai','Sangramento','Adaga/Kunai','A criatura atingida recebe a condição “Sangramento”.',{status:'bleeding'}),
 kogatana:expertiseEntry('kogatana','Sangramento','Kogatana','A criatura atingida recebe a condição “Sangramento”.',{status:'bleeding'}),
 shuriken:expertiseEntry('shuriken','Sangramento','Shuriken','A criatura atingida recebe a condição “Sangramento”.',{status:'bleeding'}),
 'daito-katana':expertiseEntry('daito-katana','Deflexão Perfeita','Daito Katana','A próxima jogada de ataque (comum) feita contra você, até o final do seu próximo turno, falha.',{self:true,kind:'autoMiss'}),
 'espada-montante':expertiseEntry('espada-montante','Postura Defensiva (+2 CR)','Espada Montante','Você recebe +2 na Classe de Resistência, até o início do seu próximo turno.',{self:true,kind:'defense',amount:2,point:'start'}),
 katana:expertiseEntry('katana','Dano Maximizado','Katana','Os dados de dano da arma são maximizados.',{self:true,kind:'maximize'}),
 machado:expertiseEntry('machado','Impulso Empoderado','Machado','Você recebe a condição “Empoderado”, até o final do seu próximo turno.',{self:true,status:'empowered'}),
 'machado-grande':expertiseEntry('machado-grande','Golpe em Arco (3 m)','Machado Grande','Você causa 1d6 de dano Cortante em todas as criaturas a até 3 metros de você.',{kind:'areaDamage',formula:'1d6',type:'slashing'}),
 'naginata-alabarda':expertiseEntry('naginata-alabarda','Varredura Ampla (3 m)','Naginata/Alabarda','Você causa 1d6 de dano em todas as criaturas a até 3 metros de você.',{kind:'areaDamage',formula:'1d6',type:'slashing'}),
 nodachi:expertiseEntry('nodachi','Corte Preciso (Crítico 16-20)','Nodachi','Sua próxima jogada de ataque (comum), até o final do seu próximo turno, tem margem de acerto crítico 16-20.',{self:true,kind:'critical',amount:16}),
 mosquete:expertiseEntry('mosquete','Disparo Preciso (Crítico 16-20)','Mosquete','Sua próxima jogada de ataque (comum), até o final do seu próximo turno, tem margem de acerto crítico 16-20.',{self:true,kind:'critical',amount:16}),
 rapieira:expertiseEntry('rapieira','Esquiva Absoluta (Destreza)','Rapieira','A próxima Salvaguarda de Destreza recebe sucesso automático, até o fim do encontro de combate.',{self:true,kind:'autoDexSave',encounter:true}),
 sabre:expertiseEntry('sabre','Vitalidade Temporária (+20 PV)','Sabre','Você recebe 20 Pontos de Vida temporários, que duram até o início do seu próximo turno.',{self:true,kind:'temporary',amount:20,point:'start'}),
 'escudo-de-ferro':expertiseEntry('escudo-de-ferro','Proteção Temporária (+20 PV)','Escudo de Ferro','Você recebe 20 Pontos de Vida temporários, que duram até o início do seu próximo turno.',{self:true,kind:'temporary',amount:20,point:'start'}),
 shikomizue:expertiseEntry('shikomizue','Estocada Certeira (+3 Acerto)','Shikomizue','A sua próxima jogada de ataque (comum ou Técnicas), até o final do seu próximo turno, recebe +3 de acerto.',{self:true,kind:'accuracy',amount:3}),
 'luva-de-ferro':expertiseEntry('luva-de-ferro','Golpe Certeiro (+3 Acerto)','Luva de Ferro','A sua próxima jogada de ataque (comum ou Técnicas), até o final do seu próximo turno, recebe +3 de acerto.',{self:true,kind:'accuracy',amount:3}),
 bastao:expertiseEntry('bastao','Derrubar (Caído)','Bastão','A criatura atingida recebe a condição “Caído”.',{status:'prone'}),
 'kanabo-tacape':expertiseEntry('kanabo-tacape','Esmagar ou Arremessar (6 m / +1d8)','Kanabo/Tacape','Ao final do cálculo de dano, empurre a criatura por 6 metros ou adicione 1d8 de dano Contundente adicional.',{kind:'pushOrDamage',formula:'1d8',type:'bludgeoning',meters:6}),
 'martelo-de-guerra':expertiseEntry('martelo-de-guerra','Impacto Arrasador (6 m / +1d8)','Martelo de Guerra','Ao final do cálculo de dano, empurre a criatura por 6 metros ou adicione 1d8 de dano adicional.',{kind:'pushOrDamage',formula:'1d8',type:'bludgeoning',meters:6}),
 nunchaku:expertiseEntry('nunchaku','Sequência Contundente (+1d12)','Nunchaku','Ao final do cálculo de dano, adicione 1d12 de dano Contundente.',{kind:'extraDamage',formula:'1d12',type:'bludgeoning'}),
 'par-de-tonfas':expertiseEntry('par-de-tonfas','Guarda Dupla (+2 CR)','Par de Tonfas','Você recebe +2 na Classe de Resistência, até o início do seu próximo turno.',{self:true,kind:'defense',amount:2,point:'start'}),
 'canhao-bazuca':expertiseEntry('canhao-bazuca','Recuo Propulsor (+6 m)','Canhão/Bazuca','Você recebe +6 metros de deslocamento, até o fim do seu próximo turno.',{self:true,kind:'movement',amount:6}),
 pistola:expertiseEntry('pistola','Tiro Rápido (+2 Ataques)','Pistola','Caso tenha errado uma ou mais jogadas de ataque (comum ou Técnicas) no turno atual, você recebe 2 jogadas de ataque (comum) adicionais que causam apenas o dano da munição.',{self:true,kind:'extraAttacks'}),
 lanca:expertiseEntry('lanca','Estocada Dupla (+2 Ataques)','Lança','Caso tenha errado uma ou mais jogadas de ataque (comum ou Técnicas) no turno atual, você recebe 2 jogadas de ataque (comum) adicionais que causam apenas o dano da lança.',{self:true,kind:'extraAttacks'}),
 'arco-estilingue':expertiseEntry('arco-estilingue','Tiro Provocante (Enfurecido)','Arco/Estilingue','A criatura atingida recebe a condição “Enfurecido”, até o final do próximo turno da criatura.',{status:'enraged'}),
 chicote:expertiseEntry('chicote','Enlaçar (Incapacitado)','Chicote','A criatura atingida recebe a condição “Incapacitado”, até o final do próximo turno da criatura.',{status:'incapacitated'}),
 foice:expertiseEntry('foice','Puxão Letal (1,5 m / +1d8)','Foice','Ao final do cálculo de dano, puxe a criatura para 1,5 metro de você ou adicione 1d8 de dano adicional.',{kind:'pullOrDamage',formula:'1d8',meters:1.5}),
 mangual:expertiseEntry('mangual','Quebra-Guarda (+Metade CR)','Mangual','Ao final do cálculo de dano, adicione pontos de dano extra em um valor igual à metade da CR do alvo.',{kind:'halfDefenseDamage'}),
 tridente:expertiseEntry('tridente','Farpado (Metade Deslocamento)','Tridente','A criatura atingida tem seu deslocamento reduzido pela metade, até o final do próximo turno dela.',{kind:'slowHalf'}),
 zarabatana:expertiseEntry('zarabatana','Dardo Paralisante (Impedido)','Zarabatana','A criatura atingida recebe a condição “Impedido”, até o final do próximo turno da criatura.',{status:'restrained'})
});

export const EXPERTISE_PROFILES=Object.freeze(
 Object.fromEntries(Object.entries(WEAPON_EXPERTISES).map(([id,entry])=>[id,entry.profile]))
);

export const WEAPON_EXPERTISE_OPTIONS=Object.freeze([
 Object.freeze({value:'none',label:'Nenhuma'}),
 Object.freeze({value:'',label:'Automática (identificador ou texto abaixo)'}),
 ...Object.values(WEAPON_EXPERTISES)
  .map(entry=>Object.freeze({value:entry.id,label:`${entry.weaponLabel} — ${entry.name}`}))
  .sort((a,b)=>a.label.localeCompare(b.label,'pt-BR'))
]);

const OFFICIAL_EXPERTISE_DESCRIPTIONS=new Set(Object.values(WEAPON_EXPERTISES).map(entry=>entry.description));

export function resolveWeaponExpertiseData(item,{martialExpertiseId=''}={}){
 if(!item||item.type!=='weapon')return null;
 const weapon=item.system?.weapon??{};
 const explicitId=String(weapon.expertiseId??'').trim();
 if(explicitId==='none'&&!martialExpertiseId)return null;
 const fallbackId=String(item.system?.identifier??'').trim();
 const targetId=explicitId&&explicitId!=='none'
  ?explicitId
  :(martialExpertiseId||(WEAPON_EXPERTISES[fallbackId]?fallbackId:''));
 const entry=targetId?WEAPON_EXPERTISES[targetId]:null;
 const manualText=String(weapon.expertise??'').trim();
 if(entry){
  const description=manualText&&(!explicitId||!OFFICIAL_EXPERTISE_DESCRIPTIONS.has(manualText))
   ?manualText
   :entry.description;
  return {id:entry.id,name:entry.name,weaponLabel:entry.weaponLabel,description,profile:entry.profile};
 }
 if(manualText&&explicitId!=='none'){
  return {id:fallbackId||'custom',name:'Expertise personalizada',weaponLabel:item.name??'Personalizada',description:manualText,profile:null};
 }
 return null;
}

export function configureWeaponExpertiseCatalog(item){
 if(item?.type!=='weapon')return item;
 const id=String(item.system?.identifier??'').trim();
 const entry=WEAPON_EXPERTISES[id];
 const expertiseId=item.system?.weapon?.expertiseId||(entry?id:'none');
 const expertise=String(item.system?.weapon?.expertise??'').trim()||(entry?.description??'');
 return {
  ...item,
  system:{
   ...item.system,
   weapon:{
    reload:false,
    normalRange:0,
    maximumRange:0,
    properties:[],
    ...(item.system?.weapon??{}),
    expertiseId,
    expertise
   }
  }
 };
}

export const WEAPON_BOOK_RULES = "<div class=\"op-book-text\">8.4 – ARMAS \nSeu Estilo de Combate concede proficiência com determinadas armas, refletindo o foco e a especialização do estilo. A \nhabilidade de manejar um sabre ou uma pistola com eficiência pode ser a diferença entre a vida e a morte em batalha. \nCada arma é classificada como corpo a corpo ou à distância: \n Armas corpo a corpo são utilizadas para atacar alvos a até 1,5 metro de distância. \n Armas à distância são usadas para atingir alvos a distâncias elevadas, disparando projéteis ou arremessando \nobjetos. \n \nPROFICIÊNCIA EM ARMA \nSeu Estilo de Combate e seus treinamentos concedem proficiência com armas específicas ou com categorias de armas. \nExistem quatro categorias principais: \n Armas Cortantes: Lâminas afiadas utilizadas em combate corpo a corpo. Cada tipo causa um dano específico e é \nessencial para espadachins desferirem suas Técnicas. \n Armas de Fogo: Disparam projéteis utilizando pólvora. Seu alcance e tipo de munição variam conforme a arma, e \ncada projétil possui um dano próprio. \n Armas Especiais: Requerem treinamento específico, condições ou descrições detalhadas de uso. Podem ser corpo \na corpo ou à distância, cortantes ou de fogo. \n Armas Marciais: Funcionam como extensões do corpo do usuário. Seus ataques podem ser considerados como \nataques corpo a corpo desarmados para efeitos de habilidades e Técnicas. Elas otimizam movimentos marciais \naprendidos em treinamentos. \n \nSe você possui proficiência com uma arma, adiciona seu Bônus de Proficiência nas jogadas de ataque (comum ou \nTécnicas) feitas com ela. Caso contrário, não adiciona esse bônus ao realizar um ataque com a arma. \n \nEXPERTISE  \nAo obter um acerto crítico natural em uma jogada de ataque (comum), a maioria das armas concede um efeito \nadicional, que varia de acordo com a arma utilizada. Você só pode se beneficiar da expertise de armas nas quais seja \nproficiente. \n Cada efeito está descrito nas tabelas de armas apresentadas a seguir neste capítulo. Esses efeitos não se \nacumulam em você nem nas criaturas atingidas, podendo permanecer ativo apenas 1 efeito de cada vez em cada \ncriatura. \n \nPROPRIEDADES DAS ARMAS \nMuitas armas possuem propriedades especiais que afetam sua utilização em combate. Abaixo, estão as descrições das \npropriedades mais comuns: \n Acuidade: Você pode usar seu modificador de Força ou Destreza para jogadas de ataque (comum) e dano com essa \narma (escolha o mesmo modificador para ambas). \n Alcance: A arma aumenta o alcance corpo a corpo do ataque em 1,5 metro. \n Arma de Cerco: Feitas para destruir construções. Quando atingem uma estrutura, o dano final é dobrado. \n Arremesso: A arma pode ser lançada para realizar uma jogada de ataque à distância. Se for originalmente uma \narma corpo a corpo, use o mesmo modificador de atributo que usaria normalmente. Por exemplo, um machado usa \nForça; uma adaga pode usar Força ou Destreza, por t ambém ter Acuidade. Essa arma pode ser sacada como parte \nde uma jogada de ataque (comum ou Técnicas) de arremesso. \n Distância (normal/máxima):  O alcance do ataque é sempre exibido entre parênteses após as propriedades \ndistância, munição ou arremesso. Ao atacar além da distância normal, o ataque sofre desvantagem. Não é possível \natacar além da distância máxima. \n Duas Mãos: A arma requer ambas as mãos para ser usada. Essa exigência se aplica apenas durante o ataque, não \nenquanto ela é carregada. \n Munição: Armas com essa propriedade requerem munição apropriada. Sacar ou recarregar a munição faz parte do \nataque. Após o combate, em armas como arcos, é possível recuperar metade das flechas gastas se tiver 1 minuto \npara procurar. \n Pesada: Criaturas Pequenas (ou menores) têm desvantagem em jogadas de ataque (comum) com essa arma, devido \nao seu tamanho e peso. \n Recarga: Permite apena 1 disparo por rodada, seja usando uma ação, ação bônus ou reação, independentemente \nde quantos ataques o personagem possua. \n Versátil: Pode ser usada com uma ou duas mãos. O valor entre parênteses indica o dano causado quando \nempunhada com as duas mãos. \n \nARMAS IMPROVISADAS \nEm certas situações, personagens podem precisar usar o que estiver ao alcance como arma. Uma arma improvisada é \nqualquer objeto que possa ser empunhado com uma ou duas mãos —  como uma garrafa quebrada, um pé de mesa, uma \nfrigideira, uma roda de carroça ou até um animal morto. \n Objetos sem similaridade com armas existentes causam 1d4 de dano, com o tipo definido pelo Narrador; \n Usar uma arma de ataque à distância em combate corpo a corpo, ou arremessar uma arma corpo a corpo sem a propriedade \narremesso, também causa 1d4 de dano; \n Armas improvisadas de arremesso têm alcance normal de 6 metros e alcance máximo de 18 metros.</div>";
