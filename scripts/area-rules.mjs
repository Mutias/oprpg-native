import {hakiEnabled} from './haki-rules.mjs';
import {atiradorLevel} from './atirador-rules.mjs';
import {aventureiroLevel} from './aventureiro-rules.mjs';
export const AREA_SHAPES={auto:'Pelo alcance escrito',none:'Sem área',circle:'Esfera / cilindro',cone:'Cone',line:'Linha',emanation:'Emanação'};
export function areaPlan(activity){
 const configured=activity?.area??{},range=activity?.range??'';
 const shape=configured.shape&&configured.shape!=='auto'?configured.shape:/cone/i.test(range)?'cone':/linha/i.test(range)?'line':/emana[çc][aã]o/i.test(range)?'emanation':/esfera|cilindro|raio/i.test(range)?'circle':'none';
 if(shape==='none')return null;
 const measures=[...range.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:metros?|m\b)/gi)].map(match=>Number(match[1].replace(',','.')));
 const radius=range.match(/(\d+(?:[.,]\d+)?)\s*(?:metros?|m\b)\s*(?:de\s+)?raio/i)??range.match(/(?:esfera|cilindro)[^0-9]{0,20}(\d+(?:[.,]\d+)?)\s*(?:metros?|m\b)/i);
 const distance=Number(configured.distance)||(shape==='circle'&&radius?Number(radius[1].replace(',','.')):measures[0])||0,width=Number(configured.width)||(/largura/i.test(range)?measures[1]??0:0);
 if(!Object.hasOwn(AREA_SHAPES,shape)||![distance,width].every(value=>Number.isFinite(value)&&value>=0))throw new Error('Medidas da área inválidas.');
 return {shape,distance,width,ready:distance>0&&(shape!=='line'||width>0)};
}
export function nativeAreaShape(plan,pixels,token=null){
 if(!plan?.ready||!Number.isFinite(pixels)||pixels<=0)throw new Error('Configure as medidas da área na atividade.');
 const radius=plan.distance*pixels;
 if(plan.shape==='cone')return {type:'cone',x:0,y:0,radius,angle:2*Math.atan(.5)*180/Math.PI,curvature:'flat'};
 if(plan.shape==='line')return {type:'line',x:0,y:0,length:radius,width:plan.width*pixels};
 if(plan.shape==='emanation'&&!token)throw new Error('A emanação precisa de um token de origem na cena.');
 if(plan.shape==='emanation'&&token)return {type:'emanation',base:{type:'token',x:0,y:0,width:token.width,height:token.height,shape:token.shape},radius};
 return {type:'circle',x:0,y:0,radius};
}
export function tokenEntirelyInside(region,token){
 if(token.level&&region.restriction.enabled&&!region.levels.has(token.level))return false;
 const shape=new foundry.data.TokenShapeData({x:token.x,y:token.y,width:token.width,height:token.height,shape:token.shape},{parent:region});
 const clipper=new ClipperLib.Clipper(),outside=[];
 clipper.AddPaths(shape.clipperPaths,ClipperLib.PolyType.ptSubject,true);
 clipper.AddPaths(region.polygonTree.clipperPaths,ClipperLib.PolyType.ptClip,true);
 clipper.Execute(ClipperLib.ClipType.ctDifference,outside,ClipperLib.PolyFillType.pftEvenOdd,ClipperLib.PolyFillType.pftEvenOdd);
 return shape.area>0&&outside.length===0;
}
export function areaTokens(region,{surgicalControl=false}={}){
 return region.parent.tokens.filter(token=>token.actor&&token.actor.type!=='ship'&&(!surgicalControl||token.disposition===CONST.TOKEN_DISPOSITIONS.HOSTILE)&&tokenEntirelyInside(region,token));
}
export function areaEvasionActive(actor){return actor.getFlag('oprpg-native','areaEvasion')??(hakiEnabled(actor,'antevisao-sobrenatural')||atiradorLevel(actor.system)>=8);}
export function saveDamageFactor(actor,attribute,onSave,success,{ignoreEvasion=false}={}){
 if(!ignoreEvasion&&(attribute==='strength'||attribute==='dexterity')&&aventureiroLevel(actor?.system)>=11)return 0;
 if(!ignoreEvasion&&attribute==='dexterity'&&onSave==='half'&&areaEvasionActive(actor))return success?0:.5;
 return success?(onSave==='half'?.5:0):1;
}
