import {SPECIES_BOOK_TEXT} from './species-book-text.mjs';
import {RACIAL_BENEFITS,SPECIES_DIFFICULTIES,SPECIES_SIZES,benefitSteps} from './species-rules.mjs';
// Jogador 2.1 pp.15–32. Contextual features remain explicit reference documents.
const PROFILES = [
  {
    "identifier": "anoes",
    "name": "Anões",
    "family": "Anões",
    "page": 16,
    "baseHP": 8,
    "movement": 9,
    "swimming": 4.5,
    "sizeCategories": [
      "tiny"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "corpo-pequeno",
      "hospede-feerico"
    ],
    "difficulty": "anoes",
    "ancestries": []
  },
  {
    "identifier": "celestiais",
    "name": "Celestiais",
    "family": "Celestiais",
    "page": 18,
    "baseHP": 10,
    "movement": 12,
    "swimming": 3,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "heranca-cultural"
    ],
    "difficulty": "celestiais",
    "ancestries": []
  },
  {
    "identifier": "celestiais-birkans",
    "name": "Celestiais — Birkans",
    "family": "Celestiais",
    "page": 18,
    "baseHP": 10,
    "movement": 12,
    "swimming": 3,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "heranca-cultural",
      "sacerdote-celestial"
    ],
    "difficulty": "celestiais",
    "ancestries": [
      "celestiais"
    ]
  },
  {
    "identifier": "celestiais-shandians",
    "name": "Celestiais — Shandians",
    "family": "Celestiais",
    "page": 18,
    "baseHP": 10,
    "movement": 12,
    "swimming": 3,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "heranca-cultural",
      "guerreiro-celestial"
    ],
    "difficulty": "celestiais",
    "ancestries": [
      "celestiais"
    ]
  },
  {
    "identifier": "celestiais-skypeans",
    "name": "Celestiais — Skypeans",
    "family": "Celestiais",
    "page": 18,
    "baseHP": 10,
    "movement": 12,
    "swimming": 3,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "heranca-cultural",
      "diplomata-celestial"
    ],
    "difficulty": "celestiais",
    "ancestries": [
      "celestiais"
    ]
  },
  {
    "identifier": "gigantes",
    "name": "Gigantes",
    "family": "Gigantes",
    "page": 20,
    "baseHP": 20,
    "movement": 9,
    "swimming": 3,
    "sizeCategories": [
      "huge"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "forca-colossal",
      "corpo-assustador"
    ],
    "difficulty": "gigantes",
    "ancestries": []
  },
  {
    "identifier": "humanos",
    "name": "Humanos — Comuns",
    "family": "Humanos",
    "page": 22,
    "baseHP": 10,
    "movement": 9,
    "swimming": 4.5,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "adaptacao",
      "aptidao-natural"
    ],
    "difficulty": "humanos",
    "ancestries": []
  },
  {
    "identifier": "humanos-humanozarroes",
    "name": "Humanos — Humanozarrões",
    "family": "Humanos",
    "page": 22,
    "baseHP": 10,
    "movement": 9,
    "swimming": 4.5,
    "sizeCategories": [
      "large"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "adaptacao",
      "colosso"
    ],
    "difficulty": "humanos",
    "ancestries": [
      "humanos"
    ]
  },
  {
    "identifier": "humanos-bracos-longos",
    "name": "Humanos — Braços Longos",
    "family": "Humanos",
    "page": 22,
    "baseHP": 10,
    "movement": 9,
    "swimming": 4.5,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "adaptacao",
      "bracos-especiais"
    ],
    "difficulty": "humanos",
    "ancestries": [
      "humanos"
    ]
  },
  {
    "identifier": "humanos-pernas-longas",
    "name": "Humanos — Pernas Longas",
    "family": "Humanos",
    "page": 23,
    "baseHP": 10,
    "movement": 12,
    "swimming": 4.5,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "adaptacao",
      "pernas-especiais"
    ],
    "difficulty": "humanos",
    "ancestries": [
      "humanos"
    ]
  },
  {
    "identifier": "humanos-kujas",
    "name": "Humanos — Kujas",
    "family": "Humanos",
    "page": 23,
    "baseHP": 10,
    "movement": 9,
    "swimming": 4.5,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "adaptacao",
      "cobra-companheira"
    ],
    "difficulty": "humanos",
    "ancestries": [
      "humanos"
    ]
  },
  {
    "identifier": "humanos-pescoco-de-cobra",
    "name": "Humanos — Pescoço de Cobra",
    "family": "Humanos",
    "page": 24,
    "baseHP": 10,
    "movement": 9,
    "swimming": 4.5,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "adaptacao",
      "pescoco-esticado"
    ],
    "difficulty": "humanos",
    "ancestries": [
      "humanos"
    ]
  },
  {
    "identifier": "humanos-tres-olhos",
    "name": "Humanos — Três Olhos",
    "family": "Humanos",
    "page": 24,
    "baseHP": 10,
    "movement": 9,
    "swimming": 4.5,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "adaptacao",
      "abrir-os-olhos"
    ],
    "difficulty": "humanos",
    "ancestries": [
      "humanos"
    ]
  },
  {
    "identifier": "lunarianos",
    "name": "Lunarianos",
    "family": "Lunarianos",
    "page": 25,
    "baseHP": 16,
    "movement": 9,
    "swimming": 3,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "heat",
      "manipulacao-do-fogo"
    ],
    "difficulty": "lunarianos",
    "ancestries": []
  },
  {
    "identifier": "minks",
    "name": "Minks",
    "family": "Minks",
    "page": 28,
    "baseHP": 12,
    "movement": 9,
    "swimming": 4.5,
    "sizeCategories": [
      "small",
      "medium",
      "large"
    ],
    "culture": "ancestry",
    "speciesBenefits": [
      "electro"
    ],
    "difficulty": "minks",
    "ancestries": []
  },
  {
    "identifier": "minks-ageis",
    "name": "Minks — Ágeis",
    "family": "Minks",
    "page": 28,
    "baseHP": 12,
    "movement": 12,
    "swimming": 4.5,
    "sizeCategories": [
      "small",
      "medium",
      "large"
    ],
    "culture": "ancestry",
    "speciesBenefits": [
      "electro",
      "corpo-leve"
    ],
    "difficulty": "minks",
    "ancestries": [
      "minks"
    ]
  },
  {
    "identifier": "minks-meaos",
    "name": "Minks — Meãos",
    "family": "Minks",
    "page": 28,
    "baseHP": 12,
    "movement": 18,
    "swimming": 4.5,
    "sizeCategories": [
      "small",
      "medium",
      "large"
    ],
    "culture": "ancestry",
    "speciesBenefits": [
      "electro",
      "estamina-animal"
    ],
    "difficulty": "minks",
    "ancestries": [
      "minks"
    ]
  },
  {
    "identifier": "minks-robustos",
    "name": "Minks — Robustos",
    "family": "Minks",
    "page": 28,
    "baseHP": 12,
    "movement": 12,
    "swimming": 4.5,
    "sizeCategories": [
      "small",
      "medium",
      "large"
    ],
    "culture": "ancestry",
    "speciesBenefits": [
      "electro",
      "pisada-firme"
    ],
    "difficulty": "minks",
    "ancestries": [
      "minks"
    ]
  },
  {
    "identifier": "povo-do-mar",
    "name": "Povo do Mar",
    "family": "Povo do Mar",
    "page": 30,
    "baseHP": 14,
    "movement": 9,
    "swimming": 15,
    "sizeCategories": [
      "medium",
      "large"
    ],
    "culture": "ancestry",
    "speciesBenefits": [
      "forca-superior"
    ],
    "difficulty": "povo-do-mar",
    "ancestries": []
  },
  {
    "identifier": "povo-do-mar-homem-peixe",
    "name": "Povo do Mar — Homem-Peixe",
    "family": "Povo do Mar",
    "page": 30,
    "baseHP": 14,
    "movement": 9,
    "swimming": 15,
    "sizeCategories": [
      "medium",
      "large"
    ],
    "culture": "ancestry",
    "speciesBenefits": [
      "forca-superior",
      "corpo-marinho"
    ],
    "difficulty": "povo-do-mar",
    "ancestries": [
      "povo-do-mar"
    ]
  },
  {
    "identifier": "povo-do-mar-sireno",
    "name": "Povo do Mar — Sireno",
    "family": "Povo do Mar",
    "page": 30,
    "baseHP": 14,
    "movement": 9,
    "swimming": 18,
    "sizeCategories": [
      "medium",
      "large"
    ],
    "culture": "ancestry",
    "speciesBenefits": [
      "forca-superior",
      "natacao-superior"
    ],
    "difficulty": "povo-do-mar",
    "ancestries": [
      "povo-do-mar"
    ]
  },
  {
    "identifier": "valar",
    "name": "Valar",
    "family": "Valar",
    "origin": "homebrew",
    "source": "Homebrew · Valar (Recomendada Nv 12+)",
    "tags": [
      "homebrew"
    ],
    "page": 0,
    "baseHP": 16,
    "movement": 12,
    "swimming": 6,
    "sizeCategories": [
      "medium"
    ],
    "culture": "cultural",
    "speciesBenefits": [
      "adaptabilidade-superior",
      "memoria-eidetica",
      "mente-brilhante",
      "afinidade-permanente"
    ],
    "difficulty": "valar",
    "ancestries": [],
    "attributeStep": {
      "id": "racial-attributes",
      "label": "Ajuste de atributo (+2/+2, +2/+1/+1 ou +1 em 4)",
      "kind": "attribute",
      "count": 4,
      "amount": 1,
      "cap": 20,
      "allowRepeat": true,
      "maxPerOption": 2,
      "options": [
        "strength",
        "dexterity",
        "constitution",
        "wisdom",
        "will",
        "presence"
      ]
    },
    "cultureText": "Escolha um número de Treinamentos Gerais igual a 1 + metade do modificador de Sabedoria (arredondado para baixo), até 7.000 XP cada, sem exigir tutor, dias ou ferramentas (ou escolha 1 único Treinamento com Arma qualquer). Recomenda-se para aventuras a partir do 12º nível."
  }
];
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const attributeStep={id:'racial-attributes',label:'Ajuste de atributo',kind:'attribute',count:2,amount:1,cap:20,allowRepeat:true,options:['strength','dexterity','constitution','wisdom','will','presence']};
export const SPECIES_CATALOG=PROFILES.map(profile=>{
 const {name,page,difficulty,origin:profileOrigin,source:profileSource,tags:profileTags,attributeStep:customAttrStep,cultureText:customCultureText,...data}=profile,features=data.speciesBenefits.map(key=>RACIAL_BENEFITS[key]),flaw=SPECIES_DIFFICULTIES[difficulty];
 const skillBonuses={};for(const entry of [...features,flaw])for(const [id,amount]of Object.entries(entry.skillBonuses??{}))skillBonuses[id]=(skillBonuses[id]??0)+amount;
 const origin=profileOrigin??'official';
 const source=profileSource??`OP RPG — Jogador 2.1, p.${page}`;
 const tags=profileTags??[];
 const ancestry='Até dois Traços Comuns e um Específico de Zoan, coerentes com o animal e aprovados pelo Narrador, ignorando os requisitos de forma. Um carnívoro caçador pode trocá-los por Predador. Corpo Marinho concede um Traço Comum adicional.';
 const culture=customCultureText??(data.culture==='cultural'?'PT iguais ao modificador positivo de Sabedoria; na criação devem virar treinamentos imediatamente, sem tutor ou tempo. Aumentos permanentes posteriores concedem a diferença positiva; reduções não removem treinamentos.':ancestry);
 const entries=[...features,flaw,{name:data.culture==='cultural'?'Traços culturais':'Ancestralidade',text:culture}];
 const fullDescriptionHTML=`<div class="op-rule-body">${entries.map(entry=>`<h3>${esc(entry.name)}</h3><p>${esc(entry.text)}</p>`).join('')}<p>Características condicionais, ordens da cobra e deslocamentos instantâneos exigem a situação descrita na fonte; sua presença nesta lista não aplica esses efeitos automaticamente.</p><p>${esc(source)}</p><details class="op-rule-full"><summary>Texto integral de referência da família</summary><div class="op-rule-body"><p>${esc(SPECIES_BOOK_TEXT[data.family]??'').replace(/\n\s*\n/g,'</p><p>').replace(/\n/g,' ')}</p></div></details></div>`;
 const facts=[['PV base',data.baseHP],['Caminhada',`${data.movement} m`],['Nado',`${data.swimming} m`],['Tamanho',data.sizeCategories.map(key=>SPECIES_SIZES[key]).join(' / ')]];
 const summaryHTML=`<section class="op-rule-summary"><dl class="op-rule-facts">${facts.map(([key,value])=>`<div><dt>${key}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><ul class="op-rule-highlights">${features.map(entry=>`<li>${esc(entry.name)}: ${esc(entry.text)}</li>`).join('')}</ul></section>`;
 return {id:`species-${data.identifier}`,name,type:'species',img:'icons/svg/mystery-man.svg',system:{...data,origin,contentVersion:'2.1',source,tags,traits:entries.map(entry=>`${entry.name}: ${entry.text}`).join('\n\n'),skillBonuses,rules:data.speciesBenefits.flatMap(key=>(RACIAL_BENEFITS[key].rules??[]).map(rule=>({...rule,id:`racial:${key}:${rule.id}`}))),advancements:[structuredClone(customAttrStep??attributeStep),...benefitSteps(data.speciesBenefits,{flaws:difficulty==='humanos'?(data.identifier==='humanos-kujas'?2:1):0})],summaryHTML,fullDescriptionHTML,description:`${summaryHTML}<details class="op-rule-full"><summary>Regras da espécie</summary>${fullDescriptionHTML}</details>`}};
});
export function speciesDescription(item){const data=SPECIES_CATALOG.find(entry=>entry.system.identifier===item.system?.identifier)?.system;return data?{description:data.description,summaryHTML:data.summaryHTML,fullDescriptionHTML:data.fullDescriptionHTML}:undefined;}
