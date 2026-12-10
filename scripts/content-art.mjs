// Local artwork registry. Never replace a custom portrait with a catalog default.
import {SUPPLIED_ICONS} from './supplied-icons.mjs';
const ROOT='systems/oprpg-native/';
const ART={
  'black-leg':'ui/official/classes/black-leg.webp',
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
  "guerrilheiro": "ui/official/classes/guerrilheiro.webp",
  "lutador": "ui/official/classes/lutador.webp",
  "ninja": "ui/official/classes/ninja.webp",
  "okama-kenpo": "ui/official/classes/okama.webp",
  "rokushiki": "ui/official/classes/rokushiki.webp",
  "samurai": "ui/official/classes/samurai.webp"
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
 'adaga-kunai':'icons/weapons/thrown/dagger-simple.webp',
 'daito-katana':'icons/weapons/swords/sword-katana.webp',
 'espada-montante':'icons/weapons/swords/greatsword-crossguard-steel.webp',
 'death-blossom':'icons/skills/ranged/projectile-explosion-black-orange.webp',
 'covering':'icons/skills/ranged/rifle-scoped-firing-yellow-green.webp',
 'quick-fire':'icons/skills/ranged/bullets-triple-ball-orange.webp'
};
const PROFESSIONS={adestrador:'farming-picking-basket-fruit-green',arqueologo:'academics-study-archaeology-bones',botanico:'farming-plant-seedling-gray','cacador-de-recompensas':'profession-sailing-pirate',carpinteiro:'construction-carpentry-hammer',cientista:'helix-green',contrabandista:'security-lockpicking-chest-blue',cozinheiro:'baking-bread-rolls-green',engenheiro:'electronics-tech-circuit-blue',espiao:'security-locksmith-key-gray',farmaceutico:'helix-green',ferreiro:'smithing-anvil-brown',informante:'academics-investigation-study-blue',inventor:'electronics-tech-circuit-blue',jornalista:'academics-scribe-quill-gray',medico:'academics-study-reading-book',musico:'music-notes-sound-blue',navegador:'academics-astronomy-navigation-blue',psiquiatra:'academics-investigation-puzzles',timoneiro:'profession-sailing-ship'};
for(const [id,file]of Object.entries(PROFESSIONS))ILLUSTRATIONS[id]=`icons/skills/trades/${file}.webp`;
const DEFAULTS={profession:'icons/skills/trades/academics-book-study-purple.webp',weapon:'icons/weapons/swords/sword-katana.webp',equipment:'icons/containers/bags/case-simple-brown.webp',technique:'icons/skills/melee/weapons-crossed-swords-purple.webp',auxiliary:'icons/skills/melee/swords-parry-block-blue.webp'};
export function contentArtwork(item){return providedArtwork(item)??(item?.img&&!GENERIC.has(item.img)?item.img:catalogArtwork(item??{})??ILLUSTRATIONS[item?.system?.identifier]??DEFAULTS[item?.type]??item?.img??'icons/svg/book.svg');}
export function isGenericArtwork(img){return !img||GENERIC.has(img);}
export function providedArtwork(item){
 const key=[item?.type,item?.system?.identifier,item?.system?.tags?.find(tag=>tag.startsWith('style:'))??''].join('|'),entry=SUPPLIED_ICONS[key];
 return entry&&(isGenericArtwork(item.img)||item.img===entry.previous||item.img===entry.img)?entry.img:null;
}
export function providedEffectArtwork(effect){
 if(effect.img&&!effect.img.startsWith('icons/')&&!effect.img.startsWith(ROOT))return null;
 const parent=effect.parent;if(parent?.documentName==='Item')return providedArtwork(parent);
 const rule=effect.flags?.['oprpg-native']?.classAutomation;
 if(rule){const style=['individuality','basic-defense'].includes(rule.style)?'':'style:'+rule.style;for(const type of ['feature','personalization']){const entry=SUPPLIED_ICONS[[type,rule.identifier,style].join('|')];if(entry)return entry.img;}}
 const name=normalize(effect.name),items=[...(parent?.items??[])].filter(item=>providedArtwork(item)&&item.name&&((effect.origin&&effect.origin===item.uuid)||name===normalize(item.name)||name.startsWith(normalize(item.name)+'-'))).sort((a,b)=>b.name.length-a.name.length);
 return items.length?providedArtwork(items[0]):null;
}
export async function refreshProvidedArtwork(actors,worldItems=[]){
 let items=0,effects=0;
 const updateItem=async item=>{const img=providedArtwork(item);if(img&&img!==item.img){await item.update({img});items++;}const changes=[...(item.effects??[])].map(effect=>({_id:effect.id,img:providedEffectArtwork(effect)})).filter(change=>change.img&&change.img!==item.effects.get(change._id).img);if(changes.length){await item.updateEmbeddedDocuments('ActiveEffect',changes);effects+=changes.length;}};
 for(const item of worldItems)await updateItem(item);
 for(const actor of actors){for(const item of actor.items)await updateItem(item);const changes=[...actor.effects].map(effect=>({_id:effect.id,img:providedEffectArtwork(effect)})).filter(change=>change.img&&change.img!==actor.effects.get(change._id).img);if(changes.length){await actor.updateEmbeddedDocuments('ActiveEffect',changes);effects+=changes.length;}}
 return {items,effects};
}
