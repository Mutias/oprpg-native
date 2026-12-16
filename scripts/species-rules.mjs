import {SKILLS} from './engine.mjs';
import {ZOAN_TRAITS} from './zoan-traits.mjs';

export const SPECIES_SIZES=Object.freeze({tiny:'Miúdo',small:'Pequeno',medium:'Médio',large:'Grande',huge:'Enorme'});
export const racialRule=(kind,key,amount)=>({id:`${kind}-${key}`,kind,key,amount,scale:'fixed',condition:{minimumLevel:1,context:'',training:'',aboveHalfHP:false,equipped:false}});
const strengthRules=factor=>['attribute','save'].flatMap(kind=>[racialRule(`${kind}Proficiency`,'strength',1),racialRule(`${kind}Multiplier`,'strength',factor)]);
export const RACIAL_BENEFITS={
 'corpo-pequeno':{name:'Corpo Pequeno',text:'Enquanto Miúdo: consumíveis/alimentos de tamanho Médio ou maior rendem o dobro; Piscar permite mover até 9 m para um espaço visível e desocupado, sem ação, 3 usos por descanso longo, salvo Impedido. Andar das Fadas concede vantagem em Furtividade fora de combate e permite tentar se esconder como ação bônus em combate se houver cobertura total visível onde caiba.'},
 'hospede-feerico':{name:'Hóspede Feérico',text:'Enquanto Miúdo, compartilha o espaço de uma criatura voluntária Média ou maior e se move com ela. Não pode usar ações poderosas, ser alvo de ataques nem sofrer efeitos de salvaguardas; recebe metade do dano dirigido ao hospedeiro, antes das alterações deste.'},
 'heranca-cultural':{name:'Herança Cultural',text:'Proficiência em todos os dials. Escolha três dials cotidianos diferentes e um bélico. Escolha duas perícias, exceto Sobrenatural e Sorte; uma pode ser substituída por Haki da Observação Inato e 15 PA exclusivos de Observação após o despertar.'},
 'sacerdote-celestial':{name:'Sacerdote Celestial',text:'+5 em Atuação.',skillBonuses:{performance:5}},
 'guerreiro-celestial':{name:'Guerreiro Celestial',text:'+5 em Atletismo.',skillBonuses:{athletics:5}},
 'diplomata-celestial':{name:'Diplomata Celestial',text:'+5 em Persuasão.',skillBonuses:{persuasion:5}},
 'forca-colossal':{name:'Força Colossal',text:'Proficiência dobrada em testes e salvaguardas de Força. Características e técnicas limitadas a alvos Grandes ou menores também podem afetar alvos Enormes.',rules:strengthRules(2)},
 'corpo-assustador':{name:'Corpo Assustador',text:'+2 em Intimidação.',skillBonuses:{intimidation:2}},
 'adaptacao':{name:'Adaptação',text:'Escolha três perícias, exceto Haki, Sobrenatural e Sorte. A regra opcional troca isso por uma perícia sem Aspectos Humanos; Kujas não podem escolher essa alternativa.'},
 'aptidao-natural':{name:'Aptidão Natural',text:'Dobre a proficiência de uma perícia em que já possa usar seu Bônus de Proficiência.'},
 'colosso':{name:'Colosso',text:'Tamanho Grande e +2 em salvaguardas de Força.',rules:[racialRule('saveBonus','strength',2)]},
 'bracos-especiais':{name:'Braços Especiais',text:'Alcance de 3 m em ataques comuns corpo a corpo feitos com os braços e +2 em Prestidigitação.',skillBonuses:{sleightOfHand:2}},
 'pernas-especiais':{name:'Pernas Especiais',text:'Alcance de 3 m em ataques comuns corpo a corpo feitos com as pernas. Deslocamento normal de 12 m.',rules:[racialRule('movement','distance',12)]},
 'cobra-companheira':{name:'Cobra Companheira',text:'Recebe uma Cobra Bélica. Consulte a ficha e as ordens Arco de Cobra e Restringir na p.23. Kuja não mestiça escolhe duas falhas humanas. Para mestiços, aplica-se apenas a dificuldade escolhida, conforme decisão da mesa.'},
 'pescoco-esticado':{name:'Pescoço Esticado',text:'Alcance de 3 m em ataques comuns corpo a corpo feitos com a cabeça e +2 em Percepção que dependa da visão. O bônus de visão é situacional.'},
 'abrir-os-olhos':{name:'Abrir os Olhos',text:'Proficiência em uma entre Haki, Sobrenatural e Sorte.'},
 'heat':{name:'Heat',text:'Adiciona 1d10 de Fogo a um ataque, uma vez por rodada, usando ação bônus. Usos iguais ao nível por descanso longo; até cinco desses usos dispensam a ação bônus. Compartilha o limite por rodada com Electro e Potencializador Ofensivo.'},
 'manipulacao-do-fogo':{name:'Manipulação do Fogo',text:'Enquanto a chama das costas se mantém: resistência a Fogo, luz plena de 6 m e penumbra por mais 3 m. Uma ação manipula uma esfera por até 1 minuto e a até 6 m; ataque à distância causa 1d4 de Fogo e extingue a esfera.'},
 'electro':{name:'Electro',text:'Adiciona 1d10 Elétrico a um ataque, uma vez por rodada, usando ação bônus. Usos iguais ao nível por descanso longo; até cinco desses usos dispensam a ação bônus. Compartilha o limite por rodada com Heat e Potencializador Ofensivo.'},
 'corpo-leve':{name:'Corpo Leve',text:'Caminhada de 12 m e escalada de 9 m; prevalece um deslocamento maior.',rules:[racialRule('movement','distance',12),racialRule('movement','climbing',9)]},
 'estamina-animal':{name:'Estamina Animal',text:'Deslocamento normal de 18 m; prevalece um deslocamento maior.',rules:[racialRule('movement','distance',18)]},
 'pisada-firme':{name:'Pisada Firme',text:'Deslocamento normal de 12 m e terreno difícil não o reduz; prevalece um deslocamento maior.',rules:[racialRule('movement','distance',12),racialRule('ignoreDifficultTerrain','',1)]},
 'forca-superior':{name:'Força Superior',text:'Proficiência mais metade da proficiência, arredondada para baixo, em testes e salvaguardas de Força.',rules:strengthRules(1.5)},
 'corpo-marinho':{name:'Corpo Marinho',text:'Escolha um Traço Comum de Zoan adicional, coerente com o ancestral marinho e aprovado pelo Narrador, ignorando o requisito de forma.'},
 'natacao-superior':{name:'Natação Superior',text:'Nado de 18 m e Disparada como ação bônus enquanto nadando.',rules:[racialRule('movement','swimming',18)]},
 'adaptabilidade-superior':{name:'Adaptabilidade Superior',text:'Após permanecer mais de 1 hora em um determinado ambiente, recebe imunidade a efeitos causados pelo ambiente e resistência a dano do elemento vinculado a ele (Fogo, Frio, Veneno, etc.), limitado a um ambiente/dano por vez, durando 1 mês ou até exposição a outro ambiente.'},
 'memoria-eidetica':{name:'Memória Eidética',text:'Processa informações rapidamente e retém qualquer informação, imagem ou som ouvido indefinidamente; seu valor máximo de Sabedoria passa a ser 22.'},
 'mente-brilhante':{name:'Mente Brilhante',text:'Sua profissão sempre estará 2 subdivisões acima da sua. Além disso, pode escolher uma segunda profissão principal (recebendo características, perícias e até graduação Grão-Mestre caso ainda não possua uma segunda) entre Arqueólogo, Cientista, Médico e Navegador.'},
 'afinidade-permanente':{name:'Afinidade Permanente',text:'Após exposição prolongada aprovada pelo Mestre a um elemento (exceto Fogo), torna-se imune a ele permanentemente (escolha única e irreversível) e pode manipulá-lo parcialmente com as mãos nuas caso possua meio de produzi-lo.'}
};
export const HUMAN_FLAWS={
 'Ganância':'−2 em testes e salvaguardas diante de tesouro ou relacionados a ele.',
 'Gula':'Dobro da comida e da água necessárias.',
 'Inveja':'Se alguém tiver sucesso na mesma rodada em um teste ou salvaguarda em que você falhou, −2 no seu próximo teste de atributo. Não acumula e termina ao aplicar ou ao final do dia.',
 'Ira':'Falha automática em testes de atributo contra Provocação, ignorando sucessos automáticos.',
 'Luxúria':'Criaturas pelas quais sente atração recebem +2 em testes resistidos contra você.',
 'Preguiça':'Dobro do tempo de descanso curto e um nível adicional de exaustão por deixar de realizar descanso longo.',
 'Orgulho':'−1 em testes de atributo de Presença.'
};
export const SPECIES_RARES={
 'bucaneiro':{name:'Bucaneiro · Mente Solar',text:'Sucesso automático contra qualquer teste ou efeito que tente controlar ou manipular sua mente. A classificação do efeito como controle mental depende da fonte.'},
 'experimento-cientifico':{name:'Experimento Científico · Corpo Engenhado',text:'Melhoria Genética permanente, escolhendo a opção principal ou alternativa da profissão Cientista. Atuação, Intuição e Persuasão sempre têm desvantagem, independentemente de outras características ou bônus. Registre a opção genética aprovada pelo Narrador.'},
 'filho-da-noite':{name:'Filho da Noite · Corpo Estranho',text:'Permite consumir múltiplas Akuma no Mi, compartilhando os espaços de poderes da p.32 e registrando a origem de cada elemento. Não dorme nem realiza ou recebe benefícios de descanso longo. Pode meditar por 6 horas para escolher apenas um: metade dos PV e DV máximos (para baixo); metade dos PP máximos; ou reduzir uma exaustão e renovar usos de descanso longo.'},
 'sangue-ancestral':{name:'Sangue Ancestral · Poder Maligno',text:'Um dado de dano adicional à escolha em um ataque comum ou técnica; usos iguais ao nível por descanso longo, no máximo uma vez por rodada. Antes do nível 12, sofre o mesmo dano adicional causado, sem redução ou prevenção.'},
 'clone':{name:'Clone · Habilidade Herdada',text:'Três espaços adicionais de Singularidade e dispensa de um Defeito Médio ou de até três Defeitos Suaves, à escolha.'}
};
export function selectedSpeciesBenefits(item,{rareVariation='',replacedBenefit=''}={}){
 const benefits=item.system.speciesBenefits??[];
 if(!rareVariation){if(replacedBenefit)throw new Error('Escolha a variação rara antes do benefício substituído.');return benefits;}
 if(!Object.hasOwn(SPECIES_RARES,rareVariation)||item.system.identifier.startsWith('mestico-')||!benefits.includes(replacedBenefit))throw new Error('Variação rara exige personagem não mestiço e substituição de um benefício disponível.');
 return benefits.filter(key=>key!==replacedBenefit);
}
export function speciesBaseStats(item,options={}){
 selectedSpeciesBenefits(item,options);
 const removed=options.replacedBenefit;
 return {sizeCategories:removed==='colosso'?['medium']:item.system.sizeCategories??['medium'],movement:['corpo-leve','estamina-animal','pisada-firme','pernas-especiais'].includes(removed)?9:item.system.movement,swimming:removed==='natacao-superior'?15:item.system.swimming};
}
export const SPECIES_DIFFICULTIES={
 anoes:{name:'Ingenuidade Anormal',text:'−10 em Intuição.',skillBonuses:{insight:-10}},
 celestiais:{name:'Anjos Caídos',text:'−2 em Acrobacia quando não estiver a mais de 5.000 m acima do nível do mar. A altitude depende da situação informada pelo Narrador.'},
 gigantes:{name:'Necessidades Gigantescas',text:'Cinco vezes a alimentação e água de um humano; ocupa o espaço de vinte tripulantes.'},
 humanos:{name:'Aspectos Humanos',text:'Escolha uma falha humana; Kujas não mestiças escolhem duas.'},
 lunarianos:{name:'Cabeça a Prêmio',text:'Ao expor a aparência em público, o Narrador joga 1d12; com 6 ou menos, haverá perseguidores no dia seguinte.'},
 minks:{name:'Instintos Animalescos',text:'Diante do estímulo ligado ao animal: salvaguarda de Vontade CD 15 ou Atordoado por 1d4 turnos, terminando ao receber dano.'},
 'povo-do-mar':{name:'Criatura do Mar',text:'Respira no ar e na água; brânquias bloqueadas ou ressecadas podem causar asfixia submersa. Precisa de duas vezes a água normal, ou quatro vezes em dia quente, para evitar exaustão diária.'},
 valar:{name:'Preconceito (Severo), Caça às Bruxas e Curiosidade Extrema',text:'Preconceito (Severo): tratado com Preconceito Severo ao interagir com qualquer humano (Cap. 5). Caça às Bruxas: ao aparecer em público pela primeira vez em uma região, cidade ou vila, o mestre rola 1d12; em 1, pode ser perseguido por alguma organização. Curiosidade Extrema: sempre que ignorar uma nova descoberta ou algo diferente sobre qualquer uma de suas profissões (principais ou auxiliares), recebe −2 em todas as jogadas no d20 mesmo com vantagem (exceto testes relacionados às suas profissões).'}
};
const ALL=Object.keys(SKILLS);
export function speciesSteps(item,options={}){
 const {alternativeHuman=false,celestialObservation=false}=options;
 const benefits=selectedSpeciesBenefits(item,options),original=item.system.advancements??[];
 const dynamic=['racial-skills','human-flaw','aptidao-natural','third-eye'];
 const steps=[...structuredClone(original.filter(step=>!dynamic.includes(step.id))),...benefitSteps(benefits,{flaws:original.find(step=>step.id==='human-flaw')?.count??0})];
 if(alternativeHuman){if(!benefits.includes('adaptacao')||item.system.identifier==='humanos-kujas')throw new Error('A alternativa humana não está disponível para esta origem.');steps.find(s=>s.id==='racial-skills').count=1;}
 if(celestialObservation){if(!benefits.includes('heranca-cultural'))throw new Error('A origem não possui Herança Cultural.');steps.find(s=>s.id==='racial-skills').count=1;}
 if(alternativeHuman)return steps.filter(step=>step.id!=='human-flaw');
 return steps;
}
export function benefitSteps(benefits,{flaws=0}={}){
 const steps=[];
 if(benefits.includes('adaptacao'))steps.push({id:'racial-skills',label:'Adaptação',kind:'skill',count:3,options:ALL.filter(id=>!['haki','supernatural','luck'].includes(id)),allowRepeat:false,amount:1});
 if(benefits.includes('heranca-cultural'))steps.push({id:'racial-skills',label:'Herança Cultural',kind:'skill',count:2,options:ALL.filter(id=>!['supernatural','luck'].includes(id)),allowRepeat:false,amount:1});
 if(flaws)steps.push({id:'human-flaw',label:'Aspectos Humanos',kind:'trait',count:flaws,options:Object.keys(HUMAN_FLAWS),allowRepeat:false,amount:1});
 if(benefits.includes('aptidao-natural'))steps.push({id:'aptidao-natural',label:'Aptidão Natural',kind:'skillMultiplier',count:1,amount:2,options:ALL,allowRepeat:false});
 if(benefits.includes('abrir-os-olhos'))steps.push({id:'third-eye',label:'Abrir os Olhos',kind:'skill',count:1,amount:1,options:['haki','supernatural','luck'],allowRepeat:false});
 return steps;
}
export function speciesSelection(item,{size='',common=[],specific=[],predator=false,ancestryApproved=false,celestialObservation=false,alternativeHuman=false,rareVariation='',replacedBenefit=''}={},isGM=false){
 const data=item.system,allowed=speciesBaseStats(item,{rareVariation,replacedBenefit}).sizeCategories;
 if(['celestiais','minks','povo-do-mar'].includes(data.identifier))throw new Error('Escolha uma variante desta espécie antes de aplicar a origem.');
 if(!allowed.includes(size))throw new Error('Escolha uma categoria de tamanho disponível para esta origem.');
 const options={celestialObservation,alternativeHuman,rareVariation,replacedBenefit};
 const selected=selectedSpeciesBenefits(item,options);speciesSteps(item,options);
 if(rareVariation&&!isGM)throw new Error('O Narrador aprova a variação rara e o benefício substituído.');
 if(alternativeHuman&&!isGM)throw new Error('O Narrador autoriza a alternativa de Adaptação.');
 const ancestry=data.culture==='ancestry',extra=selected.includes('corpo-marinho')?1:0;
 if(!Array.isArray(common)||!Array.isArray(specific)||common.length>(ancestry&&!predator?2:0)+extra||specific.length>(ancestry&&!predator?1:0))throw new Error('Confira a quantidade e a repetição dos traços ancestrais.');
 const counts=new Map();for(const id of [...common,...specific]){const count=(counts.get(id)??0)+1;counts.set(id,count);if(count>(['especialidade-animal','corpo-resistente'].includes(id)?2:1))throw new Error('Traço ancestral repetido além do permitido.');}
 for(const [ids,category] of [[common,'common'],[specific,'specific']])for(const id of ids)if(!ZOAN_TRAITS.some(trait=>trait.id===id&&trait.category===category))throw new Error('Traço ancestral inválido.');
 if(predator&&!ancestry)throw new Error('Esta origem não permite substituir a ancestralidade por Predador.');
 if((common.length||specific.length||predator)&&(!isGM||!ancestryApproved))throw new Error('O Narrador precisa aprovar a coerência dos traços e do animal caçador.');
 return {size,culture:data.culture||'cultural',ancestralTraits:[...common,...specific,...(predator?['predador']:[])],celestialObservation,alternativeHuman,rareVariation,replacedBenefit,benefits:selected};
}
export function hasCulturalTraining(species){
 if(species.culture)return species.culture==='cultural';
 return Boolean(species.name)&&!['minks','povo-do-mar'].some(family=>species.identifier?.startsWith(family));
}
export function carryingLimits(strength,size='medium'){
 const factor={tiny:.5,small:1,medium:1,large:2,huge:4,immense:8}[size];
 if(!Number.isFinite(strength)||strength<1||factor===undefined)throw new Error('Força ou tamanho inválido para carga.');
 return {carrying:10*strength*factor,pushDragLift:20*strength*factor};
}
export function speciesFamily(data){return Object.keys(SPECIES_DIFFICULTIES).find(key=>data.identifier===key||data.identifier.startsWith(key+'-'));}
export function mixedBenefitOptions(first,second){
 const same=speciesFamily(first.system)===speciesFamily(second.system);
 const general=new Set(['adaptacao','heranca-cultural','electro','forca-superior']);
 return [first,second].map(item=>(item.system.speciesBenefits??[]).filter(key=>!same||!general.has(key)));
}
export function mixedSpeciesData({first,second,firstBenefit,secondBenefit,difficulty,extraDifficulty='',culture,size}){
 if(!first||!second||first.type!=='species'||second.type!=='species'||first.system.identifier===second.system.identifier||first.system.origin!=='official'||second.system.origin!=='official')throw new Error('Escolha duas origens oficiais diferentes.');
 const options=mixedBenefitOptions(first,second);
 if(!options[0].includes(firstBenefit)||!options[1].includes(secondBenefit))throw new Error('Escolha um benefício de cada origem; entre variantes da mesma espécie, apenas benefícios das variantes.');
 const restricted=['corpo-pequeno','hospede-feerico','forca-colossal','heat','electro','corpo-marinho'];
 const selected=[firstBenefit,secondBenefit],special=selected.filter(key=>restricted.includes(key));
 if(special.length>1)throw new Error('A miscigenação permite apenas um benefício da lista restrita.');
 const families=[...new Set([speciesFamily(first.system),speciesFamily(second.system)])];
 if(!families.includes(difficulty)||special.length&&!families.includes(extraDifficulty)||!special.length&&extraDifficulty)throw new Error('Confira a dificuldade e a dificuldade adicional obrigatória da miscigenação.');
 if(extraDifficulty===difficulty)throw new Error('A dificuldade adicional precisa de resolução do Narrador; não duplique um efeito automaticamente.');
 const cultures=[...new Set([first.system.culture,second.system.culture])];
 if(!cultures.includes(culture)||!Object.hasOwn(SPECIES_SIZES,size))throw new Error('Confirme Dois Mundos e o tamanho do mestiço conforme p.27.');
 const difficulties=[difficulty,...(extraDifficulty?[extraDifficulty]:[])],entries=selected.map(key=>RACIAL_BENEFITS[key]);
 const skillBonuses={};for(const entry of [...entries,...difficulties.map(key=>SPECIES_DIFFICULTIES[key])])for(const [key,amount]of Object.entries(entry.skillBonuses??{}))skillBonuses[key]=(skillBonuses[key]??0)+amount;
 const ancestries=[...new Set([first.system.identifier,second.system.identifier,...families])];
 const description=entries.map(entry=>`${entry.name}: ${entry.text}`).concat(difficulties.map(key=>`${SPECIES_DIFFICULTIES[key].name}: ${SPECIES_DIFFICULTIES[key].text}`)).join('\n\n');
 return {name:`Mestiço · ${first.name} / ${second.name}`,type:'species',system:{identifier:`mestico-${first.system.identifier}-${second.system.identifier}`,origin:'homebrew',contentVersion:'2.1',family:'Mestiços',source:'Jogador 2.1 p.27 · escolhas aprovadas pelo Narrador',baseHP:Math.floor((first.system.baseHP+second.system.baseHP)/2),movement:Math.max(first.system.movement,second.system.movement),swimming:Math.max(first.system.swimming,second.system.swimming),sizeCategories:[size],culture,speciesBenefits:selected,ancestries,skillBonuses,rules:selected.flatMap(key=>(RACIAL_BENEFITS[key].rules??[]).map(rule=>({...rule,id:`racial:${key}:${rule.id}`}))),traits:description,description,advancements:[{id:'racial-attributes',label:'Ajuste de atributo',kind:'attribute',count:2,amount:1,cap:20,allowRepeat:true,options:['strength','dexterity','constitution','wisdom','will','presence']},...benefitSteps(selected,{flaws:difficulties.filter(key=>key==='humanos').length})]},flags:{'oprpg-native':{tableApproved:true,mixedSpecies:{parents:[first.system.identifier,second.system.identifier],benefits:selected,difficulties,culture,size}}}};
}
