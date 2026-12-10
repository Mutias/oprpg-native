import {CATALOG} from './catalog.mjs';
export function canEditTableContent(item){return Boolean(globalThis.game?.user?.isGM&&!item.parent&&item.system.origin==='homebrew');}
export function validateTableIdentifier(item){
 const id=item.system?.identifier;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id??'')||CATALOG.some(entry=>entry.type===item.type&&entry.system.identifier===id))throw new Error('Use um identificador próprio e diferente do catálogo, como estilo-personalizado-da-mesa.');
}
export function approvedTableContent(item){
 if(!item||item.parent||item.system?.origin!=='homebrew'||item.getFlag?.('oprpg-native','tableApproved')!==true)return false;
 try{validateTableIdentifier(item);return true;}catch{return false;}
}
export function tableContentSource(item){
 const uuid=item.getFlag?.('oprpg-native','tableSource');
 if(typeof uuid!=='string'||!/^Item\.[^.]+$/.test(uuid))return null;
 const source=game.items.get(uuid.slice(5));
 return approvedTableContent(source)&&source.testUserPermission(game.user,'OBSERVER')&&source.type===item.type&&source.system.identifier===item.system.identifier?source:null;
}
