'use strict';
const $=s=>document.querySelector(s), names={articoli:'Articolo',strumenti:'Strumento Modelica',risorse:'Archivio climatico gratuito'};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const aliases={'pompa di calore':'heat pump','pompe di calore':'heat pump','riscaldamento':'heating','caldaia':'boiler','caldaie':'boiler','refrigerazione':'refrigeration','ventilazione':'ventilation','italia':'italy','raffrescamento':'cooling','scambiatore':'heat exchanger','accumulo':'storage','edificio':'building','edifici':'buildings'};
function el(tag,txt){let e=document.createElement(tag);e.textContent=txt;return e}
let records=[],ready=false;
function render(){
 if(!ready)return;
 const u=new URL(location.href), q=u.searchParams.get('q')||'', category=u.searchParams.get('tipo')||'';
 $('#q').value=q;$('#tipo').value=Object.hasOwn(names,category)?category:'';
 const phrase=norm(q.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,''));let translation=phrase;for(const [it,en] of Object.entries(aliases))translation=translation.replace(new RegExp('\\b'+it+'\\b','g'),en);
 const variants=[phrase,translation].filter(Boolean).map(s=>s.split(' '));
 const rows=records.filter(r=>(!$('#tipo').value||r.kind===$('#tipo').value)&&(!variants.length||variants.some(v=>v.every(w=>r.index.includes(w)))));
 if(phrase)rows.sort((a,b)=>Number(norm(b.title).includes(phrase))-Number(norm(a.title).includes(phrase)));
 const pages=Math.max(1,Math.ceil(rows.length/20)), page=Math.max(1,Math.min(pages,parseInt(u.searchParams.get('p'),10)||1));
 $('#count').textContent=rows.length.toLocaleString('it-IT')+' risultati';$('#results').replaceChildren();$('#pager').replaceChildren();
 for(const r of rows.slice((page-1)*20,page*20)){let box=el('article',''),h=el('h3',''),a=el('a',r.title);a.href='scheda.html?'+new URLSearchParams({tipo:r.kind,id:r.url});h.append(a);box.append(el('small',names[r.kind]+' · '+r.tag),h,el('p',r.detail),el('small',r.source));$('#results').append(box)}
 if(!rows.length)$('#results').append(el('p','Nessun risultato. Prova il nome inglese, un termine più breve o un’altra raccolta.'));
 for(const [label,n] of [['Precedente',page-1],['Successiva',page+1]]){if(n<1||n>pages)continue;const a=el('a',label);const dest=new URL(u);dest.searchParams.set('p',n);a.href=dest.href;a.onclick=e=>{e.preventDefault();history.pushState(null,'',dest);render();$('#count').scrollIntoView()};$('#pager').append(a)}if(rows.length)$('#pager').prepend(el('span','Pagina '+page+' di '+pages));
}
function update(){const u=new URL(location.href);u.search='';if($('#q').value.trim())u.searchParams.set('q',$('#q').value.trim());if($('#tipo').value)u.searchParams.set('tipo',$('#tipo').value);history.pushState(null,'',u);render()}
$('#form').onsubmit=e=>{e.preventDefault();update()};$('#tipo').onchange=update;onpopstate=render;
Promise.all(Object.keys(names).map(async kind=>{const r=await fetch('dati/'+kind+'.json');if(!r.ok)throw Error();return (await r.json()).map(x=>({...x,kind,index:norm([x.title,x.detail,x.source,x.tag,...(x.autori||[])].join(' '))}))})).then(groups=>{records=groups.flat();ready=true;render()}).catch(()=>{$('#count').textContent='Catalogo non disponibile. Ricarica la pagina per riprovare.'});
