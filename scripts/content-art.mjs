// Local artwork registry. Never replace a custom portrait with a catalog default.
import {SUPPLIED_ICONS} from './supplied-icons.mjs';
const ROOT='systems/oprpg-native/';
export const CLASS_BANNERS=Object.freeze({
  atirador:'/systems/oprpg-native/ui/class-banners/Atirador.webp',
  aventureiro:'/systems/oprpg-native/ui/class-banners/Aventureiro.webp',
  'black-leg':'/systems/oprpg-native/ui/class-banners/black-leg.webp',
  brutamontes:'/systems/oprpg-native/ui/class-banners/brutamontes.webp',
  'carateca-homem-peixe':'/systems/oprpg-native/ui/class-banners/carateca-homem-peixe.webp',
  ciborgue:'/systems/oprpg-native/ui/class-banners/ciborgue.webp',
  espadachim:'/systems/oprpg-native/ui/class-banners/espadachim-careca.webp',
  'espadachim-careca':'/systems/oprpg-native/ui/class-banners/espadachim-careca.webp',
  guerrilheiro:'/systems/oprpg-native/ui/class-banners/guerrilheiro.webp',
  lutador:'/systems/oprpg-native/ui/class-banners/Lutador.webp',
  ninja:'/systems/oprpg-native/ui/class-banners/Ninja.webp',
  'okama-kenpo':'/systems/oprpg-native/ui/class-banners/Okama.webp',
  rokushiki:'/systems/oprpg-native/ui/class-banners/rokushiki.webp',
  samurai:'/systems/oprpg-native/ui/class-banners/samurai.webp'
});
export function classBannerArt(key){return CLASS_BANNERS[key]??null;}
const ART={
  'black-leg':'ui/official/classes/black-leg.webp',
  "peso-do-mundo-capitao": "ui/naval/peso-do-mundo.webp",
  "peso-do-mundo-imediato": "ui/naval/peso-do-mundo.webp",
  "ordem-do-capitao": "ui/naval/ordem-do-capitao.webp",
  "aprimoramento-de-atributo": "ui/native-art/aprimoramento-de-atributo.webp",
  "concentracao-inabalavel": "ui/native-art/concentracao-inabalavel.webp",
  "corpo-de-guerreiro": "ui/native-art/corpo-de-guerreiro.webp",
  "defesa-ofensiva": "ui/native-art/defesa-ofensiva.webp",
  "dificuldade-inefavel": "ui/native-art/dificuldade-inefavel.webp",
  "gerenciamento-de-energia": "ui/native-art/gerenciamento-de-energia.webp",
  "mente-e-corpo": "ui/native-art/mente-e-corpo.webp",
  "mira-treinada": "ui/native-art/mira-treinada.webp",
  "perito-em-tecnicas": "ui/native-art/perito-em-tecnicas.webp",
  "preparacao-para-a-batalha": "ui/native-art/preparacao-para-a-batalha.webp",
  "primeiros-socorros": "ui/native-art/primeiros-socorros.webp",
  "prodigio-do-combate": "ui/native-art/prodigio-do-combate.webp",
  "quebrador-de-regras": "ui/native-art/quebrador-de-regras.webp",
  "recuo-estrategico": "ui/native-art/recuo-estrategico.webp",
  "reflexo-afiado": "ui/native-art/reflexo-afiado.webp",
  "retomar-o-folego": "ui/native-art/retomar-o-folego.webp",
  "robusto": "ui/native-art/robusto.webp",
  "sortudo": "ui/native-art/sortudo.webp",
  "superando-limites": "ui/native-art/superando-limites.webp",
  "superioridade-absoluta": "ui/native-art/superioridade-absoluta.webp",
  "humanos": "ui/native-art/humanos.webp",
  "povo-do-mar-homem-peixe": "ui/native-art/povo-do-mar-homem-peixe.webp",
  "anoes": "ui/native-art/anoes.webp",
  "gigantes": "ui/native-art/gigantes.webp",
  "lunarianos": "ui/native-art/lunarianos.webp",
  "minks": "ui/native-art/minks.webp",
  "povo-do-mar": "ui/native-art/povo-do-mar.webp",
  "aventureiro": "ui/native-art/aventureiro.webp",
  "celestiais": "ui/book/celestiais.webp",
  "atirador": "ui/official/classes/atirador.webp",
  "brutamontes": "ui/official/classes/brutamontes.webp",
  "carateca-homem-peixe": "ui/official/classes/carateca.webp",
  "ciborgue": "ui/official/classes/ciborgue.webp",
  "espadachim": "ui/official/classes/espadachim.webp",
  "espadachim-careca": "ui/class-banners/espadachim-careca-retrato.webp",
  "guerrilheiro": "ui/official/classes/guerrilheiro.webp",
  "lutador": "ui/official/classes/lutador.webp",
  "ninja": "ui/official/classes/ninja.webp",
  "okama-kenpo": "ui/official/classes/okama.webp",
  "rokushiki": "ui/official/classes/rokushiki.webp",
  "samurai": "ui/official/classes/samurai.webp",
  "adestrador": "ui/professions/adestrador.webp",
  "arqueologo": "ui/professions/arqueologo.webp",
  "botanico": "ui/professions/botanico.webp",
  "cacador-de-recompensas": "ui/professions/cacador-de-recompensas.webp",
  "carpinteiro": "ui/professions/carpinteiro.webp",
  "cientista": "ui/professions/cientista.webp",
  "cozinheiro": "ui/professions/cozinheiro.webp",
  "engenheiro": "ui/professions/engenheiro.webp",
  "espiao": "ui/professions/espiao.webp",
  "ferreiro": "ui/professions/ferreiro.webp",
  "jornalista": "ui/professions/jornalista.webp",
  "medico": "ui/professions/medico.webp",
  "musico": "ui/professions/musico.webp",
  "navegador": "ui/professions/navegador.webp",
  "psiquiatra": "ui/professions/psiquiatra.webp",
  "sem-profissao": "ui/professions/sem-profissao.webp",
  "timoneiro": "ui/professions/timoneiro.webp",
  "profession-adestrador-vinculo-animal": "ui/professions/adestrador-vinculo-animal.webp",
  "profession-adestrador-treinamento-animal": "ui/professions/adestrador-treinamento-animal.webp",
  "profession-adestrador-adestrar-animais": "ui/professions/adestrador-adestrar-animais.webp",
  "profession-arqueologo-encontrar-tesouro": "ui/professions/arqueologo-encontrar-tesouro.webp",
  "profession-arqueologo-explorador-atento": "ui/professions/arqueologo-explorador-atento.webp",
  "profession-arqueologo-poneglyphs": "ui/professions/arqueologo-poneglyphs.webp",
  "profession-botanico-herbalismo": "ui/professions/botanico-herbalismo.webp",
  "profession-botanico-cultivar-pop-green": "ui/professions/botanico-cultivar-pop-green.webp",
  "profession-botanico-revestir-com-resina": "ui/professions/botanico-revestir-com-resina.webp",
  "profession-cacador-de-recompensas-encontrar-um-alvo": "ui/professions/cacador-de-recompensas-encontrar-um-alvo.webp",
  "profession-cacador-de-recompensas-alvo-marcado": "ui/professions/cacador-de-recompensas-alvo-marcado.webp",
  "profession-cacador-de-recompensas-contratos-clandestinos": "ui/professions/cacador-de-recompensas-contratos-clandestinos.webp",
  "profession-carpinteiro-trabalho-em-madeira": "ui/professions/carpinteiro-trabalho-em-madeira.webp",
  "profession-carpinteiro-conserto-em-madeira": "ui/professions/carpinteiro-conserto-em-madeira.webp",
  "profession-carpinteiro-confeccao-rapida": "ui/professions/carpinteiro-confeccao-rapida.webp",
  "profession-carpinteiro-reparo-emergencial-reforcar-estruturas": "ui/professions/carpinteiro-reparo-emergencial-reforcar-estruturas.webp",
  "profession-cientista-melhoria-genetica": "ui/professions/cientista-melhoria-genetica.webp",
  "profession-cientista-criar-raid-suit": "ui/professions/cientista-criar-raid-suit.webp",
  "profession-cientista-capacidade-genial-regra-opcional": "ui/professions/cientista-capacidade-genial-regra-opcional.webp",
  "profession-cozinheiro-alimento-energetico": "ui/professions/cozinheiro-alimento-energetico.webp",
  "profession-cozinheiro-preparo-perfeito": "ui/professions/cozinheiro-preparo-perfeito.webp",
  "profession-cozinheiro-refeicao-do-chef": "ui/professions/cozinheiro-refeicao-do-chef.webp",
  "profession-engenheiro-conserto-avancado": "ui/professions/engenheiro-conserto-avancado.webp",
  "profession-engenheiro-construir-robo": "ui/professions/engenheiro-construir-robo.webp",
  "profession-engenheiro-criar-submarino": "ui/professions/engenheiro-criar-submarino.webp",
  "profession-espiao-dispositivo-de-espiao": "ui/professions/espiao-dispositivo-de-espiao.webp",
  "profession-espiao-infiltrador": "ui/professions/espiao-infiltrador.webp",
  "profession-ferreiro-forjar-equipamentos": "ui/professions/ferreiro-forjar-equipamentos.webp",
  "profession-ferreiro-laminas": "ui/professions/ferreiro-laminas.webp",
  "profession-ferreiro-aprimorar-consertar-equipamento": "ui/professions/ferreiro-aprimorar-consertar-equipamento.webp",
  "profession-jornalista-coletor-de-provas": "ui/professions/jornalista-coletor-de-provas.webp",
  "profession-jornalista-manipular-narrativas": "ui/professions/jornalista-manipular-narrativas.webp",
  "profession-medico-especialista-em-cura": "ui/professions/medico-especialista-em-cura.webp",
  "profession-medico-paramedicina": "ui/professions/medico-paramedicina.webp",
  "profession-medico-tratar-doencas": "ui/professions/medico-tratar-doencas.webp",
  "profession-medico-tratar-ferimentos": "ui/professions/medico-tratar-ferimentos.webp",
  "profession-musico-alma-de-artista": "ui/professions/musico-alma-de-artista.webp",
  "profession-musico-repertorio-encantador": "ui/professions/musico-repertorio-encantador.webp",
  "profession-navegador-criar-mapa": "ui/professions/navegador-criar-mapa.webp",
  "profession-navegador-mente-afiada": "ui/professions/navegador-mente-afiada.webp",
  "profession-navegador-navegacao": "ui/professions/navegador-navegacao.webp",
  "profession-navegador-previsao-maritima": "ui/professions/navegador-previsao-maritima.webp",
  "profession-psiquiatra-perspicacia-psicologica": "ui/professions/psiquiatra-perspicacia-psicologica.webp",
  "profession-psiquiatra-analise-comportamental": "ui/professions/psiquiatra-analise-comportamental.webp",
  "profession-psiquiatra-diagnosticando": "ui/professions/psiquiatra-diagnosticando.webp",
  "profession-psiquiatra-terapia-de-crise": "ui/professions/psiquiatra-terapia-de-crise.webp",
  "profession-psiquiatra-aprimorar-personalidade": "ui/professions/psiquiatra-aprimorar-personalidade.webp",
  "profession-sem-profissao-ajudante-perfeito": "ui/professions/sem-profissao-ajudante-perfeito.webp",
  "profession-sem-profissao-foco": "ui/professions/sem-profissao-foco.webp",
  "profession-sem-profissao-parceiro-de-treino": "ui/professions/sem-profissao-parceiro-de-treino.webp",
  "profession-sem-profissao-tempo-livre": "ui/professions/sem-profissao-tempo-livre.webp",
  "profession-timoneiro-combate": "ui/professions/timoneiro-combate.webp",
  "profession-timoneiro-conducao": "ui/professions/timoneiro-conducao.webp",
  "amnesia": "ui/backgrounds/amnesia.webp",
  "artista": "ui/backgrounds/artista.webp",
  "criminoso": "ui/backgrounds/criminoso.webp",
  "derrotado": "ui/backgrounds/derrotado.webp",
  "erudito": "ui/backgrounds/erudito.webp",
  "escravo": "ui/backgrounds/escravo.webp",
  "exilado": "ui/backgrounds/exilado.webp",
  "familia-d": "ui/backgrounds/familia-d.webp",
  "marinheiro": "ui/backgrounds/marinheiro.webp",
  "mercador": "ui/backgrounds/mercador.webp",
  "mercenario": "ui/backgrounds/mercenario.webp",
  "nobre": "ui/backgrounds/nobre.webp",
  "orfao": "ui/backgrounds/orfao.webp",
  "pescador": "ui/backgrounds/pescador.webp",
  "politico": "ui/backgrounds/politico.webp",
  "predestinado": "ui/backgrounds/predestinado.webp",
  "revolucionario": "ui/backgrounds/revolucionario.webp",
  "sacerdote": "ui/backgrounds/sacerdote.webp",
  "sobrevivente": "ui/backgrounds/sobrevivente.webp",
  "tenryuubito": "ui/backgrounds/tenryuubito.webp",
  "corredor": "ui/trainings/corredor.webp",
  "apostador": "ui/trainings/apostador.webp",
  "combatente-montado": "ui/trainings/combatente-montado.webp",
  "copiador": "ui/trainings/copiador.webp",
  "tecnica-as": "ui/trainings/tecnica-as.webp",
  "algoz-de-usuarios-de-akuma-no-mi": "ui/trainings/algoz-de-usuarios-de-akuma-no-mi.webp",
  "bombardeador": "ui/trainings/bombardeador.webp",
  "combatente-exotico": "ui/trainings/combatente-exotico.webp",
  "lutar-com-machado": "ui/trainings/lutar-com-machado.webp",
  "lanceiro-treinado": "ui/trainings/lanceiro-treinado.webp",
  "expertise-cultural": "ui/trainings/expertise-cultural.webp",
  "bom-nadador": "ui/trainings/bom-nadador.webp",
  "desarmador": "ui/trainings/desarmador.webp",
  "improvisador": "ui/trainings/improvisador.webp",
  "jogador-experiente": "ui/trainings/jogador-experiente.webp",
  "ladrao": "ui/trainings/ladrao.webp",
  "genialidade-inusitada": "ui/trainings/genialidade-inusitada.webp",
  "soru": "ui/trainings/soru.webp",
  "entusiasta-de-plantas": "ui/trainings/entusiasta-de-plantas.webp",
  "controle-corporal": "ui/trainings/controle-corporal.webp",
  "especialista-em-combate-aereo": "ui/trainings/especialista-em-combate-aereo.webp",
  "estrategista": "ui/trainings/estrategista.webp",
  "geppo": "ui/trainings/geppo.webp",
  "kamie": "ui/trainings/kamie.webp",
  "resistencia-a-kairoseki": "ui/trainings/resistencia-a-kairoseki.webp",
  "tekkai": "ui/trainings/tekkai.webp",
  "arte-do-tempo": "ui/trainings/arte-do-tempo.webp",
  "autoaperfeicoamento": "ui/trainings/autoaperfeicoamento.webp",
  "conhecimento-celestial": "ui/trainings/conhecimento-celestial.webp",
  "guerreiro-treinado": "ui/trainings/guerreiro-treinado.webp",
  "hipnotizador": "ui/trainings/hipnotizador.webp",
  "punho-bebado": "ui/trainings/punho-bebado.webp",
  "resistencia-a-kairoseki-superior": "ui/trainings/resistencia-a-kairoseki-superior.webp",
  "combatente-versatil": "ui/trainings/combatente-versatil.webp",
  "arqueiro-treinado": "ui/trainings/arqueiro-treinado.webp",
  "espadachim-treinado": "ui/trainings/espadachim-treinado.webp",
  "estilingueiro-treinado": "ui/trainings/estilingueiro-treinado.webp",
  "gangster": "ui/trainings/gangster.webp",
  "ceifador": "ui/trainings/ceifador.webp",
  "guerreiro-atroz": "ui/trainings/guerreiro-atroz.webp",
  "combatente-ardiloso": "ui/trainings/combatente-ardiloso.webp",
  "espadachim-negro": "ui/trainings/espadachim-negro.webp",
  "pequeno-gigante": "ui/trainings/pequeno-gigante.webp",
  "conexao-com-a-natureza": "ui/trainings/conexao-com-a-natureza.webp",
  "afinidade-cultural": "ui/trainings/afinidade-cultural.webp",
  "guerreiro-nato": "ui/trainings/guerreiro-nato.webp",
  "resistencia-dos-gigantes": "ui/trainings/resistencia-dos-gigantes.webp",
  "iniciada-em-haki-apenas-para-a-variante-da-especie-kuja": "ui/trainings/iniciada-em-haki-apenas-para-a-variante-da-especie-kuja.webp",
  "resiliencia": "ui/trainings/resiliencia.webp",
  "versatilidade-humana": "ui/trainings/versatilidade-humana.webp",
  "hakka": "ui/trainings/hakka.webp",
  "asas-funcionais": "ui/trainings/asas-funcionais.webp",
  "leao-da-lua": "ui/trainings/leao-da-lua.webp",
  "furtividade-animal": "ui/trainings/furtividade-animal.webp",
  "ataque-infuso": "ui/haki/ataque-infuso.webp",
  "endurecimento-defensivo": "ui/haki/endurecimento-defensivo.webp",
  "endurecimento-ofensivo": "ui/haki/endurecimento-ofensivo.webp",
  "chama-do-armamento": "ui/haki/chama-do-armamento.webp",
  "emissao-defensiva": "ui/haki/emissao-defensiva.webp",
  "escudo-de-vontade": "ui/haki/escudo-de-vontade.webp",
  "emissao-ofensiva": "ui/haki/emissao-ofensiva.webp",
  "corpo-armadurado": "ui/haki/corpo-armadurado.webp",
  "destruicao-interna": "ui/haki/destruicao-interna.webp",
  "armadura-suprema": "ui/haki/armadura-suprema.webp",
  "defesa-suprema": "ui/haki/defesa-suprema.webp",
  "rei": "ui/haki/rei.webp",
  "autoridade-do-rei": "ui/haki/autoridade-do-rei.webp",
  "superacao-majestosa": "ui/haki/superacao-majestosa.webp",
  "imposicao-do-rei": "ui/haki/imposicao-do-rei.webp",
  "soberania-do-rei": "ui/haki/soberania-do-rei.webp",
  "presenca-esmagadora": "ui/haki/presenca-esmagadora.webp",
  "emissao-de-autoridade": "ui/haki/emissao-de-autoridade.webp",
  "perceber-emocoes": "ui/haki/perceber-emocoes.webp",
  "antevisao": "ui/haki/antevisao.webp",
  "previsao": "ui/haki/previsao.webp",
  "perceber-presenca": "ui/haki/perceber-presenca.webp",
  "clarividencia": "ui/haki/clarividencia.webp",
  "passo-antecipado": "ui/haki/passo-antecipado.webp",
  "antevisao-sobrenatural": "ui/haki/antevisao-sobrenatural.webp",
  "previsao-sobrenatural": "ui/haki/previsao-sobrenatural.webp",
  "perceber-desafio": "ui/haki/perceber-desafio.webp",
  "vidente": "ui/haki/vidente.webp",
  "perceber-o-futuro": "ui/haki/perceber-o-futuro.webp",
  "premonicao": "ui/haki/premonicao.webp",
  "antecipar-movimentos": "ui/haki/antecipar-movimentos.webp",
  "antevisao-especial": "ui/haki/antevisao-especial.webp",
  "armamento-do-rei": "ui/haki/armamento-do-rei.webp",
  "vontade-do-rei": "ui/haki/vontade-do-rei.webp",
  "ver-o-futuro": "ui/haki/ver-o-futuro.webp",
  "antecipacao": "ui/haki/antecipacao.webp",
  "impeto-antecipado": "ui/haki/impeto-antecipado.webp",
  "previsao-especial": "ui/haki/previsao-especial.webp",
  "antevisao-profetica": "ui/haki/antevisao-profetica.webp",
  "previsao-profetica": "ui/haki/previsao-profetica.webp"
};
const GENERIC=new Set(['icons/svg/book.svg','icons/svg/mystery-man.svg','icons/svg/item-bag.svg','icons/svg/sword.svg','icons/svg/aura.svg','icons/svg/item.svg','icons/svg/hand.svg']);
const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function catalogArtwork(item){
 const supplied=providedArtwork(item);if(supplied)return supplied;
 const key=item.system?.identifier||normalize(item.name);
 if(ART[key])return ROOT+ART[key];
 if(item.type==='species')for(const family of ['celestiais','humanos','minks','povo-do-mar'])if(key.startsWith(family+'-'))return ROOT+ART[family];
 if(item.type==='feature')for(const [style,path] of Object.entries(ART))if(key.includes('-'+style+'-')&&path.includes('/classes/'))return ROOT+path;
 return null;
}
const ILLUSTRATIONS={
 // Armas
 'adaga-kunai':'icons/weapons/thrown/dagger-simple.webp',
 'daito-katana':'icons/weapons/swords/sword-katana-tan.webp',
 'espada-montante':'icons/weapons/swords/greatsword-crossguard-steel.webp',
 'katana':'icons/weapons/swords/sword-katana.webp',
 'kogatana':'icons/weapons/daggers/dagger-curved-black.webp',
 'machado':'icons/weapons/axes/axe-battle-simple.webp',
 'machado-grande':'icons/weapons/axes/axe-battle-heavy-jagged.webp',
 'nodachi':'icons/weapons/swords/sword-katana-purple.webp',
 'rapieira':'icons/weapons/swords/sword-guard-worn.webp',
 'sabre':'icons/weapons/swords/scimitar-guard-gold.webp',
 'shikomizue':'icons/weapons/swords/sword-cane.webp',
 'bastao':'icons/weapons/staves/staff-engraved-wood.webp',
 'kanabo-tacape':'icons/weapons/clubs/club-heavy-barbed-black.webp',
 'luva-de-ferro':'icons/weapons/fist/knuckles-steel.webp',
 'nunchaku':'icons/weapons/misc/nunchaku.webp',
 'par-de-tonfas':'icons/weapons/clubs/baton-night-stick-truncheon.webp',
 'canhao-bazuca':'icons/weapons/guns/launcher-rocket-bazooka.webp',
 'escopeta':'icons/weapons/guns/gun-blunderbuss-steel.webp',
 'mosquete':'icons/weapons/guns/rifle-brown.webp',
 'metralhadora':'icons/weapons/guns/gun-chain-gatling-heavy.webp',
 'pistola':'icons/weapons/guns/pistol-flintlock.webp',
 'arco-estilingue':'icons/weapons/bows/shortbow-recurve.webp',
 'dinamite':'icons/weapons/thrown/dynamite-red.webp',
 'escudo-de-ferro':'icons/equipment/shield/heater-steel-gray.webp',
 'chicote':'icons/weapons/misc/whip-leather.webp',
 'foice':'icons/weapons/sickles/scythe-curved-steel.webp',
 'lanca':'icons/weapons/polearms/spear-flared-steel.webp',
 'mangual':'icons/weapons/maces/flail-spiked.webp',
 'martelo-de-guerra':'icons/weapons/hammers/hammer-war-spiked.webp',
 'naginata-alabarda':'icons/weapons/polearms/halberd-crescent-steel.webp',
 'tridente':'icons/weapons/polearms/trident-curved-steel.webp',
 'zarabatana':'icons/weapons/staves/staff-forest-green.webp',
 'shuriken':'icons/weapons/thrown/throwing-star-quad-steel.webp',
 'cyborg-corporal':'icons/weapons/fist/claw-gauntlet-gray.webp',
 // Munições e kits de profissão
 'bola-de-chumbo':'icons/weapons/ammunition/ammunition-bullet-round.webp',
 'bola-explosiva':'icons/weapons/thrown/bomb-fuse-red-black.webp',
 'dardo':'icons/weapons/thrown/dart-feathered.webp',
 'flecha':'icons/weapons/ammunition/arrow-simple-brown.webp',
 'municao-de-kairoseki':'icons/weapons/ammunition/ammo-piercing-blue.webp',
 'municao-esferica':'icons/weapons/ammunition/ammunition-bullets-round.webp',
 'municao-perfurante':'icons/weapons/ammunition/ammunition-bullet-rifle.webp',
 'kit-medico':'icons/tools/medical/medkit-white-red.webp',
 'kit-de-primeiros-socorros':'icons/tools/medical/bandages-gauze.webp',
 'kit-de-temperos':'icons/tools/cooking/mortar-herbs-yellow.webp',
 'kit-de-construcao':'icons/tools/hand/hammer-and-nail.webp',
 // 20 Dials oficiais
 'dial-ball':'icons/magic/air/fog-gas-smoke-dense-gray.webp',
 'dial-breath':'icons/magic/air/air-wave-gust-blue.webp',
 'dial-cool':'icons/magic/water/ice-crystal-white.webp',
 'dial-flash':'icons/magic/light/beam-explosion-orange.webp',
 'dial-flavor':'icons/magic/air/fog-gas-smoke-swirling-green.webp',
 'dial-heat':'icons/magic/fire/beam-jet-stream-embers.webp',
 'dial-lamp':'icons/magic/light/beam-rays-orange-small.webp',
 'dial-milk':'icons/magic/air/fog-gas-smoke-dense-white.webp',
 'dial-tone':'icons/magic/sonic/projectile-sound-rings-wave.webp',
 'dial-vision':'icons/magic/perception/orb-crystal-ball-scrying-blue.webp',
 'dial-water':'icons/magic/water/elemental-water.webp',
 'dial-axe':'icons/magic/air/air-burst-spiral-blue-gray.webp',
 'dial-flame':'icons/magic/fire/blast-jet-stream-embers-orange.webp',
 'dial-frozen':'icons/magic/water/heart-ice-freeze.webp',
 'dial-impact':'icons/magic/sonic/explosion-impact-shock-wave.webp',
 'dial-jet':'icons/magic/movement/acceleration-speed-tech-blue.webp',
 'dial-thunder':'icons/magic/lightning/bolt-forked-blue-yellow.webp',
 'dial-control':'icons/commodities/biological/shell-conch-gray.webp',
 'dial-eisen':'icons/magic/defensive/armor-shield-barrier-steel.webp',
 'dial-reject':'icons/magic/unholy/strike-body-explode-disintegrate.webp',
 // 20 Equipamentos essenciais e itens de estilo
 'log-pose':'icons/tools/navigation/compass-brass-blue-red.webp',
 'eternal-pose':'icons/tools/navigation/compass-chain-blue.webp',
 'vivre-card':'icons/sundries/documents/paper-plain-white.webp',
 'den-den-mushi':'icons/creatures/invertebrates/snail-spiral-green.webp',
 'baby-den-den-mushi':'icons/creatures/invertebrates/snail-movement-tan.webp',
 'algemas-de-kairoseki':'icons/sundries/survival/cuffs-shackles-steel.webp',
 'rede-de-kairoseki':'icons/tools/fishing/net-simple-tan.webp',
 'clima-tact':'icons/weapons/staves/staff-blue-jewel.webp',
 'semente-pop-green':'icons/commodities/materials/plant-seed-pod.webp',
 'antidoto-universal':'icons/consumables/potions/bottle-conical-corked-green.webp',
 'kit-de-arrombamento':'icons/tools/hand/lockpicks-steel-grey.webp',
 'luneta-nautica':'icons/tools/navigation/spyglass-telescope-brass.webp',
 'corda-de-canhamo':'icons/sundries/survival/rope-coiled-tan.webp',
 'gancho-de-abordagem':'icons/sundries/survival/climbing-anchor-steel-grey.webp',
 'bussola-maritima':'icons/tools/navigation/compass-worn-copper.webp',
 'racoes-de-viagem':'icons/consumables/food/ration-canned-fish.webp',
 'bandagem-medicinal':'icons/tools/medical/bandage-rough.webp',
 'lampiao-naval':'icons/sundries/lights/lantern-iron-lit-yellow.webp',
 'barraca-de-campanha':'icons/sundries/survival/shelter-tent-small.webp',
 'traje-de-mergulho':'icons/tools/nautical/diving-helmet.webp',
 'roupa-de-gala':'icons/equipment/chest/coat-collared-red-gold.webp',
 'cyborg-combustivel':'icons/sundries/survival/fuel-canister-green.webp',
 // Habilidades e variantes existentes
 'death-blossom':'icons/skills/ranged/projectile-explosion-black-orange.webp',
 'covering':'icons/skills/ranged/rifle-scoped-firing-yellow-green.webp',
 'quick-fire':'icons/skills/ranged/bullets-triple-ball-orange.webp'
};
const PROFESSIONS={adestrador:'farming-picking-basket-fruit-green',arqueologo:'academics-study-archaeology-bones',botanico:'farming-plant-seedling-gray','cacador-de-recompensas':'profession-sailing-pirate',carpinteiro:'construction-carpentry-hammer',cientista:'helix-green',contrabandista:'security-lockpicking-chest-blue',cozinheiro:'baking-bread-rolls-green',engenheiro:'electronics-tech-circuit-blue',espiao:'security-locksmith-key-gray',farmaceutico:'helix-green',ferreiro:'smithing-anvil-brown',informante:'academics-investigation-study-blue',inventor:'electronics-tech-circuit-blue',jornalista:'academics-scribe-quill-gray',medico:'academics-study-reading-book',musico:'music-notes-sound-blue',navegador:'academics-astronomy-navigation-blue',psiquiatra:'academics-investigation-puzzles',timoneiro:'profession-sailing-ship'};
for(const [id,file]of Object.entries(PROFESSIONS))ILLUSTRATIONS[id]=`icons/skills/trades/${file}.webp`;
const DEFAULTS={profession:'icons/skills/trades/academics-book-study-purple.webp',weapon:'icons/weapons/swords/sword-katana.webp',equipment:'icons/containers/bags/case-simple-brown.webp',technique:'icons/skills/melee/weapons-crossed-swords-purple.webp',auxiliary:'icons/skills/melee/swords-parry-block-blue.webp'};
export function isGenericArtwork(img){return !img||GENERIC.has(img)||/^icons\/svg\/.+\.svg$/i.test(String(img));}
function illustratedItemArtwork(item){
 if(!['weapon','equipment'].includes(item?.type))return null;
 const id=item.system?.identifier||normalize(item.name),target=ILLUSTRATIONS[id];
 if(!target)return null;
 const replaceable=isGenericArtwork(item.img)||item.img===DEFAULTS[item.type]||String(item.img).startsWith('icons/skills/trades/')||(id==='roupa-de-gala'&&item.img==='icons/skills/melee/unarmed-punch-fist-yellow-red.webp')||item.img===target;
 return replaceable?target:null;
}
const FEATURE_POOLS={
  'style:ciborgue':[
    'icons/magic/symbols/cog-glowing-green.webp','icons/magic/symbols/cog-orange-red.webp','icons/magic/symbols/cog-shield-white-blue.webp',
    'icons/tools/tech/torch-welding-plasma-purple.webp','icons/tools/tech/badge-communicator.webp','icons/magic/movement/acceleration-speed-tech-blue.webp',
    'icons/weapons/fist/claw-gauntlet-gray.webp','icons/magic/lightning/barrier-shield-crackling-orb-pink.webp'
  ],
  'style:atirador':[
    'icons/skills/targeting/crosshair-scope-sniper-green.webp','icons/skills/targeting/crosshair-arrowhead-blue.webp','icons/skills/targeting/crosshair-triple-strike-orange.webp',
    'icons/skills/targeting/target-glowing-yellow.webp','icons/skills/ranged/arrows-flying-salvo-blue.webp','icons/weapons/guns/pistol-flintlock.webp',
    'icons/weapons/guns/rifle-sniper-long.webp','icons/skills/targeting/crosshair-pointed-orange.webp'
  ],
  'style:aventureiro':[
    'icons/magic/control/buff-luck-fortune-gold.webp','icons/magic/symbols/clover-luck-white-green.webp','icons/skills/movement/feet-winged-boots-glowing-yellow.webp',
    'icons/skills/social/diplomacy-handshake-yellow.webp','icons/magic/movement/trail-streak-impact-blue.webp','icons/skills/melee/hand-grip-sword-orange.webp',
    'icons/magic/perception/orb-crystal-ball-scrying-blue.webp','icons/magic/symbols/circle-ouroboros.webp'
  ],
  'style:brutamontes':[
    'icons/magic/control/buff-strength-muscle-damage-red.webp','icons/magic/control/buff-strength-muscle-damage-orange.webp','icons/skills/wounds/blood-spurt-spray-red.webp',
    'icons/skills/wounds/bone-broken-tooth-fang-red.webp','icons/skills/melee/hand-grip-axe-strike-orange.webp','icons/skills/melee/blood-slash-foam-red.webp',
    'icons/magic/defensive/armor-stone-skin.webp','icons/skills/wounds/anatomy-organ-heart-red.webp'
  ],
  'style:ninja':[
    'icons/magic/perception/shadow-stealth-eyes-purple.webp','icons/magic/perception/silhouette-stealth-shadow.webp','icons/skills/melee/blade-tips-double-blue.webp',
    'icons/skills/toxins/poison-bottle-corked-fire-green.webp','icons/magic/defensive/illusion-evasion-echo-purple.webp','icons/magic/symbols/rune-sigil-green-purple.webp',
    'icons/skills/movement/figure-running-gray.webp','icons/skills/toxins/symbol-poison-drop-skull-green.webp'
  ],
  'style:okama-kenpo':[
    'icons/skills/movement/feet-bladed-boots-fire.webp','icons/skills/social/diplomacy-unity-alliance.webp','icons/magic/symbols/mask-yellow-orange.webp',
    'icons/magic/control/buff-flight-wings-blue.webp','icons/magic/defensive/shield-barrier-deflect-gold.webp','icons/skills/social/intimidation-impressing.webp',
    'icons/magic/movement/portal-vortex-orange.webp','icons/skills/movement/arrow-upward-yellow.webp'
  ],
  'style:samurai':[
    'icons/weapons/swords/sword-katana.webp','icons/weapons/swords/sword-katana-tan.webp','icons/magic/defensive/armor-shield-barrier-steel.webp',
    'icons/skills/melee/hand-grip-sword-red.webp','icons/magic/fire/barrier-wall-flame-ring-yellow.webp','icons/magic/control/control-influence-crown-gold.webp',
    'icons/skills/melee/blade-tips-triple-steel.webp','icons/magic/perception/eye-ringed-glow-angry-red.webp'
  ],
  'style:espadachim':[
    'icons/skills/melee/hand-grip-sword-orange.webp','icons/skills/melee/blade-tips-double-blue.webp','icons/weapons/swords/swords-cutlasses-white.webp',
    'icons/magic/defensive/shield-barrier-blades-teal.webp','icons/magic/perception/eye-ringed-glow-angry-teal.webp','icons/skills/melee/blood-slash-foam-red.webp',
    'icons/weapons/swords/sword-katana.webp','icons/skills/melee/blade-tips-triple-steel.webp'
  ],
  'style:lutador':[
    'icons/weapons/fist/knuckles-steel.webp','icons/magic/control/buff-strength-muscle-damage-orange.webp','icons/skills/melee/hand-grip-hammer-spiked-blue.webp',
    'icons/skills/wounds/blood-drip-droplet-red.webp','icons/skills/movement/arrow-upward-yellow.webp','icons/magic/defensive/armor-stone-skin.webp',
    'icons/skills/wounds/anatomy-organ-heart-red.webp','icons/magic/fire/blast-jet-stream-embers-orange.webp'
  ],
  other:[
    'icons/skills/social/diplomacy-handshake-yellow.webp','icons/skills/social/orb-gold-claw-yellow.webp','icons/magic/symbols/fleur-de-lis-yellow.webp',
    'icons/magic/perception/orb-crystal-ball-scrying-blue.webp','icons/magic/control/buff-luck-fortune-gold.webp','icons/skills/wounds/anatomy-organ-brain-pink-red.webp',
    'icons/magic/symbols/mask-metal-silver-white.webp','icons/magic/defensive/shield-barrier-deflect-gold.webp'
  ]
};
const FEATURE_RULES=[
  [/sniper|franco|mira|tiro|bala|municao|disparo|gun/, 'icons/skills/targeting/crosshair-scope-sniper-green.webp'],
  [/armadura|escudo|defesa|guarda|proteg|barreira/, 'icons/magic/defensive/armor-shield-barrier-steel.webp'],
  [/reparo|robot|ciborg|motor|ciencia|mecan|engren|energia/, 'icons/magic/symbols/cog-glowing-green.webp'],
  [/sombra|assassin|ocult|furtiv|nindo|ninja/, 'icons/magic/perception/shadow-stealth-eyes-purple.webp'],
  [/veneno|toxi/, 'icons/skills/toxins/poison-bottle-corked-fire-green.webp'],
  [/sangue|furia|brut|atroz|demonio|bestial/, 'icons/magic/control/buff-strength-muscle-damage-red.webp'],
  [/espada|lamina|katana|postura|bushido|empunhadura/, 'icons/skills/melee/hand-grip-sword-orange.webp'],
  [/olho|visao|consciencia|percep|sentido/, 'icons/magic/perception/eye-ringed-glow-angry-teal.webp'],
  [/veloc|movim|agil|esquiva|passos|arriscad/, 'icons/skills/movement/feet-winged-boots-glowing-yellow.webp'],
  [/amig|aliad|contato|juramento|honra|lider/, 'icons/skills/social/diplomacy-unity-alliance.webp']
];
function featureFallbackArtwork(item){
  if(item?.type!=='feature')return null;
  const id=normalize(item.system?.identifier||item.name);
  for(const [rx,icon]of FEATURE_RULES)if(rx.test(id))return icon;
  const styleTag=item.system?.tags?.find(t=>t.startsWith('style:'))||'other';
  const pool=FEATURE_POOLS[styleTag]??FEATURE_POOLS.other;
  let hash=0;for(let i=0;i<id.length;i++)hash=(hash*31+id.charCodeAt(i))>>>0;
  return pool[hash%pool.length];
}
const I='icons/';
const TECH_RULES=[
  // Black Leg (11 ícones únicos)
  [/kick-shot/,I+'equipment/feet/boots-armored-banded-steel.webp'],
  [/party-table-kick-course/,I+'skills/movement/ball-spinning-blue.webp'],
  [/frites-assorties/,I+'magic/air/air-wave-gust-blue.webp'],
  [/concasse/,I+'magic/movement/chevrons-down-yellow.webp'],
  [/extra-hachis/,I+'skills/movement/arrows-up-trio-red.webp'],
  [/ondo-rare-strike/,I+'magic/movement/trail-streak-zigzag-yellow.webp'],
  [/beef-burst/,I+'skills/movement/feet-bladed-boots-fire.webp'],
  [/anti-manner-kick-course/,I+'skills/movement/arrow-upward-yellow.webp'],
  [/parry-shot/,I+'magic/defensive/shield-barrier-deflect-gold.webp'],
  [/^strike$/,I+'equipment/feet/boots-armored-gold.webp'],
  [/sky-walk/,I+'skills/movement/feet-winged-boots-glowing-yellow.webp'],
  // Rokushiki (16 ícones únicos; 6 de Treinamento Secreto reutilizam os mesmos nomes-base)
  [/sai-dai-rin/,I+'magic/light/explosion-star-large-blue-yellow.webp'],
  [/rokuogan/,I+'magic/sonic/explosion-impact-shock-wave.webp'],
  [/rankyaku-amanedachi/,I+'magic/air/wind-tornado-wall-blue.webp'],
  [/rankyaku-hakurai/,I+'magic/air/air-burst-spiral-blue-gray.webp'],
  [/tobu-shigan/,I+'skills/melee/strike-dagger-white-orange.webp'],
  [/shigan-oren/,I+'skills/melee/blade-tips-triple-steel.webp'],
  [/shugan/,I+'skills/wounds/blood-spurt-spray-red.webp'],
  [/tekkai-utsugi/,I+'magic/defensive/armor-stone-skin.webp'],
  [/kamisori/,I+'magic/movement/trail-streak-pink.webp'],
  [/zanshin/,I+'magic/perception/shadow-stealth-eyes-purple.webp'],
  [/^soru\b/,I+'magic/movement/trail-streak-impact-blue.webp'],
  [/^shigan\b/,I+'skills/melee/blade-tips-double-blue.webp'],
  [/^tekkai\b/,I+'skills/melee/shield-block-bash-yellow.webp'],
  [/^rankyaku\b/,I+'magic/air/wind-tornado-funnel-blue.webp'],
  [/^kamie\b/,I+'magic/defensive/illusion-evasion-echo-purple.webp'],
  [/^geppo\b/,I+'magic/control/buff-flight-wings-blue.webp'],
  // Guerrilheiro (10 ícones próprios + 6 Treinamento Secreto acima)
  [/genkotsu-meteor/,I+'magic/fire/projectile-meteor-salvo-light-red.webp'],
  [/conselho-precioso/,I+'magic/perception/third-eye-blue-red.webp'],
  [/great-impact/,I+'magic/earth/strike-fist-stone-light.webp'],
  [/galaxy-divide/,I+'magic/earth/barrier-stone-explosion-debris.webp'],
  [/seiretsu/,I+'magic/perception/eye-ringed-glow-angry-teal.webp'],
  [/killer-bowling/,I+'magic/earth/projectile-boulder-debris.webp'],
  [/blue-hole/,I+'magic/water/vortex-water-whirlpool.webp'],
  [/comando/,I+'magic/control/control-influence-crown-gold.webp'],
  [/infinitum-explosion/,I+'magic/fire/explosion-fireball-medium-red-orange.webp'],
  [/galaxy-impact/,I+'magic/fire/explosion-fireball-large-red-orange.webp'],
  // Carateca Homem-Peixe (10 ícones únicos)
  [/uchimizu/,I+'magic/water/projectile-water-wave-teal.webp'],
  [/shizurase/,I+'magic/water/water-drop-swirl-blue.webp'],
  [/mawashigeri/,I+'magic/water/wave-water-rolling-blue.webp'],
  [/samegawara-seiken|samegawara seiken/,I+'magic/water/projectile-water-rings.webp'],
  [/giganteum/,I+'magic/water/water-elemental-blue-teeth.webp'],
  [/soshark/,I+'magic/water/water-hand.webp'],
  [/yarinami/,I+'magic/water/wave-water-teal.webp'],
  [/dai-uzu|dai uzu/,I+'magic/water/vortex-water-whirlpool.webp'],
  [/buraikan/,I+'magic/water/wave-water-explosion.webp'],
  [/onigawara-seiken|onigawara seiken/,I+'magic/water/water-jet-wave-blue.webp'],
  // Ciborgue (10 ícones únicos)
  [/buster-gun|buster gun/,I+'weapons/artillery/cannon-energy-plasma.webp'],
  [/escudo-metalico|escudo metalico/,I+'skills/melee/shield-block-bash-blue.webp'],
  [/metralhadora-portatil|metralhadora portatil/,I+'weapons/guns/gun-chain-gatling-heavy.webp'],
  [/lanca-chamas|lanca chamas/,I+'weapons/guns/flamethrower-spray-fire-orange.webp'],
  [/canhao-de-vento|canhao de vento/,I+'weapons/artillery/cannon-tech-white.webp'],
  [/soco-foguete|soco foguete/,I+'skills/melee/unarmed-punch-fist-blue.webp'],
  [/rocket-launcher|rocket launcher/,I+'weapons/artillery/missile-rocket-launch-orange.webp'],
  [/hard-armor|hard armor/,I+'commodities/metal/plating-metal-armor-tech-steel.webp'],
  [/laser-beam|laser beam/,I+'weapons/guns/rifle-sniper-energy-gauss.webp'],
  [/ultra-cannon|ultra cannon/,I+'weapons/artillery/cannon-energy-sonic.webp'],
  // Atirador — Duelista & Sniper (20 ícones únicos)
  [/death-blossom|death blossom/,I+'skills/ranged/bullets-triple-ball-orange.webp'],
  [/ultimo-recurso|ultimo recurso/,I+'weapons/guns/gun-pistol-flintlock.webp'],
  [/\bcovering\b/,I+'skills/ranged/bullets-triple-ball-yellow.webp'],
  [/quick-fire|quick fire/,I+'skills/ranged/bullet-sparks-yellow.webp'],
  [/defesa-improvisada|defesa improvisada/,I+'weapons/guns/gun-double-barrel.webp'],
  [/death-shower|death shower/,I+'skills/ranged/bullets-triple-ball-ice-blue.webp'],
  [/stunning-shot|stunning shot/,I+'skills/targeting/target-strike-triple-blue.webp'],
  [/acerto-debilitante|acerto debilitante/,I+'skills/wounds/injury-body-pain-gray.webp'],
  [/quick-draw|quick draw/,I+'weapons/guns/gun-pistol-brass.webp'],
  [/execucao/,I+'skills/targeting/crosshair-hex-red.webp'],
  [/tiro-de-advertencia|tiro de advertencia/,I+'skills/targeting/target-glowing-yellow.webp'],
  [/saida-forcada|saida forcada/,I+'skills/ranged/cannon-barrel-firing-orange.webp'],
  [/tiro-certeiro|tiro certeiro/,I+'skills/ranged/target-bullseye-arrow-glowing.webp'],
  [/mira-cruel|mira cruel/,I+'skills/wounds/bone-broken-knee-beam.webp'],
  [/manobra-evasiva|manobra evasiva/,I+'skills/movement/figure-running-gray.webp'],
  [/overwatch/,I+'skills/targeting/crosshair-bars-yellow.webp'],
  [/shooting-stars|shooting stars/,I+'skills/ranged/arrows-flying-salvo-blue.webp'],
  [/ruptura/,I+'skills/wounds/blood-cells-vessel-red.webp'],
  [/zona-do-atirador|zona do atirador/,I+'skills/ranged/rifle-scoped-firing-yellow-green.webp'],
  [/headshot/,I+'skills/targeting/crosshair-scope-sniper-green.webp'],
  // Aventureiro (10 ícones únicos)
  [/^whiplash$/,I+'weapons/misc/whip-leather.webp'],
  [/fire-lash/,I+'magic/fire/beam-strike-whip-red.webp'],
  [/power-pistol/,I+'weapons/guns/pistol-fire-orange.webp'],
  [/sonic-boom/,I+'magic/sonic/explosion-shock-sound-wave.webp'],
  [/prison-whip/,I+'magic/control/debuff-chains-red.webp'],
  [/power-whip/,I+'weapons/misc/whip-red-yellow.webp'],
  [/laco-de-dominacao/,I+'magic/control/debuff-chains-ropes-red.webp'],
  [/nebula-storm/,I+'magic/air/wind-vortex-swirl-blue-purple.webp'],
  [/circulo-da-morte/,I+'skills/melee/strike-chain-whip-blue.webp'],
  [/pain-whip/,I+'skills/wounds/injury-triple-slash-bleed.webp'],
  // Brutamontes (10 ícones únicos)
  [/nari-kabura/,I+'magic/earth/projectile-boulder-dust.webp'],
  [/shinsoku-hakujaku/,I+'magic/movement/trail-streak-zigzag-yellow.webp'],
  [/kosanze-ragnaraku/,I+'skills/melee/strike-club-red.webp'],
  [/mahoroba/,I+'skills/melee/strike-hammer-destructive-orange.webp'],
  [/yamantaka/,I+'magic/defensive/shield-barrier-flaming-diamond-red.webp'],
  [/raimei-hakke/,I+'magic/lightning/bolt-forked-blue.webp'],
  [/gundari-ryuseigun/,I+'skills/melee/strike-flail-spiked-red.webp'],
  [/oni-no-youna/,I+'magic/unholy/silhouette-evil-horned-giant.webp'],
  [/horai-hakke/,I+'magic/lightning/bolt-strike-explosion-purple.webp'],
  [/^hakai$/,I+'magic/fire/explosion-fireball-large-red-orange.webp'],
  // Lutador (10 ícones únicos)
  [/^overthrow$/,I+'magic/control/silhouette-fall-slip-prone.webp'],
  [/hard-block/,I+'magic/defensive/armor-stone-skin.webp'],
  [/power-shoot/,I+'skills/movement/feet-bladed-boots-fire.webp'],
  [/^kick-course$/,I+'equipment/feet/boots-armored-steel-blue.webp'],
  [/rage-uppercut/,I+'magic/fire/flame-burning-fist-strike.webp'],
  [/kick-overdrive/,I+'equipment/feet/boots-armored-red.webp'],
  [/rotary-pain/,I+'magic/movement/portal-vortex-orange.webp'],
  [/dempsey-roll/,I+'magic/movement/trail-streak-impact-blue.webp'],
  [/^tekken$/,I+'skills/melee/unarmed-punch-fist-yellow-red.webp'],
  [/berserker-barrage/,I+'magic/control/buff-strength-muscle-damage-red.webp'],
  // Ninja (10 ícones únicos)
  [/raisen-no-jutsu/,I+'magic/lightning/bolt-forked-large-blue-yellow.webp'],
  [/kawarimi-no-jutsu/,I+'magic/perception/shadow-stealth-eyes-purple.webp'],
  [/ryuka-no-jutsu/,I+'magic/fire/blast-jet-stream-embers-orange.webp'],
  [/hana-shuriken/,I+'weapons/thrown/shuriken-blue.webp'],
  [/enton-no-jutsu/,I+'magic/air/air-smoke-casting.webp'],
  [/kazekiri-no-jutsu/,I+'magic/air/wind-tornado-wall-blue.webp'],
  [/goukakyuu-no-jutsu/,I+'magic/fire/projectile-fireball-smoke-large-orange.webp'],
  [/bunshin-no-jutsu/,I+'magic/defensive/illusion-evasion-echo-purple.webp'],
  [/kintama-tsubushi/,I+'skills/wounds/injury-pain-body-orange.webp'],
  [/kanashibari-no-jutsu/,I+'magic/control/silhouette-hold-beam-blue.webp'],
  // Okama Kenpo (10 ícones únicos)
  [/death-wink/,I+'magic/control/hypnosis-mesmerism-eye.webp'],
  [/rolling-aesthe/,I+'magic/movement/trail-streak-pink.webp'],
  [/ballet-chop/,I+'skills/wounds/injury-face-impact-orange.webp'],
  [/bombardier/,I+'magic/fire/explosion-fireball-medium-red-orange.webp'],
  [/^conforto$/,I+'magic/defensive/shield-barrier-deflect-gold.webp'],
  [/keri-pointe/,I+'skills/movement/feet-bladed-boots-fire.webp'],
  [/grand-fouette/,I+'equipment/feet/boots-armored-gold.webp'],
  [/furia-okama/,I+'magic/control/buff-strength-muscle-damage-red.webp'],
  [/ohikae-na-fouette/,I+'equipment/feet/boots-armored-banded-steel.webp'],
  [/mudade-shori-ken/,I+'skills/melee/unarmed-punch-fist-yellow-red.webp'],
  // Samurai (10 ícones únicos)
  [/kiri-zutsumi/,I+'magic/air/air-wave-gust-blue.webp'],
  [/kiri-shigure/,I+'skills/melee/shield-block-bash-yellow.webp'],
  [/zansetsu-gama/,I+'skills/melee/strike-slashes-orange.webp'],
  [/gun-modoki/,I+'skills/melee/strike-sword-stabbed-brown.webp'],
  [/^engetsu$/,I+'skills/melee/weapons-crossed-swords-yellow.webp'],
  [/amano-gawa/,I+'skills/melee/sword-twirl-orange.webp'],
  [/togen-shirataki/,I+'skills/melee/strike-sword-steel-yellow.webp'],
  [/^mangetsu$/,I+'magic/defensive/shield-barrier-glowing-blue.webp'],
  [/dohatsu-kohai/,I+'skills/melee/blade-tips-triple-steel.webp'],
  [/togen-totsuka/,I+'skills/melee/strike-sword-blood-red.webp'],
  [/shuriken/,I+'weapons/thrown/shuriken-blue.webp'],
  [/bunshin|kawarimi|kamie|kamisori|manobra|evasiva|saida-forcada|geppo|sky-walk|zanshin/,[I+'magic/defensive/illusion-evasion-echo-purple.webp',I+'magic/perception/silhouette-stealth-shadow.webp',I+'magic/perception/shadow-stealth-eyes-purple.webp']],
  [/soru|rolling|dempsey|geppo|quick-draw/,I+'magic/movement/trail-streak-impact-blue.webp'],
  [/goukakyuu|ryuka|enton|lanca-chamas|fire|flame|diable|ifrit|engetsu/,[I+'magic/fire/projectile-fireball-smoke-large-orange.webp',I+'weapons/guns/flamethrower-spray-fire-orange.webp',I+'magic/fire/blast-jet-stream-embers-orange.webp']],
  [/raisen|raimei|ultra-cannon|thunder|trueno|rokuogan/,I+'magic/lightning/bolt-forked-blue.webp'],
  [/kazekiri|canhao-de-vento|rankyaku|sonic-boom|hakurai|amanedachi|mangetsu/,I+'magic/air/wind-tornado-wall-blue.webp'],
  [/uchimizu|uzu|yarinami|samegawara|soshark|buraikan|onigawara|giganteum|water|nami/,I+'magic/water/water-jet-wave-blue.webp'],
  [/blue-hole|vortex|dai-uzu/,I+'magic/water/vortex-water-whirlpool.webp'],
  [/kiai-no-tate|hard-block|hard-armor|escudo|defesa|tekkai|parry|blue-bird|kiri-shigure|kiri-zutsumi|tate|conforto/,[I+'skills/melee/shield-block-gray-orange.webp',I+'skills/melee/shield-block-bash-yellow.webp',I+'magic/defensive/shield-barrier-blue.webp',I+'magic/defensive/armor-stone-skin.webp']],
  [/tobu-shigan|shigan|shugan|oren|kintama|hana|power-pistol/,I+'skills/melee/blade-tips-triple-steel.webp'],
  [/headshot|sniper|mira-cruel|tiro-certeiro|execucao|overwatch|zona-do-atirador/,I+'skills/targeting/crosshair-scope-sniper-green.webp'],
  [/death-shower|shooting-stars|quick-fire|death-blossom|covering|metralhadora/,I+'skills/ranged/arrows-flying-salvo-blue.webp'],
  [/stunning|tiro-de-advertencia|acerto-debilitante|ruptura/,I+'skills/targeting/target-glowing-yellow.webp'],
  [/buster|laser|beam/,I+'magic/light/beam-rays-red.webp'],
  [/rocket|bazuca|soco-foguete/,I+'weapons/guns/launcher-rocket-bazooka.webp'],
  [/whip|lash|laco|prison|pain-whip|circulo-da-morte|nebula/,I+'commodities/metal/chain-steel.webp'],
  [/hakai|great-impact|galaxy|infinitum|genkotsu|meteor|horai|killer-bowling|ragnaraku|bombardier|explosion/,I+'magic/fire/explosion-fireball-large-red-orange.webp'],
  [/oni|yamantaka|berserker|furia|rage|kamusari/,I+'magic/control/buff-strength-muscle-damage-red.webp'],
  [/death-wink|mahoroba|noryoku/,I+'magic/control/hypnosis-mesmerism-eye.webp'],
  [/ballet|fouette|keri-pointe|kick|mawashigeri|frites|concasse|hachis|beef|ondo|strike|shoot|party-table|anti-manner/,[I+'equipment/feet/boots-armored-steel.webp',I+'equipment/feet/boots-armored-red.webp',I+'equipment/feet/boots-armored-gold.webp',I+'equipment/feet/boots-armored-steel-blue.webp',I+'equipment/feet/boots-armored-banded-steel.webp',I+'skills/movement/feet-bladed-boots-fire.webp',I+'equipment/feet/boots-armored-green.webp']],
  [/tekken|uppercut|punch|overthrow|rotary|tsubushi|karate|ogi|shizurase|nari-kabura/,I+'skills/melee/unarmed-punch-fist-yellow-red.webp'],
  [/sanjuroku/,I+'magic/air/air-burst-spiral-large-blue.webp'],
  [/shishi-sonson/,I+'skills/melee/maneuver-sword-katana-yellow.webp'],
  [/dai-shinkan/,I+'skills/melee/strike-sword-blood-red.webp'],
  [/\bbaki\b/,I+'skills/melee/strike-sword-steel-yellow.webp'],
  [/togen|totsuka|zansetsu|iai|amano-gawa|dohatsu/,I+'skills/melee/strike-sword-slashing-red.webp'],
  [/clear-lance|comando|seiretsu|conselho/,I+'skills/melee/weapons-crossed-swords-black-gray.webp']
];
const TECH_POOLS={
  slashing:[I+'skills/melee/strike-sword-steel-yellow.webp',I+'skills/melee/maneuver-sword-katana-yellow.webp',I+'skills/melee/strike-slashes-orange.webp',I+'skills/melee/blood-slash-foam-red.webp',I+'skills/melee/blade-tips-double-blue.webp'],
  piercing:[I+'skills/melee/blade-tips-triple-steel.webp',I+'skills/melee/blade-tips-double-blue.webp',I+'skills/targeting/crosshair-pointed-orange.webp',I+'skills/ranged/arrows-flying-salvo-blue.webp'],
  bludgeoning:[I+'skills/melee/unarmed-punch-fist-yellow-red.webp',I+'magic/earth/strike-fist-stone-light.webp',I+'magic/fire/flame-burning-fist-strike.webp',I+'weapons/fist/claw-gauntlet-gray.webp',I+'magic/earth/barrier-stone-brown-green.webp'],
  fire:[I+'magic/fire/blast-jet-stream-embers-orange.webp',I+'magic/fire/flame-burning-hand-orange.webp',I+'magic/fire/projectile-fireball-smoke-large-orange.webp'],
  lightning:[I+'magic/lightning/bolt-strike-blue.webp',I+'magic/lightning/orb-ball-purple.webp',I+'magic/lightning/bolt-forked-blue.webp'],
  thunder:[I+'magic/sonic/explosion-shock-wave-teal.webp',I+'magic/sonic/projectile-sound-rings-wave.webp'],
  energy:[I+'magic/light/beam-rays-red.webp',I+'magic/light/projectile-flare-blue.webp',I+'magic/fire/beam-jet-stream-embers.webp'],
  psychic:[I+'magic/control/hypnosis-mesmerism-eye.webp',I+'magic/control/silhouette-hold-beam-blue.webp'],
  true:[I+'magic/light/explosion-star-large-blue-yellow.webp',I+'magic/light/explosion-star-glow-silhouette.webp'],
  none:[I+'magic/defensive/shield-barrier-blue.webp',I+'skills/melee/shield-block-bash-yellow.webp',I+'magic/defensive/shield-barrier-deflect-gold.webp',I+'skills/movement/feet-winged-boots-glowing-yellow.webp',I+'magic/movement/trail-streak-zigzag-yellow.webp']
};
const TECH_REPLACEABLE=new Set([DEFAULTS.technique,DEFAULTS.auxiliary,I+'skills/melee/unarmed-punch-fist-yellow-red.webp','systems/oprpg-native/ui/official/classes/rokushiki.webp']);
export function techniqueArtwork(item){
  if(!['technique','auxiliary'].includes(item?.type)||!(isGenericArtwork(item.img)||TECH_REPLACEABLE.has(item.img)))return null;
  const name=normalize(item.name);
  for(const [rx,icon] of TECH_RULES)if(rx.test(name)){if(!Array.isArray(icon))return icon;let h=0;for(let i=0;i<name.length;i++)h=(h*31+name.charCodeAt(i))>>>0;return icon[h%icon.length];}
  const pool=TECH_POOLS[item.system?.resolution?.damageType]??TECH_POOLS.none;
  let hash=0;for(let i=0;i<name.length;i++)hash=(hash*31+name.charCodeAt(i))>>>0;
  return pool[hash%pool.length];
}
export function contentArtwork(item){return providedArtwork(item)??techniqueArtwork(item)??illustratedItemArtwork(item)??(item?.img&&!isGenericArtwork(item.img)&&!String(item.img).startsWith('icons/skills/trades/')?item.img:catalogArtwork(item??{})??ILLUSTRATIONS[item?.system?.identifier]??featureFallbackArtwork(item)??DEFAULTS[item?.type]??item?.img??'icons/svg/book.svg');}
const toLocalWebp=p=>typeof p==='string'&&/^\/?systems\/oprpg-native\/.+\.png$/i.test(p)?p.replace(/\.png$/i,'.webp'):null;
export function providedArtwork(item){
 const key=[item?.type,item?.system?.identifier,item?.system?.tags?.find(tag=>tag.startsWith('style:'))??''].join('|'),entry=SUPPLIED_ICONS[key];
 return entry&&(isGenericArtwork(item.img)||item.img===entry.previous||item.img===entry.img||item.img===entry.img.replace(/\.webp$/i,'.png'))?entry.img:null;
}
export function providedEffectArtwork(effect){
 if(effect.img&&!effect.img.startsWith('icons/')&&!effect.img.startsWith(ROOT))return null;
 const parent=effect.parent;if(parent?.documentName==='Item')return providedArtwork(parent);
 const rule=effect.flags?.['oprpg-native']?.classAutomation;
 if(rule){const style=['individuality','basic-defense'].includes(rule.style)?'':'style:'+rule.style;for(const type of ['feature','personalization']){const entry=SUPPLIED_ICONS[[type,rule.identifier,style].join('|')];if(entry)return entry.img;}}
 const name=normalize(effect.name),items=[...(parent?.items??[])].filter(item=>providedArtwork(item)&&item.name&&((effect.origin&&effect.origin===item.uuid)||name===normalize(item.name)||name.startsWith(normalize(item.name)+'-'))).sort((a,b)=>b.name.length-a.name.length);
 return items.length?providedArtwork(items[0]):toLocalWebp(effect.img);
}
export async function refreshProvidedArtwork(actors,worldItems=[]){
 let items=0,effects=0;
 const nextItemImg=item=>providedArtwork(item)??techniqueArtwork(item)??illustratedItemArtwork(item)??(['background','training','hakiTalent'].includes(item?.type)&&isGenericArtwork(item.img)?catalogArtwork(item):null)??(item?.type==='feature'&&isGenericArtwork(item.img)?(catalogArtwork(item)??featureFallbackArtwork(item)):null)??toLocalWebp(item?.img);
 const updateItemEffects=async item=>{const changes=[...(item.effects??[])].map(effect=>({_id:effect.id,img:providedEffectArtwork(effect)})).filter(change=>change.img&&change.img!==item.effects.get(change._id).img);if(changes.length){await item.updateEmbeddedDocuments('ActiveEffect',changes);effects+=changes.length;}};
 for(const item of worldItems){const img=nextItemImg(item);if(img&&img!==item.img){await item.update({img});items++;}await updateItemEffects(item);}
 for(const actor of actors){
  const actorImg=toLocalWebp(actor.img);if(actorImg&&actorImg!==actor.img)await actor.update({img:actorImg});
  const itemBatch=[];
  for(const item of actor.items){const img=nextItemImg(item);if(img&&img!==item.img)itemBatch.push({_id:item.id,item,img});await updateItemEffects(item);}
  if(itemBatch.length){
   if(typeof actor.updateEmbeddedDocuments==='function')await actor.updateEmbeddedDocuments('Item',itemBatch.map(({_id,img})=>({_id,img})));
   else for(const entry of itemBatch)await entry.item.update({img:entry.img});
   items+=itemBatch.length;
  }
  const changes=[...actor.effects].map(effect=>({_id:effect.id,img:providedEffectArtwork(effect)})).filter(change=>change.img&&change.img!==actor.effects.get(change._id).img);
  if(changes.length){await actor.updateEmbeddedDocuments('ActiveEffect',changes);effects+=changes.length;}
 }
 return {items,effects};
}
