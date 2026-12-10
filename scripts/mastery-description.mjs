const sentences=new Intl.Segmenter('pt-BR',{granularity:'sentence'});
const named='Força Ecoante|Obliteração|Hashogeki|Impacto Puro|Resistência Vibrante|Vibrações Destruidoras|Ondas do Inferno|Natureza Sinistra|Canalizar o Abismo|Tetsu no Tsume|Corpo de Ferro|Dragon Grip|Ambição Gotejante|Pandemonium|Poder Estrondoso';
const sections=new RegExp('(?=(?:'+named+'):|\\b\\d+ (?:PB|PM) –|3º Grau NORYOKU HUNTER)','gu');
const heading=new RegExp('^(?:'+named+'):|^\\d+ (?:PB|PM) –|^3º Grau NORYOKU HUNTER','u');
const emphasis=/[+−-]?\d+(?:[,.]\d+)?(?:d\d+)?º?(?:\s*(?:PP|PV|PA|PB|PM|metros?|minutos?|segundos?|rodadas?|vezes|usos?))?\b|\b(?:ação bônus|ação poderosa|ações poderosas|reação|reações|vantagem|desvantagem|resistência|invulnerabilidade|descanso curto ou longo|descanso curto|descanso longo)\b/giu;
const inline=text=>text.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(emphasis,'<strong>$&</strong>');
export function paragraphs(text){
 return [...sentences.segment(text)].map(({segment})=>{
  const clauses=segment.trim().split(/;\s*/u).map(clause=>clause.trim()).filter(Boolean);if(!clauses.length)return '';if(clauses.length===1)return '<p>'+inline(clauses[0])+'</p>';
  const colon=clauses[0].indexOf(':');let intro='';
   if(colon>=0){intro='<p>'+inline(clauses[0].slice(0,colon+1))+'</p>';clauses[0]=clauses[0].slice(colon+1).trim();}
  return intro+'<ul>'+clauses.filter(Boolean).map((clause,index)=>'<li>'+inline(clause+(index<clauses.length-1?';':''))+'</li>').join('')+'</ul>';
 }).join('');
}
export function masteryDescriptionHTML(text){
 return '<div class="op-mastery-text">'+String(text??'').split(sections).filter(Boolean).map(section=>{
  const title=section.match(heading)?.[0],body=title?section.slice(title.length).trim():section;
  if(title==='3º Grau NORYOKU HUNTER'){
   const index=body.indexOf('6 Pontos de Poder Duração');
   if(index>=0){
    const stats=body.slice(index).split(/(?=(?:Duração|Alcance|Requisito|Dano|Ataque Combinado)\s)/u),cost=stats.shift().trim();
    const rows=stats.map(stat=>{
     const match=stat.match(/^(Duração|Alcance|Requisito|Dano|Ataque Combinado)\s+(.+)$/u);
     return match?'<div><dt>'+match[1]+'</dt><dd>'+inline(match[2].trim())+'</dd></div>':'<div><dd>'+inline(stat.trim())+'</dd></div>';
    }).join('');
    return '<h4>'+inline(title)+'</h4>'+paragraphs(body.slice(0,index))+'<p>'+inline(cost)+'</p><dl>'+rows+'</dl>';
   }
  }
  return (title?'<h4>'+inline(title)+'</h4>':'')+paragraphs(body);
 }).join('')+'</div>';
}
