import {hasIndividuality} from './individuality-rules.mjs';
import {nativePrompt,ROLL_SHORTCUT_HINT} from './dialog-ui.mjs';
import {ATTRIBUTES} from './rules.mjs';
import {professionOperation} from './advanced-operations.mjs';
import {tokenFromSheetSession,hasValidSheetSession} from './chat-auth.mjs';
import {professionPlan} from './profession.mjs';
import {SKILLS} from './engine.mjs';
import {characterPath,PATH_OBJECTIVES,PATH_MEANS} from './paths.mjs';
const esc=value=>foundry.utils.escapeHTML(String(value??''));
const prompt=options=>nativePrompt({...options,classes:['oprpg-native','op-dialog','op-flow'],position:{width:600}});
export async function choosePath(actor){
 if(!actor.isOwner)throw new Error('Sem permissão.');
 const result=await prompt({window:{title:'Caminho do personagem'},content:`<fieldset class="op-choice"><legend>Objetivo e meio</legend><label>Objetivo<select name="objective">${Object.entries(PATH_OBJECTIVES).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label><label>Meio<select name="means">${Object.entries(PATH_MEANS).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label></fieldset>`,ok:{label:'Escolher',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return characterPath(f.objective.value,f.means.value);}}});
 if(result)await actor.update({'system.personal.path':result});
}
export async function chooseProfession(actor,reference=null){
 if(!actor.isOwner)throw new Error('Sem permissão.');
 const {contentPicker,bindSkillDeduplication}=await import('./progression-ui.mjs');
 const {filterAvailableSkillOptions}=await import('./advancement.mjs');
 const {resolveContent,acquireProfession}=await import('./progression-services.mjs');
 reference??=await contentPicker('profession','Escolher profissão');if(!reference)return;
 const source=await resolveContent(reference),existing=[...actor.items].filter(item=>item.type==='profession');
 const initial=actor.type==='character'&&!existing.length;
 const without=source.system.identifier==='sem-profissao',secondInitial=hasIndividuality(actor,'pau-para-toda-obra')&&existing.length===1;
 const count=initial||without?(source.system.profession.initialSkillCount??0):0;
 const rawOptions=(source.system.profession.skillOptions??[]).filter(id=>!without||!['haki','supernatural','luck'].includes(id));
 const filtered=filterAvailableSkillOptions(actor.system,{kind:'skill',count,options:rawOptions});
 const skillOptions=filtered.options.filter(id=>!without||!['haki','supernatural','luck'].includes(id));
 const result=await prompt({window:{title:source.name},render:(_e,app)=>bindSkillDeduplication(app.element,actor.system),validate:result=>professionPlan(actor,source,result.skills,{trainingConfirmed:result.confirmed}),content:`${without?'<p class="op-hint">Sem Profissão impede aprender profissões. Escolha as duas perícias de Foco; Ajudante Perfeito, Parceiro de Treino e Tempo Livre ficam disponíveis na ficha.</p>':' '}<fieldset class="op-choice"><legend>Escolhas da profissão</legend>${filtered.fallbackUsed?'<p class="op-hint">As perícias sugeridas pela profissão já constam na ficha; as demais perícias ainda sem proficiência foram liberadas para escolha.</p>':''}${Array.from({length:count},(_,index)=>`<label>Perícia ${index+1}<select name="skill-${index}" data-op-skill-select="true"><option value="">Selecione</option>${skillOptions.map(id=>`<option value="${esc(id)}">${esc(SKILLS[id]?.label??id)}</option>`).join('')}</select></label>`).join('')}<p class="op-hint">${secondInitial?'Pau-para-Toda-Obra: esta segunda profissão recebe os benefícios iniciais, exceto perícias e ferramentas.':initial?'Profissão inicial: concede as perícias escolhidas e os equipamentos iniciais.':'Somente a profissão inicial concede perícias e equipamentos iniciais.'} As características são adicionadas separadamente com seus efeitos; os demais equipamentos iniciais podem ser conferidos no livro.</p></fieldset>`,ok:{label:'Adquirir profissão',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {skills:Array.from({length:count},(_,index)=>f.namedItem('skill-'+index).value),confirmed:true};}}});
 if(result)return acquireProfession(actor,source,result.skills,{trainingConfirmed:result.confirmed});
}
export async function configureFruit(actor){const {fruitConfiguration}=await import('./fruit-ui.mjs');return fruitConfiguration(actor);}
export async function professionDialog(item,{sheetSession=null}={}){
 const actor=item.actor;if(!actor?.isOwner||item.type!=='profession')throw new Error('Selecione uma profissão da sua ficha.');
 if(item.system.identifier==='sem-profissao'||item.getFlag('oprpg-native','professionReviewed')){actor.sheet.activeTab='professions';return actor.sheet.render({force:true});}
 const targets=[...(game.actors??[])].filter(target=>target.isOwner&&target.type!=='ship');if(!targets.some(target=>target.uuid===actor.uuid))targets.unshift(actor);
 const choice=await prompt({window:{title:item.name+' · característica profissional'},validate:result=>{if(!Number.isInteger(result.cost)||result.cost<0||!Number.isInteger(result.difficulty)||result.difficulty<0)throw new Error('Confira custo e CD.');},content:`<fieldset class="op-choice"><legend>Valores da fonte</legend><label>Atributo<select name="attribute">${Object.entries(ATTRIBUTES).map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label><label>Modo da rolagem<select name="rollMode"><option value="normal" selected>Normal (1d20)</option><option value="advantage">Com Vantagem (2d20 · maior)</option><option value="disadvantage">Com Desvantagem (2d20 · menor)</option></select></label><p class="op-roll-shortcut-hint">${esc(ROLL_SHORTCUT_HINT)}</p><label>Custo predeterminado (฿)<input name="cost" type="number" min="0" value="0"></label><label>CD predeterminada<input name="difficulty" type="number" min="0" value="15"></label><label>Dado de recuperação<select name="die">${[0,4,6,8,10,12].map(value=>`<option value="${value}">${value?'d'+value:'Não recupera recursos'}</option>`).join('')}</select></label><label>Recurso<select name="resource"><option value="vitality">PV</option><option value="power">PP</option></select></label><label>Alvo controlável<select name="target">${targets.map(target=>`<option value="${esc(target.uuid)}">${esc(target.name)}</option>`).join('')}</select></label><p class="op-hint">A graduação aplica o desconto, reduz a CD e aumenta o dado de recuperação. Não altera dados de dano nem custos gerais de compras.</p><label class="op-checkbox"><input name="advantage" type="checkbox"> Usar vantagem de Especialista (3 por descanso longo)</label><label class="op-checkbox"><input name="forceSuccess" type="checkbox"> Usar sucesso de Grão-Mestre apenas se falhar (recupera 1 uso por descanso longo)</label></fieldset>`,ok:{label:'Realizar teste',callback:(_e,_b,app)=>{const f=app.element.querySelector('form').elements;return {attribute:f.attribute.value,rollMode:f.rollMode.value,cost:Number(f.cost.value),difficulty:Number(f.difficulty.value),die:Number(f.die.value),restoration:Number(f.die.value)>0,resource:f.resource.value,target:targets.find(target=>target.uuid===f.target.value),confirmed:true,advantage:f.advantage.checked,forceSuccess:f.forceSuccess.checked};}}});
 if(choice)return professionOperation(item,{...choice,...(hasValidSheetSession(sheetSession)?{sheetToken:tokenFromSheetSession(sheetSession)}:{})});
}
