'use strict';
const main=document.querySelector('main'),params=new URLSearchParams(location.search);
const kinds={articoli:'Articolo di ricerca',strumenti:'Strumento di simulazione',risorse:'Archivio climatico gratuito'};
function el(t,s){let e=document.createElement(t);e.textContent=s;return e}
function link(text,href){let e=el('a',text);e.href=href;return e}
function download(name,text,type,label){const b=el('button',label);b.onclick=()=>{const url=URL.createObjectURL(new Blob([text],{type})),a=link('',url);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};main.append(b)}
async function render(){
 const k=params.get('tipo');if(!Object.hasOwn(kinds,k))throw Error();
 const res=await fetch('dati/'+k+'.json');if(!res.ok)throw Error();
 const r=(await res.json()).find(x=>x.url===params.get('id'));if(!r)throw Error();
 document.title=r.title+' | SOS Caldaie';main.replaceChildren(el('small',kinds[k]+' · '+r.tag),el('h1',r.title),el('p',r.detail),el('p','Fonte: '+r.source));
 const anchor=link({articoli:'Apri l’articolo presso l’editore',strumenti:'Apri il sorgente della revisione indicata',risorse:'Scarica l’archivio ZIP dalla fonte'}[k],r.url);main.append(anchor);
 if(k==='articoli'){
 const [year,doi]=r.detail.split(' · DOI ');if(r.autori?.length)main.append(el('h2','Autori'),el('p',r.autori.join(' · ')));main.append(el('h2','Come citare questo articolo'),el('p','Il file RIS contiene titolo, rivista, anno, DOI e indirizzo. Include gli autori quando presenti nel record Crossref.'));
 download('riferimento.ris',['TY  - JOUR','TI  - '+r.title.replace(/\s+/g,' '),...(r.autori||[]).map(name=>'AU  - '+name.replace(/\s+/g,' ')),'JO  - '+r.source,'PY  - '+year,'DO  - '+doi,'UR  - '+r.url,'ER  - ',''].join('\r\n'),'application/x-research-info-systems','Scarica citazione RIS');
 }else if(k==='strumenti'){
 const cls=r.detail.split(' · ').at(-1);if(!/^(?:Buildings|AixLib)(?:\.[A-Za-z_]\w*)+$/.test(cls))return;
 main.append(el('h2','Apri il componente in OpenModelica'),el('p','Installa la libreria nella versione corrispondente al sorgente. Lo script carica la libreria e mostra la definizione del componente. Per i modelli compilabili puoi poi impostare parametri e condizioni al contorno nel tuo progetto.'));
 download('apri-'+r.title+'.mos','loadModel('+r.source+');\ngetErrorString();\nlist('+cls+');\ngetErrorString();\n','text/plain','Scarica script OpenModelica');
 }else{
 main.append(el('h2','Uso dei dati'),el('p','Estrai il file EPW dallo ZIP e selezionalo come file climatico nel software di simulazione. La stazione si identifica dal codice WMO. Prima di usarla per un progetto, confronta quota e posizione con quelle dell’edificio.'));
 download('scheda-stazione.json',JSON.stringify({stazione:r.title,paese:r.tag,descrizione:r.detail,archivio:r.url,fonte:r.source},null,2),'application/json','Scarica i metadati della stazione');
 }
}
render().catch(()=>main.replaceChildren(el('h1','Scheda non disponibile'),link('Torna alla ricerca','./')));
