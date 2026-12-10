import {shipConstruction,SHIP_SIZES,computeShipMaxSpeed} from './naval.mjs';
import {SUBMARINE_STATS} from './ship-crew-rooms.mjs';
export const MASTS={simple:{name:'Simples',cost:160000,days:1,knots:8},compound:{name:'Composto',cost:320000,days:1,knots:12},multiple:{name:'Múltiplo',cost:480000,days:2,knots:16}};
export const MAST_OPTIONS=Object.freeze({none:{name:'Sem mastro',cost:0,days:0,knots:0},...MASTS});
export const ENGINES={none:{name:'Sem motor',cost:0,days:0,knots:0},manual:{name:'Manual',cost:1600000,days:3,knots:4},steam:{name:'Vapor',cost:20000000,days:5,knots:6},combustion:{name:'Combustão',cost:48000000,days:15,knots:8},turbine:{name:'Turbina',cost:100000000,days:20,knots:8},jet:{name:'Propulsão a jato',cost:1200000000,days:45,knots:0}};
export function constructionQuote({size,wood='cedar',mast='simple',mastCount=null,engine='none',fortification='none',kairoseki=false,carpenter=false,submarineEngineer=false,helmsmanHelper=false,vesselType='ship',submerged=false}={}){
  const isSubmarine=vesselType==='submarine';
  if(isSubmarine&&!['small','medium'].includes(size))throw new Error('Submarinos suportam apenas tamanho Pequeno ou Médio.');
  const hull=shipConstruction({size,wood}),index=Object.keys(SHIP_SIZES).indexOf(size),count=mastCount??hull.masts,maximum=SHIP_SIZES[size]?.maxMasts??[1,2,2,3,3][index];
  const validMast=MAST_OPTIONS[mast];
  const minMasts=mast==='none'?0:hull.masts;
  if(!Number.isInteger(count)||count<minMasts||count>maximum||!validMast||!ENGINES[engine]||!['none','steel','tempered'].includes(fortification))throw new Error('Escolha componentes válidos e respeite os limites de mastros.');
  if(!isSubmarine&&!['none','manual'].includes(engine)&&index<2)throw new Error('Este motor exige navio Grande ou maior.');
  const parts=[{name:'Casco',cost:hull.price,days:hull.days}];
  if(mast!=='none'&&count>0)parts.push({name:'Mastros',cost:validMast.cost*count+(isSubmarine?500000*count:0),days:validMast.days*count});
  parts.push({name:'Leme',cost:index<2?25000:55000,days:(index<2?2:5)/24},{name:'Âncora',cost:index<3?600000:900000,days:index<3?3:6});
  if(engine!=='none')parts.push({...ENGINES[engine]});
  if(fortification!=='none')parts.push({name:'Fortificação',cost:hull.fortification*(fortification==='steel'?450000:600000)+900000,days:index<3?15:30});
  if(isSubmarine){
    const subExtra=size==='small'?(fortification==='tempered'?900000:600000):(fortification==='tempered'?1500000:1200000);
    parts.push({name:'Estrutura Submarina e Alta Tecnologia',cost:1000000000+subExtra,days:hull.days});
  }
  if(kairoseki)parts.push({name:'Kairoseki',cost:[100,150,200,300,400][index]*10000000+[1500000,2000000,3000000,3500000,4500000][index],days:hull.days});
  const baseDays=parts.reduce((sum,part)=>sum+part.days,0);
  const speedInfo=computeShipMaxSpeed({vesselType,submerged,size,mast,mastCount:count,engine,carpenterBuilt:carpenter,submarineEngineer});
  const subProfile=isSubmarine?SUBMARINE_STATS[size]?.[fortification==='tempered'?'tempered':'steel']:null;
  const cr=(subProfile?subProfile.cr:(hull.cr+(fortification==='tempered'?2:fortification==='steel'?1:0)))+(kairoseki?1:0)+(carpenter?3:0);
  const hp=subProfile?subProfile.hp:hull.hp;
  return {
    ...hull,
    hp,
    vesselType,
    submerged:Boolean(submerged),
    mast,
    mastCount:count,
    engine,
    parts,
    total:parts.reduce((sum,part)=>sum+part.cost,0),
    sequentialDays:helmsmanHelper?baseDays/2:baseDays,
    grossMaximumKnots:speedInfo.grossMaximum,
    weightDeceleration:speedInfo.weightDeceleration,
    weightLabel:speedInfo.weightLabel,
    maximumKnots:speedInfo.finalMaximum,
    cr,
    physicalResistance:fortification==='tempered'||isSubmarine,
    kairoseki,
    fortification,
    carpenter,
    submarineEngineer,
    helmsmanHelper
  };
}
