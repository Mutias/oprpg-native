// Presets oficiais de Akuma no Mi (Logia, Paramecia e Zoan) prontos para arrastar e configurar a ficha.
function fruitPreset({id,identifier,name,img,category,mode,subtype='common',rarity,aspect,predator=false,traits=[],notes,starterTechnique}){
  return {
    id,
    name,
    type:'fruit',
    img,
    system:{
      identifier,
      origin:'official',
      contentVersion:'2.1',
      source:'OP RPG — Jogador 2.1 · Cap. 6',
      rulesReviewed:true,
      description:`<p><strong>${name}</strong> (${category.toUpperCase()}${category==='zoan'?` · ${subtype}`:''} · Raridade ${rarity}). ${notes}</p><p>Ao arrastar este item para a ficha, o perfil da Akuma no Mi, o Aspecto, os Traços elegíveis e a técnica inicial de 1º grau serão configurados automaticamente.</p>`
    },
    flags:{
      'oprpg-native':{
        fruitPreset:{name,category,mode,subtype,rarity,aspect,predator,traits,notes,starterTechnique}
      }
    }
  };
}

export const FRUIT_PRESETS_CATALOG=[
  // LOGIA (4)
  fruitPreset({
    id:'catalog-fruit-mera-mera',identifier:'fruit-mera-mera-no-mi',name:'Mera Mera no Mi (Fogo)',img:'icons/svg/fire.svg',
    category:'logia',mode:'advanced',subtype:'common',rarity:'S',aspect:'elemental',
    notes:'Concede controle completo e geração elemental de chamas intensas.',
    starterTechnique:{name:'Hiken · Punho de Fogo',damageFormula:'3d6',damageType:'fire',range:'Linha de 9 metros',kind:'attack',description:'Concentra chamas no punho e dispara uma coluna de fogo contra o alvo.'}
  }),
  fruitPreset({
    id:'catalog-fruit-goro-goro',identifier:'fruit-goro-goro-no-mi',name:'Goro Goro no Mi (Relâmpago)',img:'icons/svg/lightning.svg',
    category:'logia',mode:'advanced',subtype:'common',rarity:'S',aspect:'elemental',
    notes:'Transforma o usuário em eletricidade pura, com altíssima velocidade e descargas de raio.',
    starterTechnique:{name:'El Thor',damageFormula:'3d6',damageType:'lightning',range:'Esfera de 6 m (alcance 18 m)',kind:'save',saveAttribute:'dexterity',description:'Invoca um pilar vertical de relâmpagos que fulmina a área alvo.'}
  }),
  fruitPreset({
    id:'catalog-fruit-hie-hie',identifier:'fruit-hie-hie-no-mi',name:'Hie Hie no Mi (Gelo)',img:'icons/svg/frozen.svg',
    category:'logia',mode:'advanced',subtype:'common',rarity:'S',aspect:'elemental',
    notes:'Permite gerar e manipular gelo instantaneamente, congelando superfícies e adversários.',
    starterTechnique:{name:'Ice Block · Partisan',damageFormula:'3d6',damageType:'cold',range:'15 metros',kind:'attack',description:'Moldura e lança múltiplas lanças de gelo perfurantes contra um oponente.'}
  }),
  fruitPreset({
    id:'catalog-fruit-suna-suna',identifier:'fruit-suna-suna-no-mi',name:'Suna Suna no Mi (Areia)',img:'icons/svg/daze.svg',
    category:'logia',mode:'advanced',subtype:'common',rarity:'A',aspect:'elemental',
    notes:'Controla tempestades de areia, desidratação e lâminas abrasivas de areia compactada.',
    starterTechnique:{name:'Desert Spada',damageFormula:'3d6',damageType:'slashing',range:'Linha de 12 metros',kind:'save',saveAttribute:'dexterity',description:'Fende o solo com uma lâmina veloz de areia compactada.'}
  }),

  // PARAMECIA (4)
  fruitPreset({
    id:'catalog-fruit-gomu-gomu',identifier:'fruit-gomu-gomu-no-mi',name:'Gomu Gomu no Mi (Borracha)',img:'icons/svg/explosion.svg',
    category:'paramecia',mode:'simple',subtype:'common',rarity:'B',aspect:'alternative',
    notes:'Corpo inteiramente elástico e resistente a impactos, permitindo ataques com alcance estendido.',
    starterTechnique:{name:'Gomu Gomu no Pistol',damageFormula:'2d8',damageType:'bludgeoning',range:'9 metros',kind:'attack',description:'Estica o braço em alta tensão para desferir um soco à distância.'}
  }),
  fruitPreset({
    id:'catalog-fruit-ope-ope',identifier:'fruit-ope-ope-no-mi',name:'Ope Ope no Mi (Cirurgia)',img:'icons/svg/aura.svg',
    category:'paramecia',mode:'advanced',subtype:'common',rarity:'S',aspect:'alternative',
    notes:'Cria salas operacionais espaciais (Room) para teleporte, cortes cirúrgicos e manipulação interna.',
    starterTechnique:{name:'Room · Shambles / Tact',damageFormula:'3d6',damageType:'slashing',range:'Esfera de 9 metros',kind:'save',saveAttribute:'constitution',description:'Abre uma zona operacional e manipula objetos ou aplica cortes espaciais.'}
  }),
  fruitPreset({
    id:'catalog-fruit-gura-gura',identifier:'fruit-gura-gura-no-mi',name:'Gura Gura no Mi (Tremor)',img:'icons/svg/acid.svg',
    category:'paramecia',mode:'advanced',subtype:'common',rarity:'S',aspect:'alternative',
    notes:'Gera ondas de choque e vibrações sísmicas capazes de abalar o ar, o mar e estruturas.',
    starterTechnique:{name:'Kaishin · Golpe Sísmico',damageFormula:'3d6',damageType:'bludgeoning',range:'Cone de 6 metros',kind:'save',saveAttribute:'strength',description:'Trinca o ar ao redor do punho e libera uma onda destrutiva de tremor.'}
  }),
  fruitPreset({
    id:'catalog-fruit-ito-ito',identifier:'fruit-ito-ito-no-mi',name:'Ito Ito no Mi (Fios)',img:'icons/svg/net.svg',
    category:'paramecia',mode:'advanced',subtype:'common',rarity:'A',aspect:'alternative',
    notes:'Produz fios microscópicos cortantes e resistentes para combate, controle e locomoção.',
    starterTechnique:{name:'Goshikito · Fios Cortantes',damageFormula:'3d6',damageType:'slashing',range:'12 metros',kind:'attack',description:'Cinco fios tensionados emergem dos dedos e rasgam o alvo à distância.'}
  }),

  // ZOAN (4 — usando exclusivamente TRAITS validados de ZOAN_TRAITS)
  fruitPreset({
    id:'catalog-fruit-neko-leopardo',identifier:'fruit-neko-neko-modelo-leopardo',name:'Neko Neko no Mi · Modelo Leopardo',img:'icons/svg/pawprint.svg',
    category:'zoan',mode:'',subtype:'common',rarity:'B',aspect:'vigor',predator:true,
    traits:['faro-agucado','bote'],
    notes:'Zoan Carnívora (Predador) ágil com faro aguçado, garras e botes explosivos.',
    starterTechnique:{name:'Bote do Leopardo',damageFormula:'2d8',damageType:'slashing',range:'Corpo a corpo · 1,5 m',kind:'attack',description:'Avança na forma híbrida rasgando o alvo com garras e presas.'}
  }),
  fruitPreset({
    id:'catalog-fruit-tori-falcao',identifier:'fruit-tori-tori-modelo-falcao',name:'Tori Tori no Mi · Modelo Falcão',img:'icons/svg/wing.svg',
    category:'zoan',mode:'',subtype:'common',rarity:'A',aspect:'vigor',predator:false,
    traits:['voo','ataque-de-mergulho'],
    notes:'Zoan alada com voo sustentado, visão aguçada e investidas aéreas de mergulho.',
    starterTechnique:{name:'Mergulho do Falcão',damageFormula:'2d8',damageType:'slashing',range:'Corpo a corpo · 1,5 m',kind:'attack',description:'Desce em alta velocidade sobre o oponente aproveitando o impulso do voo.'}
  }),
  fruitPreset({
    id:'catalog-fruit-ryu-alossauro',identifier:'fruit-ryu-ryu-modelo-alossauro',name:'Ryu Ryu no Mi · Modelo Alossauro',img:'icons/svg/skull.svg',
    category:'zoan',mode:'',subtype:'ancestral',rarity:'A',aspect:'vigor',predator:true,
    traits:['faro-agucado','chifre-garra','criatura-robusta'],
    notes:'Zoan Ancestral predadora dotada de resistência brutal, garras pré-históricas e mordida feroz.',
    starterTechnique:{name:'Mordida Pré-Histórica',damageFormula:'3d6',damageType:'piercing',range:'Corpo a corpo · 1,5 m',kind:'attack',description:'Morde com a força da forma ancestral dilacerando armaduras e ossos.'}
  }),
  fruitPreset({
    id:'catalog-fruit-uo-seiryu',identifier:'fruit-uo-uo-modelo-seiryu',name:'Uo Uo no Mi · Modelo Seiryu (Dragão Azul)',img:'icons/svg/sun.svg',
    category:'zoan',mode:'',subtype:'mythical',rarity:'S',aspect:'alternative',predator:true,
    traits:['voo','casco-protetor','pele-resistente'],
    notes:'Zoan Mítica dracônica com escamas quase impenetráveis, voo e sopro elemental.',
    starterTechnique:{name:'Bolo Breath · Sopro Dracônico',damageFormula:'3d6',damageType:'fire',range:'Cone de 9 metros',kind:'save',saveAttribute:'dexterity',description:'Expele uma rajada incandescente de calor dracônico pela boca.'}
  })
];
