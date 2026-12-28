// Regras de consulta e modos de uso do Jogador 2.1, pp.231–242.
import {masteryEffect,masteryParameter} from './mastery-rules.mjs';
export const REVIEW={
 'ataque-infuso':{effects:'Ignorar Intangibilidade e proteções sobrenaturais aplicáveis; formas de ataque comuns escolhidas e salvas.'},
 'endurecimento-defensivo':{effects:'Reserva máxima 20/40/60; 80 com Armadura Suprema avançada. Resistências pertencem somente ao escudo.'},
 'endurecimento-ofensivo':{effects:'Dano comum adicional +1 / 1d4 / 1d6, com tipo herdado do ataque e interação com Corpo Armadurado e Maestria.'},
 'chama-do-armamento':{effects:'Conversão do adicional para Fogo; piso de metade do máximo da técnica; dados por grau limitados ao máximo.'},
 'emissao-defensiva':{effects:'Barreira para anular o dano; alternativa avançada repele o ataque antes da execução.'},
 'escudo-de-vontade':{effects:'Salvaguarda de Vontade CD 21/17; forma avançada reduz pela metade o dano de técnica de fruta na reação.'},
 'emissao-ofensiva':{effects:'Alcance corpo a corpo +1,5 m; maximização do dano próprio e Endurecimento Ofensivo em 18–19 / 16–19 / 14–19 não críticos.'},
 'corpo-armadurado':{effects:'+2 em todas as salvaguardas. Dominada: escudo resiste aos demais tipos exceto Verdadeiro. Avançada: dado ofensivo sobe um passo.'},
 'destruicao-interna':{effects:'Converter dano físico aplicável para Verdadeiro.'},
 'armadura-suprema':{effects:'Retaliação de 1d10 Contundente; imunidade a crítico comum na dominada; escudo de 80 e +40 PV máximos na avançada.'},
 'defesa-suprema':{effects:'Preservar resistências/imunidades contra anulação, exceto Verdadeiro; duração até o próprio próximo turno na dominada.'},
 'perceber-emocoes':{effects:'Vantagem de Presença com amigáveis e depois neutros.'},
 'antecipacao':{effects:'Disponibilizar decisão posterior ao resultado; preservar o direito de recuperar reação sem efeito na avançada.'},
 'antevisao':{effects:'CR +1/+2/+3 com concentração ou +2/+3/+4 como reação até o próprio próximo turno.'},
 'previsao':{effects:'Acerto comum e de técnica +1/+2/+3.'},
 'perceber-presenca':{effects:'Percepção às cegas 6/12 m; alcance opcional repetido apenas se autorizado.'},
 'clarividencia':{effects:'Custo pela metade arredondado para cima em técnica de ataque sem qualquer efeito.'},
 'passo-antecipado':{effects:'Ignorar um ataque comum provocado pelo deslocamento por rodada.'},
 'antevisao-sobrenatural':{effects:'Salvaguarda de Destreza para metade: zero ao passar, metade ao falhar.'},
 'previsao-sobrenatural':{effects:'Até cinco dados extraordinários para dano/cura, sem ultrapassar o máximo da técnica.'},
 'perceber-desafio':{effects:'Alcance 6 m e referência de nível de ameaça.'},
 'vidente':{effects:'Substituição do d20 preserva modificadores e demais dados.'},
 'perceber-o-futuro':{effects:'Duração da visão: 30 segundos / 2 minutos / 10 minutos.'},
 'premonicao':{effects:'Imunidade a Surpreso; prioridade de iniciativa.'},
 'ver-o-futuro':{effects:'Converter falha em salvaguarda ou ataque comum em sucesso.'},
 'antecipar-movimentos':{effects:'Deslocamento do alvo zero até o início do próximo turno dele.'},
 'antevisao-especial':{effects:'Ataque comum de criatura sem Observação com desvantagem; salvaguarda de Destreza com vantagem na dominada.'},
 'impeto-antecipado':{effects:'Ataque comum adicional contra o alvo da técnica de dano direto.'},
 'previsao-especial':{effects:'Ignorar reações provocadas pelo ataque comum; alvo sem reação até o início do próximo turno dele.'},
 'antevisao-profetica':{effects:'Uma segunda característica/técnica de reação sem dano e diferente da primeira.'},
 'previsao-profetica':{effects:'Uma segunda característica/técnica de ação bônus sem dano e diferente da primeira.'},
 rei:{effects:'+2 Vontade com limite mínimo 26; vantagem contra animais comuns.'},
 'autoridade-do-rei':{effects:'CD 8 + Proficiência + Vontade, alcance 18 m e condição de medo/desmaio.'},
 'superacao-majestosa':{effects:'Recuperar um uso da característica escolhida.'},
 'imposicao-do-rei':{effects:'ND máximo 2/4/6 para colapso após acerto elegível.'},
 'vontade-do-rei':{effects:'Recuperação total de PV e metade dos PP; paralisia de uma hora e cinco níveis de exaustão após dois minutos.'},
 'soberania-do-rei':{effects:'Aura de 15/30/60 m; medo/desmaio e custo de deslocamento duplicado para suscetíveis que passaram na salvaguarda.'},
 'presenca-esmagadora':{effects:'2d6 Psíquico em hostis sem Rei no início do turno a 3 m; dados extras por ND na avançada.'},
 'armamento-do-rei':{effects:'Crítico automático comum com dados maximizados; bloqueio de recuperação de PV na dominada e condições que não encerram antes na avançada.'},
 'emissao-de-autoridade':{effects:'Alcance 120 m; salvaguarda Vontade CD 18. Sucesso: desvantagem escolhida. Falha: movimento zero e só uma opção de ação no turno seguinte.'}
};
const ranks=(values,rank)=>Array.isArray(values)?values[Math.min(rank,values.length)-1]:values;
export function controlsFor(talent,rank,{armored=false,supreme=false}={}){
 const id=talent.system?.identifier??talent.id,r=Math.min(rank,talent.system?.hakiTalent?.maxRank??talent.maxRank??3),row=(key,label,extra={})=>({key,id,label,rank:r,kind:'reference',pp:0,uses:0,action:'',...extra});
 const toggle=(key,label,extra={})=>row(key,label,{kind:'toggle',...extra});
 const limited=(key,label,uses,action='',pp=0,recovery='long',extra={})=>row(key,label,{kind:'use',uses,action,pp,recovery,...extra});
 if(id==='ataque-infuso')return [row(id,'Ataque Infuso · formas',{kind:'use',detail:`Técnicas físicas · comuns em ${r} forma(s)`})];
 if(id==='endurecimento-defensivo')return [toggle(id,talent.name,{detail:`${supreme?80:r*20} PE · resistência do escudo`})];
 if(id==='endurecimento-ofensivo')return [toggle(id,talent.name,{detail:`+${ranks(armored?['1d4','1d6','1d8']:['1','1d4','1d6'],r)} de dano comum`})];
 if(id==='chama-do-armamento')return [toggle(id,talent.name,{detail:r===1?'Converter adicional para Fogo':r===2?'Piso de metade do máximo · conversão para Fogo':'Dados por grau · limitados ao máximo'})];
 if(id==='emissao-ofensiva')return [toggle(id,talent.name,{detail:`+1,5 m · maximiza em ${ranks(['18–19','16–19','14–19'],r)} sem crítico`})];
 if(id==='imposicao-do-rei')return [toggle(id,talent.name,{detail:'Colapso opcional ao acertar alvo suscetível · ND até '+(2*r)})];
 if(id==='destruicao-interna')return [toggle(id,talent.name,{detail:'Converter dano físico para Verdadeiro'})];
 if(id==='emissao-defensiva')return [limited(id,talent.name,1,'Reação',0,r>=2?'shortOrLong':'long',{detail:r>=3?'Barreira ou repelir ataque':'Anular dano · cone de 6 m'})];
 if(id==='corpo-armadurado')return [toggle(id,talent.name,{uses:1,action:'Ação bônus',recovery:'long',duration:60,detail:'+2 salvaguardas · 1 minuto'})];
 if(id==='defesa-suprema')return [limited(id,talent.name,0,'Reação',r===1?2:0,undefined,{detail:r>=2?'Preservar resistências até o próximo turno':'Preservar resistências neste dano'})];
 if(id==='escudo-de-vontade')return [row(id,talent.name,{kind:'use',action:'Ação',detail:`Salvaguarda VON · CD ${r===1?21:17}`}),...(r>=3?[row(id+':reducao','Escudo de Vontade · reduzir dano',{kind:'use',action:'Reação',detail:'Metade do dano de uma técnica de fruta'})]:[]),...(r>=2?[row(id+':rapido','Escudo de Vontade · rápido',{kind:'use',action:'Ação bônus ou reação',pp:2,detail:'VON CD 17 · desfazer efeito de fruta'})]:[])];
 if(id==='perceber-emocoes')return [r>=2?toggle(id,talent.name,{detail:r>=3?'Vantagem em Presença (amigáveis e neutros)':'Vantagem em Presença (amigáveis)'}):row(id,talent.name,{detail:'Identificar disposição hostil, neutra ou amigável · 6 m'})];
 if(id==='antecipacao')return [row(id,talent.name,{detail:r>=2?'Declarar após resultado · perguntar dano exato':'Declarar após resultado sem desperdiçar recurso'}),...(r>=3?[row(id+':recuperar','Antecipação · recuperar reação',{kind:'use',detail:'Restaura reação usada sem efeito neste turno'})]:[])];
 if(id==='passo-antecipado')return [row(id,talent.name,{kind:'use',detail:'Ignorar 1 ataque de oportunidade nesta rodada'})];
 if(id==='antevisao')return [toggle(id+':concentracao','Antevisão · concentração',{action:'Ação bônus',concentration:true,detail:`+${r} CR · enquanto concentrado`}),toggle(id+':reacao','Antevisão · reação',{action:'Reação',detail:`+${r+1} CR · até o próximo turno`})];
 if(id==='previsao')return [row(id,talent.name,{detail:`Passivo · +${r} no acerto comum e de técnicas`})];
 if(id==='perceber-presenca')return [toggle(id,talent.name,{action:'Ação',concentration:true,detail:`Percepção às cegas · ${r===1?6:12} m`})];
 if(id==='clarividencia')return [row(id,talent.name,{detail:'Técnica sem efeito: metade dos PP, para cima'}),...(r>=2?[limited(id+':isencao','Clarividência · não gastar PP',3,'',0,'long',{detail:'Restituir o custo da técnica sem efeito'})]:[])];
 if(id==='previsao-sobrenatural')return [row(id,talent.name,{detail:'Reserva de até 5 dados extraordinários'}),...(r>=2?[row(id+':pp','Dados extraordinários → PP',{kind:'use',consumesDice:1,detail:`Gastar 1 dado para recuperar ${r===2?1:2} PP`,recovery:'encounter'})]:[])];
 if(id==='perceber-desafio')return [limited(id,talent.name,1,'Ação',0,'encounter',{detail:'Mestre informa ND ou PV aproximados · 6 m'})];
 if(id==='vidente')return [limited(id,'Vidente · substituir por d20 guardado',r===1?1:2,'',0,'long',{detail:'Substituir teste de atributo ou salvaguarda; preserva os bônus',stored:true})];
 if(id==='perceber-o-futuro')return [row(id,talent.name,{detail:`Visão narrativa fora de combate · ${ranks(['30 segundos','2 minutos','10 minutos'],r)}`})];
 if(id==='ver-o-futuro')return [limited(id,talent.name,3,'',0,'long',{detail:'Transformar falha elegível em sucesso'})];
 if(id==='antecipar-movimentos')return [row(id,talent.name,{kind:'use',pp:2,detail:'Interromper tentativa · sem ação · uma vez por alvo/rodada'})];
 if(id==='impeto-antecipado')return [limited(id,talent.name,r===1?3:0,'',0,r===1?'long':undefined,{detail:'Ataque comum junto da ação poderosa'})];
 if(id==='antevisao-profetica'||id==='previsao-profetica')return [limited(id,talent.name,ranks([1,3,5],r),'',0,r>=3?'shortOrLong':'long',{detail:id==='antevisao-profetica'?'Segunda opção sem dano na mesma reação':'Segunda opção sem dano na mesma ação bônus'})];
 if(id==='rei')return [toggle(id+':animais','Rei · Espírito Selvagem (animais)',{detail:'+2 Vontade · vantagem em Vontade contra animais comuns'})];
 if(id==='autoridade-do-rei')return [row(id,talent.name,{kind:'use',action:r===1?'Ação':r===2?'Ação ou ação bônus':'Ação, bônus ou reação',actions:r===1?undefined:[{value:'bonus',label:'Ação bônus'},...(r>=3?[{value:'reaction',label:'Reação'}]:[]),{value:'action',label:'Ação'}],detail:'VON contra a CD do Haki · alcance 18 m'})];
 if(id==='superacao-majestosa')return [limited(id,talent.name,r===1?1:2,'Ação bônus',0,'long',{detail:'Recuperar 1 uso de outra característica'})];
 if(id==='vontade-do-rei')return [row(id,talent.name,{kind:'use',detail:`Recuperar PV e metade dos PP após ${r>=3?2:5} turnos inconsciente; consequências em 2 minutos`})];
 if(id==='soberania-do-rei')return [toggle(id,talent.name,{action:'Ação',duration:60,detail:`Aura ${ranks([15,30,60],r)} m · até 1 minuto`})];
 if(id==='presenca-esmagadora'){const abyssal=Boolean(talent.actor&&masteryEffect(talent.actor,'aura-abissal'));const dmg=abyssal?masteryParameter(talent.actor,'aura-abissal','damage','6d6'):'2d6',rng=abyssal?masteryParameter(talent.actor,'aura-abissal','range',9):3;return [row(id,talent.name,{detail:`Passivo · ${dmg} Psíquico em hostis elegíveis a ${rng} m${abyssal?' (Aura Abissal)':''}`}),...(r>=3?[limited(id+':dados','Presença Esmagadora · dados extras',1,'',0,'long',{detail:'Dados iguais ao ND · técnica de alvo único'})]:[])];}
 if(id==='armamento-do-rei')return [row(id,talent.name,{kind:'use',pp:3,detail:'Crítico comum e dados máximos · 1/turno'})];
 if(id==='emissao-de-autoridade')return [row(id,talent.name,{kind:'use',action:'Ação',detail:'VON CD 18 · alcance 120 m'})];
 return [row(id,talent.name,{detail:REVIEW[id]?.effects??'Consulte a regra deste talento.'})];
}
export const needsConfirmation=(control,active=false)=>!(control.kind==='toggle'&&active)&&Boolean(control.action||control.pp||control.uses||control.consumesDice);
