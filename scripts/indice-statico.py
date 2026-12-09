"""Genera un indice consultabile con tastiera, lettori di schermo o JavaScript disattivato."""
from pathlib import Path
from html import escape
import json
from urllib.parse import urlencode
root=Path(__file__).resolve().parents[1]/'docs'
target=root/'indice'
target.mkdir(exist_ok=True)
types={'articoli':'Articoli di ricerca','strumenti':'Strumenti Modelica','risorse':'Archivi climatici'}
def link(href,label):
 return '<a href="'+escape(href,quote=True)+'">'+escape(label)+'</a>'
def document(title,body):
 return ('<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+' | SOS Caldaie</title>'
 '<link rel="stylesheet" href="../stile.css"><header><a class="brand" href="../"><img src="../logo.png" width="50" height="39" alt=""> SOS Caldaie</a>'+link('../','Cerca nella biblioteca')+'</header><main><h1>'+escape(title)+'</h1>'+body+'</main><footer>'+link('../fonti.html','Fonti e criteri editoriali')+'</footer></html>')
def url(kind,page):
 return kind+'-'+str(page)+'.html'
index=[]
for kind,name in types.items():
 records=sorted(json.loads((root/'dati'/(kind+'.json')).read_text()),key=lambda x:x['title'].casefold())
 groups=[records[i:i+100] for i in range(0,len(records),100)]
 index.append('<section><h2>'+escape(name)+'</h2><p>'+str(len(records))+' voci in ordine alfabetico.</p><ol>')
 for page,group in enumerate(groups,1):
  span=group[0]['title'][:45]+' … '+group[-1]['title'][:45]
  index.append('<li>'+link(url(kind,page),span)+'</li>')
  parts=['<p>'+link('./','Indice alfabetico')+' · Pagina '+str(page)+' di '+str(len(groups))+'</p>']
  for record in group:
   parts.append('<article><small>'+escape(record['source']+' · '+record['tag'])+'</small><h2>'+link(record['url'],record['title'])+'</h2><p>'+escape(record['detail'])+'</p>')
   if record.get('autori'):parts.append('<p>'+escape(' · '.join(record['autori']))+'</p>')
   parts.append(link('../scheda.html?'+urlencode({'tipo':kind,'id':record['url']}),'Scheda e download')+'</article>')
  links=[]
  if page>1:links.append(link(url(kind,page-1),'Precedente'))
  if page<len(groups):links.append(link(url(kind,page+1),'Successiva'))
  parts.append('<nav aria-label="Pagine"> '+' '.join(links)+'</nav>')
  (target/url(kind,page)).write_text(document(name+' · '+str(page),''.join(parts)))
 index.append('</ol></section>')
(target/'index.html').write_text(document('Indice alfabetico della biblioteca',''.join(index)))
print('Indice HTML generato:',sum(1 for _ in target.glob('*.html')),'pagine')
