import {ATTRIBUTES} from './rules.mjs';
import {SKILLS} from './engine.mjs';
import {nativePrompt,navigationDialog} from './dialog-ui.mjs';
import {confirmConsumeUseDialog,featureUseStatus} from './feature-uses.mjs';
import {combatContext,activationPlan} from './combat-rules.mjs';
import {postItemDescription} from './item-description.mjs';
import {lifecycleOf,timedBoundary} from './lifecycle.mjs';
import {consumeSheetRollToken,sendAuthorizedRollMessage} from './chat-auth.mjs';

const esc=value=>foundry.utils.escapeHTML(String(value??''));
const rule=(id,kind,key='',amount=1,context='')=>({id,kind,key,amount,scale:'fixed',condition:{minimumLevel:1,context,training:'',aboveHalfHP:false,equipped:false}});

export const TRAINING_SPECS=Object.freeze({
  apostador:{
    activation:'other',actionKind:'apostador',
    note:'Antes de saber o resultado de uma Técnica com jogada de ataque, role 1d6: 1-3 falha; 4-6 escolha +1/+2/+3 dados extras ou recuperar 1/2/3 PP.'
  },
  'bom-nadador':{
    activation:'passive',
    rules:[rule('bom-nadador-swim','movement','swimming',15),rule('bom-nadador-breath','saveAdvantage','constitution',1,'Manter respiração')]
  },
  corredor:{
    activation:'other',actionKind:'corredor',
    note:'Alterna entre Corrida de Obstáculos (ignora terreno difícil) e Corrida de Longa Distância (deslocamento base 15 m).'
  },
  desarmador:{
    activation:'action',actionKind:'desarmador',
    note:'Substitui dano corpo a corpo (1/rodada) por desarme: alvo faz Salvaguarda de Destreza CD 18; crítico natural desarma automaticamente.'
  },
  improvisador:{
    activation:'action',actionKind:'improvisador',
    note:'Teste de Sabedoria para improvisar ferramentas ou soluções sem o material apropriado.'
  },
  'jogador-experiente':{
    activation:'passive',
    rules:[rule('jogador-experiente-insight','skillAdvantage','insight',1,'Jogos de azar')]
  },
  ladrao:{
    activation:'action',actionKind:'ladrao',
    rules:[rule('ladrao-sleight','skillAdvantage','sleightOfHand',1,'Furto')],
    note:'Prestidigitação CD 16 (furtar sem ser percebido) ou Percepção CD 14 (localizar guildas/comércio clandestino).'
  },
  'genialidade-inusitada':{activation:'passive',special:true},
  soru:{activation:'passive',grantAuxiliary:'soru'},
  'entusiasta-de-plantas':{
    activation:'passive',
    rules:['history','insight','investigation','perception','sleightOfHand','survival'].map(s=>rule(`planta-${s}`,'skillAdvantage',s,1,'Flora e plantas'))
  },
  'combatente-montado':{
    activation:'other',actionKind:'combatente-montado',
    rules:[rule('montado-ataque','attackBonus','weapon',0,'Montado com vantagem tática')],
    note:'Adestrar montaria (Persuasão CD 12 + ND) e vantagem corpo a corpo montado contra criaturas menores que a montaria.'
  },
  copiador:{
    activation:'other',actionKind:'copiador',
    note:'Após observar uma técnica compatível ao menos 2 vezes, registra a referência copiada para execução com os mesmos requisitos.'
  },
  'controle-corporal':{
    activation:'passive',
    rules:[rule('controle-corporal-restrained','conditionImmunity','restrained',1,'Cabelo/corpo livre')]
  },
  'especialista-em-combate-aereo':{
    activation:'passive',
    rules:[rule('aereo-dex-save','saveAdvantage','dexterity',1,'Em combate aéreo'),rule('aereo-acro','skillAdvantage','acrobatics',1,'Em combate aéreo')]
  },
  estrategista:{
    activation:'other',actionKind:'estrategista',
    note:'Concede +2 em Testes de Atributo e Salvaguardas para aliados seguindo seu plano tático.'
  },
  geppo:{activation:'passive',grantAuxiliary:'geppo'},
  kamie:{activation:'passive',grantAuxiliary:'kamie'},
  'resistencia-a-kairoseki':{
    activation:'passive',
    note:'Ao sofrer condição Enfraquecido por Kairoseki (fora do mar), perde apenas 3 m de deslocamento em vez de metade.'
  },
  tekkai:{activation:'passive',grantAuxiliary:'tekkai'},
  'tecnica-as':{
    activation:'other',actionKind:'tecnica-as',
    note:'Seleciona 1 Técnica de Combate base: vantagem no ataque (ou desvantagem na salvaguarda do alvo) e rola dados de dano 2x ficando com o maior.'
  },
  'algoz-de-usuarios-de-akuma-no-mi':{
    activation:'passive',
    rules:[...Object.keys(ATTRIBUTES).map(a=>rule(`algoz-adv-${a}`,'saveAdvantage',a,1,'Contra Akuma no Mi')),...Object.keys(ATTRIBUTES).map(a=>rule(`algoz-prof-${a}`,'saveProficiency',a,1,'Contra Akuma no Mi'))]
  },
  'arte-do-tempo':{
    activation:'passive',
    rules:[rule('clima-tact-prof','weaponProficiency','Clima-Tact',1),rule('arte-tempo-nature','skillAdvantage','nature',1,'Clima')]
  },
  autoaperfeicoamento:{activation:'passive',special:true},
  'conhecimento-celestial':{
    activation:'passive',
    rules:[rule('dials-prof','weaponProficiency','Dials',1)],
    note:'Identifica qualquer Dial instantaneamente e realiza Absorção Rápida sem precisar preparar a ação com antecedência.'
  },
  'guerreiro-treinado':{
    activation:'other',actionKind:'guerreiro-treinado',
    uses:{value:1,max:1,recovery:'long'},
    note:'PV +3×Proficiência, ataque desarmado mínimo 1d4 e 1/descanso longo maximiza o dano de um ataque comum não crítico.'
  },
  hipnotizador:{
    activation:'action',actionKind:'hipnotizador',
    note:'Calcula CD de transe e aplica teste mental de hipnose no alvo aprovado.'
  },
  'punho-bebado':{
    activation:'passive',
    note:'Enquanto estiver com a condição Bêbado: +2 CR, +1 em ataques comuns e deslocamento não provoca reações.'
  },
  'resistencia-a-kairoseki-superior':{
    activation:'passive',
    note:'Substitui completamente a perda de deslocamento por Kairoseki (0 m de redução fora do mar).'
  },
  bombardeador:{
    activation:'passive',
    rules:[rule('bombardeador-prof','weaponProficiency','Canhão / Bazuca',1)],
    note:'Adiciona Bônus de Proficiência em ataques navais de canhão e bazucas.'
  },
  'combatente-exotico':{
    activation:'passive',
    rules:['Chicote','Mangual','Naginata','Zarabatana'].map(w=>rule(`exotico-${w.toLowerCase()}`,'weaponProficiency',w,1))
  },
  'combatente-versatil':{
    activation:'passive',
    rules:[rule('versatil-firearms','weaponProficiency','Armas de Fogo',1)]
  },
  'arqueiro-treinado':{
    activation:'passive',
    rules:[rule('arqueiro-prof','weaponProficiency','Arco',1)],
    note:'Proficiência com arcos e alcance normal/máximo ampliado para 36/45 m sem desvantagem à longa distância.'
  },
  'espadachim-treinado':{
    activation:'passive',
    rules:[rule('espadachim-tr-prof','weaponProficiency','Armas Cortantes',1)],
    grantTechnique:{identifier:'lamina-voadora',name:'Lâmina Voadora',grade:1,powerCost:2,damageFormula:'2d8',damageType:'slashing',range:'Linha de 9 metros',kind:'attack',description:'Projeta uma lâmina cortante de ar comprimido à distância com sua arma cortante.'}
  },
  'estilingueiro-treinado':{
    activation:'passive',
    rules:[rule('estilingueiro-prof','weaponProficiency','Estilingue',1)]
  },
  gangster:{
    activation:'passive',
    note:'Ignora recarga de escopetas e metralhadoras; amplia cone da escopeta para 4,5 m e metralhadora para 9 m.'
  },
  ceifador:{
    activation:'passive',
    rules:[rule('ceifador-prof','weaponProficiency','Foice',1)],
    note:'Proficiência com foices; crítico natural corpo a corpo Cortante decapita alvos elegíveis.'
  },
  'guerreiro-atroz':{
    activation:'passive',
    rules:[rule('atroz-prof','weaponProficiency','Martelo de Guerra',1)],
    grantTechnique:{identifier:'rompe-montanhas',name:'Rompe Montanhas',grade:2,powerCost:4,damageFormula:'3d10',damageType:'bludgeoning',range:'Cone de 6 metros',kind:'save',saveAttribute:'strength',description:'Impacta o solo ou o oponente com força esmagadora de martelo de guerra em onda de choque.'}
  },
  'lutar-com-machado':{
    activation:'passive',
    rules:[rule('machado-peq-prof','weaponProficiency','Machado Pequeno',1),rule('machado-gr-prof','weaponProficiency','Machado Grande',1)],
    note:'Arremessos com Machado Pequeno causam +1d6 de dano; ataques com Machado Grande permitem golpe bônus.'
  },
  'lanceiro-treinado':{
    activation:'passive',
    rules:[rule('lanceiro-lanca','weaponProficiency','Lança',1),rule('lanceiro-tridente','weaponProficiency','Tridente',1)],
    note:'Permite arremessar lanças e tridentes em 9/15 m com Força/Destreza somando +1 dado Perfurante.'
  },
  'combatente-ardiloso':{
    activation:'passive',
    note:'Adagas, Kunais e Kogatanas ganham margem crítica 18-20 corpo a corpo e ignoram desvantagem no alcance máximo de arremesso.'
  },
  'espadachim-negro':{
    activation:'passive',
    rules:[rule('negro-montante','weaponProficiency','Espada Montante',1),rule('negro-naginata','weaponProficiency','Naginata',1)]
  },
  'pequeno-gigante':{
    activation:'other',actionKind:'pequeno-gigante',
    uses:{value:1,max:1,recovery:'long'},
    note:'Dano comum mínimo 1d12, +2 CR acima de metade dos PV e 1/dia escolhe ter sucesso automático em uma Salvaguarda.'
  },
  'conexao-com-a-natureza':{
    activation:'passive',
    rules:[rule('natureza-survival','skill','survival',2,'Grande vegetação'),rule('natureza-animal','skillAdvantage','persuasion',1,'Adestrar animais')]
  },
  'afinidade-cultural':{activation:'passive',note:'Vantagem em Acrobacia e Salvaguardas de Destreza em altura elevada e -2d6 em dano de queda.'},
  'guerreiro-nato':{
    activation:'reaction',actionKind:'guerreiro-nato',
    rules:[rule('guerreiro-nato-atk','attackBonus','weapon',1)],
    note:'+1 em ataques comuns corpo a corpo (dano mínimo 1d12) e reação ao sofrer >=10 de dano para recuperar 1d6 + CON PV.'
  },
  'resistencia-dos-gigantes':{activation:'passive',special:true},
  'expertise-cultural':{activation:'passive',special:true},
  'iniciada-em-haki-apenas-para-a-variante-da-especie-kuja':{activation:'passive',special:true},
  resiliencia:{
    activation:'passive',
    advancements:[{id:'resiliencia-save',label:'Resiliência: escolher 1 Salvaguarda proficiente',level:1,scope:'style',initialOnly:false,kind:'save',count:1,amount:1,cap:20,allowRepeat:false,options:Object.keys(ATTRIBUTES)}]
  },
  'versatilidade-humana':{
    activation:'passive',
    note:'Adiciona metade do Bônus de Proficiência (arredondado para baixo) à Iniciativa, perícias e testes de atributo sem proficiência.'
  },
  hakka:{
    activation:'reaction',actionKind:'hakka',
    uses:{value:3,max:3,recovery:'long'},
    note:'Reação ao sofrer ataque comum: reduz o dano a 0 e recupera 1 uso de Heat (3/descanso longo).'
  },
  'asas-funcionais':{
    activation:'passive',
    note:'Planar até 15 m e reduzir dano de queda em 2d6.'
  },
  'leao-da-lua':{
    activation:'passive',
    rules:[rule('leao-save-con','saveAdvantage','constitution',1),rule('leao-save-will','saveAdvantage','will',1)],
    note:'Consciência total no Sulong, imunidade a dano Elétrico e vantagem em Salvaguardas de Constituição e Vontade.'
  },
  'furtividade-animal':{
    activation:'passive',
    note:'Impede que oponentes tenham vantagem em Percepção (mesmo com Haki da Observação) para localizar o personagem.'
  }
});

export function hasLearnedTraining(actor,identifier){
  return Boolean([...(actor?.items??[])].some(item=>item.type==='training'&&item.system?.identifier===identifier&&item.system?.training?.state==='learned'));
}

export function trainingItemRules(system){
  const actor=system?.parent;
  if(!actor)return [];
  const rules=[];
  const learned=[...(actor.items??[])].filter(item=>item.type==='training'&&item.system?.training?.state==='learned');
  for(const item of learned){
    const id=item.system?.identifier;
    if(id==='corredor'){
      const mode=actor.getFlag?.('oprpg-native','corredorMode')??'obstaculos';
      if(mode==='longa-distancia')rules.push({...rule('corredor-dist','movement','',15),value:15,source:item.name});
      else rules.push({...rule('corredor-obs','ignoreDifficultTerrain','',1),value:1,source:item.name});
    }
    if(id==='punho-bebado'&&actor.statuses?.has?.('drunk')){
      rules.push({...rule('punho-bebado-cr','defense','',2),value:2,source:`${item.name} (Bêbado)`});
      rules.push({...rule('punho-bebado-atk','attackBonus','weapon',1),value:1,source:`${item.name} (Bêbado)`});
    }
  }
  return rules;
}

export function configureTrainingCatalog(item){
  if(!item||item.type!=='training')return item;
  const spec=TRAINING_SPECS[item.system?.identifier];
  if(!spec)return item;
  const existingRules=item.system?.rules??[];
  const mergedRules=[...existingRules];
  for(const r of spec.rules??[]){
    if(!mergedRules.some(e=>e.id===r.id))mergedRules.push(r);
  }
  const existingAdv=item.system?.advancements??[];
  const mergedAdv=existingAdv.length?existingAdv:(spec.advancements?structuredClone(spec.advancements):[]);
  const uses=item.system?.uses?.max>0?item.system.uses:(spec.uses?structuredClone(spec.uses):undefined);
  const activation=spec.activation&&(item.system?.activity?.activation==='passive'||!item.system?.activity?.activation)?spec.activation:(item.system?.activity?.activation??'passive');
  const resolution=activation!=='passive'?{...(item.system?.resolution??{}),kind:item.system?.resolution?.kind&&item.system.resolution.kind!=='attack'?item.system.resolution.kind:'utility'}:item.system?.resolution;
  return {
    ...item,
    system:{
      ...item.system,
      rulesReviewed:true,
      rules:mergedRules,
      advancements:mergedAdv,
      ...(uses?{uses}:{}),
      ...(resolution?{resolution}:{}),
      activity:{...(item.system?.activity??{}),activation}
    }
  };
}

export function isManagedTrainingFeature(item){
  if(!item||item.type!=='training')return false;
  const spec=TRAINING_SPECS[item.system?.identifier];
  return Boolean(spec&&spec.activation!=='passive'&&spec.actionKind);
}

export async function useTrainingFeature(item,{consumeUse=true,promptConsume=true,promptFn=null,choice=null,sheetToken=null}={}){
  const authorized=consumeSheetRollToken(sheetToken);
  const actor=item?.actor;
  if(!actor?.isOwner)throw new Error('Abra um treinamento pertencente à sua ficha.');
  if(item.system?.training?.state!=='learned')throw new Error('Conclua este treinamento antes de ativá-lo.');
  const id=item.system?.identifier,spec=TRAINING_SPECS[id];
  if(!spec||!spec.actionKind)throw new Error('Este treinamento concede benefícios passivos automáticos.');
  const useStatus=featureUseStatus(item,actor);
  if(promptConsume&&useStatus?.limited){
    const decision=await confirmConsumeUseDialog(item,useStatus,{promptFn});
    if(!decision)return null;
    consumeUse=decision==='consume';
  }
  const {actorCommand,healInside}=await import('./services.mjs');
  const {spendItemUse}=await import('./use-recovery.mjs');
  return actorCommand(actor,async()=>{
    const resources=structuredClone(actor.system.resources??[]);
    const context=combatContext(game.combat,actor);
    const budget=activationPlan(actor.system.combat?.state??{},{context,category:'feature',activation:spec.activation==='passive'?'other':spec.activation});
    const updates={...(context?{'system.combat.state':budget.state}:{})};
    if(consumeUse&&useStatus?.limited)await spendItemUse(item,resources);
    updates['system.resources']=resources;

    let note=spec.note??'',roll=null,extraEffects=[];
    if(id==='corredor'){
      const current=actor.getFlag('oprpg-native','corredorMode')??'obstaculos';
      const next=choice??(current==='obstaculos'?'longa-distancia':'obstaculos');
      updates['flags.oprpg-native.corredorMode']=next;
      note=next==='longa-distancia'?'Corrida de Longa Distância ativada: deslocamento base elevado para 15 m.':'Corrida de Obstáculos ativada: ignora terreno difícil ao se deslocar.';
    }else if(id==='apostador'){
      roll=await new Roll('1d6').evaluate();
      if(roll.total<=3){
        note=`Apostador rolou ${roll.total} (1–3): a Técnica falha em acertar o alvo.`;
      }else{
        const diceGain=roll.total-3;
        const pick=choice??await navigationDialog(`Apostador · Resultado ${roll.total}`,[{id:'dice',name:`+${diceGain} dado(s) extra(s) de dano na Técnica`},{id:'pp',name:`Recuperar ${diceGain} PP agora`}],`<p>Escolha o benefício do d6 (${roll.total}):</p>`);
        if(pick==='pp'){
          updates['system.power.value']=Math.min(actor.system.power.max,actor.system.power.value+diceGain);
          note=`Apostador rolou ${roll.total}: recuperou ${diceGain} PP.`;
        }else{
          extraEffects.push({name:`Apostador (+${diceGain} dados)`,img:item.img,system:{changes:[]},flags:{'oprpg-native':{trainingEffect:'apostador',extraDice:diceGain}}});
          note=`Apostador rolou ${roll.total}: +${diceGain} dado(s) de dano extra aplicado(s).`;
        }
      }
    }else if(id==='estrategista'){
      const existing=actor.effects.filter(e=>e.flags?.['oprpg-native']?.trainingEffect==='estrategista');
      if(existing.length){
        await actor.deleteEmbeddedDocuments('ActiveEffect',existing.map(e=>e.id));
        note='Plano do Estrategista encerrado.';
      }else{
        const rules=[...Object.keys(ATTRIBUTES).map(a=>rule(`strat-atk-${a}`,'attributeBonus',a,2)),...Object.keys(ATTRIBUTES).map(a=>rule(`strat-sav-${a}`,'saveBonus',a,2))];
        extraEffects.push({name:'Plano do Estrategista (+2 Testes e Salvaguardas)',img:item.img,system:{changes:[]},flags:{'oprpg-native':{trainingEffect:'estrategista',classAutomation:{version:1,style:'training',identifier:id,parameters:[],rules}}}});
        note='Plano do Estrategista ativo: +2 em todos os Testes de Atributo e Salvaguardas.';
      }
    }else if(id==='tecnica-as'){
      const techs=actor.items.filter(i=>i.type==='technique');
      if(!techs.length)throw new Error('Adicione ao menos uma Técnica de Combate à ficha.');
      let techId=choice;
      if(!techId){
        techId=await nativePrompt({classes:['oprpg-native','op-dialog','op-flow'],window:{title:'Técnica Ás'},content:`<label>Escolha sua Técnica Ás<select name="tech">${techs.map(t=>`<option value="${esc(t.id)}" ${actor.getFlag('oprpg-native','tecnicaAsId')===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label>`,ok:{label:'Definir Técnica Ás',callback:(_e,_b,app)=>app.element.querySelector('[name="tech"]').value}});
      }
      if(!techId)return null;
      updates['flags.oprpg-native.tecnicaAsId']=techId;
      const chosen=techs.find(t=>t.id===techId);
      note=`Técnica Ás definida: ${chosen?.name??techId} (vantagem no ataque ou desvantagem na salvaguarda; dano 2x escolhendo o maior).`;
    }else if(id==='guerreiro-treinado'){
      const eId=foundry.utils.randomID();
      const life=lifecycleOf(actor);if(context){life.timers=[...(life.timers??[]),{...(timedBoundary(game.combat,actor,{point:'end'})),effectId:eId}];updates['flags.oprpg-native.lifecycle']=life;}
      extraEffects.push({_id:eId,name:'Guerreiro Treinado · Dano Máximo',img:item.img,system:{changes:[]},flags:{'oprpg-native':{trainingEffect:'guerreiro-treinado',maximizeAttackDamage:true}}});
      note='Próximo ataque comum não crítico causará dano máximo.';
    }else if(id==='pequeno-gigante'){
      note='Pequeno Gigante ativado: sucesso automático garantido na Salvaguarda escolhida.';
    }else if(id==='hakka'){
      const heatRow=resources.find(r=>/heat/i.test(r.id)||/heat/i.test(r.name));
      if(heatRow&&heatRow.value<heatRow.max){heatRow.value++;note='Hakka ativado: impacto comum reduzido a 0 e 1 uso de Heat recuperado.';}
      else note='Hakka ativado: dano do ataque comum reduzido a 0 (requer ataque comum válido).';
    }else if(id==='guerreiro-nato'){
      const conMod=actor.system.attributes?.constitution?.modifier??0;
      roll=await new Roll(`1d6 + ${conMod}`).evaluate();
      await healInside(actor,Math.max(0,roll.total));
      note=`Guerreiro Nato (reação ao sofrer ≥10 de dano): recuperou ${roll.total} PV.`;
    }else if(id==='ladrao'){
      const mode=choice??await navigationDialog('Ladrão',[{id:'pickpocket',name:'Furto discreto · Prestidigitação (CD 16)'},{id:'guild',name:'Localizar reduto de ladrões · Percepção (CD 14)'}]);
      const skill=mode==='guild'?'perception':'sleightOfHand',dc=mode==='guild'?14:16,adv=skill==='sleightOfHand';
      roll=await new Roll(`${adv?'2d20kh':'1d20'} + ${actor.system.skills?.[skill]?.total??0}`).evaluate();
      note=`${SKILLS[skill].label}: ${roll.total} vs CD ${dc} (${roll.total>=dc?'Sucesso':'Falha'}).`;
    }else if(id==='improvisador'){
      const mod=actor.system.attributes?.wisdom?.modifier??0;
      roll=await new Roll(`1d20 + ${mod}`).evaluate();
      note=`Teste de Sabedoria para improvisação: ${roll.total}.`;
    }else if(id==='hipnotizador'){
      const mod=Math.max(actor.system.attributes?.wisdom?.modifier??0,actor.system.attributes?.presence?.modifier??0);
      const dc=8+mod+(actor.system.proficiency?.bonus??2);
      note=`Hipnotizador: alvo deve realizar Salvaguarda de Sabedoria/Vontade CD ${dc} contra transe hipnótico.`;
    }

    await actor.update(updates);
    if(extraEffects.length)await actor.createEmbeddedDocuments('ActiveEffect',extraEffects,{keepId:true});
    if(roll)try{
      if(authorized)await sendAuthorizedRollMessage(roll,{speaker:ChatMessage.getSpeaker({actor}),flavor:item.name,flags:{'oprpg-native':{itemUUID:item.uuid,rollCard:{category:'feature',title:item.name,itemUUID:item.uuid,actorName:actor.name,actorImg:actor.img,descriptionHTML:item.system?.description??'',sourceNotes:note?[note]:[]}}}},{rollMode:game.settings.get('core','rollMode')});
      else await roll.toMessage({speaker:ChatMessage.getSpeaker({actor}),flavor:item.name},{rollMode:game.settings.get('core','rollMode')});
    }catch{}
    try{await postItemDescription(item,{note});}catch{}
    return {used:true,note,roll,consumed:consumeUse};
  });
}

const HUMAN_TRAINING_IDS=new Set(['resiliencia','versatilidade-humana']);
export async function synchronizeTrainingSpecies(actors=[],worldItems=[]){
  const needsHumanFix=item=>item?.type==='training'&&item.system?.origin!=='homebrew'&&HUMAN_TRAINING_IDS.has(item.system?.identifier)&&Array.isArray(item.system?.training?.species)&&item.system.training.species.length===1&&item.system.training.species[0]==='povo-do-mar';
  for(const item of worldItems??[])if(needsHumanFix(item))await item.update({'system.training.species':['humanos']});
  for(const actor of actors??[]){
    const updates=[...(actor?.items??[])].filter(needsHumanFix).map(item=>({_id:item.id,'system.training.species':['humanos']}));
    if(updates.length)await actor.updateEmbeddedDocuments('Item',updates);
  }
}
