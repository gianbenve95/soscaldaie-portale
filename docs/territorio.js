'use strict';
const byId=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('it-IT');
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const collate=new Intl.Collator('it',{sensitivity:'base'}).compare;
let geo,entries;
function node(tag,s){const e=document.createElement(tag);e.textContent=s;return e}
function fill(id,all,placeholder,selected){
 const sel=byId(id);sel.replaceChildren(new Option(placeholder,''));
 for(const [code,label] of all.sort((a,b)=>collate(a[1],b[1])))sel.add(new Option(label,code));
 if(selected&&[...sel.options].some(o=>o.value===selected))sel.value=selected;
}
function controls(args){
 let c=args.get('com')||'';
 const place=args.get('localita');
 if(!c&&place){
  const found=Object.entries(geo.c).filter(([,v])=>norm(v[0]).replace(/[^a-z0-9]/g,'')===norm(place).replace(/[^a-z0-9]/g,''));
  if(found.length===1)c=found[0][0];
 }
 let p=geo.c[c]?.[1]||args.get('prov')||'',r=geo.p[p]?.[1]||args.get('reg')||'';
 fill('reg',Object.entries(geo.r),'Tutta Italia',r);
 fill('prov',Object.entries(geo.p).filter(([,v])=>v[1]===r).map(([id,v])=>[id,v[0]]),'Tutte le province',p);byId('prov').disabled=!r;
 fill('com',Object.entries(geo.c).filter(([,v])=>v[1]===p).map(([id,v])=>[id,v[0]]),'Tutti i comuni',c);byId('com').disabled=!p;
 if(!byId('att').options.length){byId('att').add(new Option('Tutte le attività',''));geo.categorie.forEach((v,i)=>byId('att').add(new Option(v,String(i))))}
 byId('att').value=args.get('att')||'';byId('amb').value=args.get('amb')==='locale'?'locale':'';byId('nome').value=args.get('nome')||'';
}
function render(){
 const u=new URL(location.href),args=u.searchParams;controls(args);
 const c=byId('com').value,p=byId('prov').value,r=byId('reg').value,cat=byId('att').value,q=norm(byId('nome').value),only=byId('amb').value==='locale';
 const origin=geo.c[c],localRank=c?0:p?1:r?2:3;
 const groups=new Map();
 for(const [id,v] of Object.entries(geo.c)){
  const province=v[1],region=geo.p[province][1],rank=id===c?0:province===p?1:region===r?2:3;
  const has=origin?.[2]!=null&&v[2]!=null;
  const d=has?(v[2]-origin[2])**2+((v[3]-origin[3])*Math.cos(origin[2]*Math.PI/180))**2:Infinity;
  groups.set(id,{rank,d});
 }
 let rows=entries.filter(e=>(cat===''||e[2].includes(Number(cat)))&&(!q||norm(e[0]).includes(q)));
 const local=rows.filter(e=>groups.get(e[1]).rank===localRank);
 if(only)rows=local;
 rows.sort((a,b)=>{const x=groups.get(a[1]),y=groups.get(b[1]);return x.rank-y.rank||x.d-y.d||collate(a[0],b[0])});
 const pages=Math.max(1,Math.ceil(rows.length/50)),page=Math.min(pages,Math.max(1,Number.parseInt(args.get('pag'),10)||1));
 const selected=geo.c[c]?.[0]||geo.p[p]?.[0]||geo.r[r]||'Italia';
 byId('totali').textContent=selected+' · '+fmt(local.length)+' imprese con sede nel territorio selezionato.';
 const view=rows.slice((page-1)*50,page*50);
 byId('stato').textContent=view.length?'Pagina '+page+' di '+fmt(pages)+' · '+view.length+' risultati.':'Nessuna sede corrisponde ai filtri.';
 const box=byId('imprese');box.replaceChildren();
 for(const [name,id,cats] of view){
  const city=geo.c[id],province=geo.p[city[1]],rank=groups.get(id).rank;
  const scope=rank===localRank?'Sede nel territorio selezionato':rank===1?'Altro comune della provincia':rank===2?'Altra provincia della regione':'Altra regione';
  const article=node('article','');article.append(node('small',scope),node('h2',name),node('p',city[0]+' · '+province[0]+' · '+geo.r[province[1]]),node('p',cats.map(i=>geo.categorie[i]).join(' · ')));
  for(const [condition,label,url] of [[cats.some(i=>i>0),'Fonte Consip','https://dati.consip.it/dataset/dataset-partecipazioni'],[cats.includes(0),'Fonte Regione Umbria','https://odn.regione.umbria.it/dataset/curit-anagrafiche-manutentori']]){
   if(condition){const a=node('a',label);a.href=url;article.append(a,document.createTextNode(' '))}
  }box.append(article);
 }
 const pager=byId('pagine');pager.replaceChildren();
 for(const [n,label] of [[page-1,'Precedente'],[page+1,'Successiva']])if(n>=1&&n<=pages){const a=node('a',label),v=new URL(u);v.searchParams.set('pag',n);a.href=v.href;a.onclick=e=>{e.preventDefault();history.pushState(null,'',v);render();byId('totali').scrollIntoView()};pager.append(a)}
}
function update(event){
 const u=new URL(location.href);u.search='';
 if(event?.target.id==='reg'){byId('prov').value='';byId('com').value=''}if(event?.target.id==='prov')byId('com').value='';
 for(const k of ['reg','prov','com','att','amb','nome'])if(byId(k).value.trim())u.searchParams.set(k,byId(k).value.trim());
 history.pushState(null,'',u);render()
}
async function load(){
 const get=async f=>{const r=await fetch('directory-dati/'+f+'.json');if(!r.ok)throw Error();return r.json()};
 [geo,entries]=await Promise.all([get('territori'),get('imprese')]);
 byId('territorio').onsubmit=e=>{e.preventDefault();update()};for(const k of ['reg','prov','com','att','amb'])byId(k).onchange=update;
 byId('cerca-comune').oninput=e=>{
  const q=norm(e.target.value),box=byId('suggerimenti');box.replaceChildren();if(q.length<2)return;
  const found=Object.entries(geo.c).filter(([,v])=>norm(v[0]).includes(q)).sort((a,b)=>Number(norm(b[1][0]).startsWith(q))-Number(norm(a[1][0]).startsWith(q))||collate(a[1][0],b[1][0])).slice(0,12);
  for(const [id,v] of found){const a=node('a',v[0]+' · '+geo.p[v[1]][0]),u=new URL(location.href);u.search='';u.searchParams.set('com',id);a.href=u.href;const line=node('p','');line.append(a);box.append(line)}
  if(!found.length)box.textContent='Nessun comune trovato.';
 };
 window.onpopstate=render;render();
}
load().catch(()=>{byId('stato').textContent='Directory non disponibile. Ricarica la pagina per riprovare.'});
