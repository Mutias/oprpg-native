import {bookDescription} from './book-descriptions.mjs';
import {CATEGORIES} from './rules.mjs';
import {masteryDescriptionHTML} from './mastery-description.mjs';
import {classDescriptionHTML} from './class-description.mjs';
const readingSentences=new Intl.Segmenter('pt-BR',{granularity:'sentence'});
const readableCache=new Map();
const esc=value=>foundry.utils.escapeHTML(String(value??''));

export function readableDescriptionHTML(html){
 const key=String(html??'');
 if(readableCache.has(key))return readableCache.get(key);
 const document=new DOMParser().parseFromString(key,'text/html');let changed=false;
 const candidates=[...document.querySelectorAll('p,.op-book-text')];
 if(!document.body.children.length)candidates.push(document.body);
 for(const node of candidates){
  if(node.children.length||node.textContent.length<450)continue;
  const chunks=[];let paragraph='';
  for(const {segment} of readingSentences.segment(node.textContent)){
   paragraph+=segment;
   if(paragraph.length>=320){chunks.push(paragraph.trim());paragraph='';}
  }
  if(paragraph.trim())chunks.push(paragraph.trim());if(chunks.length<2)continue;
  const paragraphs=chunks.map((text,index)=>{const p=node.tagName==='P'?node.cloneNode(false):document.createElement('p');if(index)p.removeAttribute('id');p.textContent=text;return p;});
  if(node.tagName==='P')node.replaceWith(...paragraphs);else node.replaceChildren(...paragraphs);
  changed=true;
 }
 for(const node of document.querySelectorAll('p')){
  if(node.children.length)continue;
  const label=node.textContent.match(/^(\s*(?:\d+[º°]\s+[Nn]ível|[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\p{L}\dº°() /–-]{1,48}):)\s+/u);
  if(label){const strong=document.createElement('strong');strong.textContent=label[1];node.replaceChildren(strong,document.createTextNode(node.textContent.slice(label[1].length)));changed=true;}
 }
 for(const node of document.querySelectorAll('li'))if(!node.textContent.trim()&&!node.children.length){node.remove();changed=true;}
 const out=changed?document.body.innerHTML:html;
 if(readableCache.size>=400)readableCache.clear();
 readableCache.set(key,out);
 return out;
}
export function itemDescription(item){return readableDescriptionHTML(rawItemDescription(item));}
function rawItemDescription(item){
 const stored=String(item.system.description??'');
 const classRule=classDescriptionHTML(item);if(classRule)return classRule;
 if(item.flags?.['oprpg-native']?.masteryReviewed&&item.flags['oprpg-native'].mastery){
  const body=new DOMParser().parseFromString(stored,'text/html').body;
  if(!body.children.length||body.children.length===1&&body.firstElementChild.tagName==='P'&&!body.firstElementChild.children.length)return masteryDescriptionHTML(body.textContent);
 }
 if(item.type==='hakiTalent'){
  const outdated=item.system.origin==='official'&&/Consultar os efeitos|op-rule-summary|op-rule-full|HAKI DA OBSERVAÇÃO|HAKI DO REI|CAPÍTULO \d+/i.test(stored);
  if(outdated||!stored.trim()){
   const book=bookDescription(item);
   if(book?.fullDescriptionHTML)return book.fullDescriptionHTML;
  }
  if(stored.includes('op-rule-summary')){
   const document=new DOMParser().parseFromString(stored,'text/html');
   return document.querySelector('.op-rule-full .op-rule-body')?.outerHTML??bookDescription(item)?.fullDescriptionHTML??stored;
  }
  return stored;
 }
 if(item.flags?.['oprpg-native']?.professionReviewed)return stored;
 const generated=!stored||item.system.origin==='official'&&/^(?:Consultar|Perícias iniciais e graduação configuradas|Escolha registrada na progressão|<div class="op-book-text">|<section class="op-rule-summary")/i.test(stored);
 if(!generated)return stored;
 const book=bookDescription(item);
 if(book?.fullDescriptionHTML)return book.fullDescriptionHTML;
 const description=String(book?.description??stored);
 const document=new DOMParser().parseFromString(description,'text/html');
 return document.querySelector('.op-rule-full .op-rule-body')?.outerHTML??description;
}
export async function enrichedItemDescription(item,{secrets=item.isOwner}={}){
 const description=itemDescription(item);
 const safe=foundry.utils.cleanHTML?foundry.utils.cleanHTML(description):esc(description).replaceAll('\n','<br>');
 const editor=foundry.applications.ux?.TextEditor?.implementation;
 return editor?editor.enrichHTML(safe,{secrets,relativeTo:item}):safe;
}
export async function postItemDescription(item,{note=''}={}){
 if(!item?.actor?.isOwner||!item.testUserPermission(game.user,'OBSERVER'))throw new Error('Selecione um item de uma ficha sob seu controle.');
 const description=await enrichedItemDescription(item,{secrets:false});
 const data={speaker:ChatMessage.getSpeaker({actor:item.actor}),content:`<article class="op-info-chat"><header><img src="${esc(item.img)}" alt=""><div><h3>${esc(item.name)}</h3><small>${esc(CATEGORIES[item.type])}</small></div></header><div class="op-info-description">${note?`<p class="op-info-use">${esc(note)}</p>`:''}${description||'<p>Este item ainda não possui descrição.</p>'}${item.system.source?`<p class="op-info-source">${esc(item.system.source)}</p>`:''}</div></article>`};
 ChatMessage.applyMode(data);return ChatMessage.create(data);
}
