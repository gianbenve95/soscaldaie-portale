"""Genera l'indice dalle fonti ufficiali. Argomenti: directory fonti e directory di destinazione."""
import csv, json, math, sys, unicodedata, re, collections
from pathlib import Path
import openpyxl
src,out=map(Path,sys.argv[1:3])
out.mkdir(parents=True,exist_ok=True)
def norm(s):return re.sub(r'[^A-Z0-9]+','',unicodedata.normalize('NFKD',s.upper()).encode('ascii','ignore').decode())
def write(name,obj):(out/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
def coords(p):
 if not p:return
 if isinstance(p[0],(int,float)):yield p
 else:
  for a in p:yield from coords(a)
bounds={}
for f in json.loads((src/'confini.json').read_bytes())['features']:
 p=f['properties']; points=list(coords(f['geometry']['coordinates']))
 xx,yy=zip(*((a[0],a[1]) for a in points));bounds[p['com_catasto_code']]=[round((min(yy)+max(yy))/2,4),round((min(xx)+max(xx))/2,4)]
cities={};regions={};provs={}; aliases=collections.defaultdict(set)
rows=openpyxl.load_workbook(src/'istat.xlsx',read_only=True).active.values
next(rows)
for r in rows:
 code=str(r[4]).zfill(6);pv=str(r[1]).zfill(3);reg=str(r[0]).zfill(2)
 if not re.fullmatch(r'\d{6}',code):continue
 cities[code]=[r[6],pv,*bounds.get(r[20],[None,None])]
 provs[pv]=[r[11],reg,r[14]];regions[reg]=r[10]
 for name in set(filter(None,[r[5],r[6],r[7]])):aliases[norm(name)].add(code)
def findcity(name,prov):
 ids=aliases.get(norm(name),set())
 if len(ids)==1:return next(iter(ids))
 return next((i for i in ids if norm(prov) in {norm(provs[cities[i][1]][0]),norm(provs[cities[i][1]][2] or '')}),None)
labels={'OS 28 Impianti termici e di condizionamento':'Lavori su impianti termici e di condizionamento (OS 28)','Generatori a combustibile, caldaie a condensazione e servizi connessi':'Forniture di generatori e caldaie a condensazione','Caldaie a condensazione':'Forniture di caldaie a condensazione','Impianti a pompa di calore per la climatizzazione e servizi connessi':'Forniture di pompe di calore','Impianti a pompa di calore per la climatizzazione':'Forniture di pompe di calore','Termoidraulica':'Forniture di termoidraulica','Apparecchiature per il condizionamento':'Forniture per il condizionamento','Impianti solari termici e servizi connessi':'Forniture di solare termico','Impianti solari termici':'Forniture di solare termico'}
categories=['Manutentore attivo nel catasto umbro',*dict.fromkeys(labels.values())]
active=collections.defaultdict(set)
with (src/'partecipazioni.csv').open(encoding='cp1252',errors='replace') as f:
 for r in csv.DictReader(f):
  name=r.get('Denominazione_Lotto','')
  if r.get('Esito_Partecipazione')=='Abilitato' and name in labels:
   active[r['Partita_Iva'].strip()].add(categories.index(labels[name]))
result={};duplicates={}
with (src/'consip.csv').open(encoding='utf-8-sig',errors='replace') as f:
 for r in csv.DictReader(f):
  vat=r['#Partita_Iva'].strip()
  if vat not in active or r['Nazione_Sede_legale']!='ITALIA':continue
  name=r['Ragione_Sociale'].strip();code=findcity(r['Comune_Sede_legale'],r['Provincia_Sede_legale'])
  if not code or not name:continue
  key=(code,norm(name))
  # Le omonimie nella stessa sede compaiono una volta.
  if key in duplicates:
   rec=result[duplicates[key]];rec[2]=sorted(set(rec[2])|active[vat]);continue
  result[vat]=[name,code,sorted(active[vat])];duplicates[key]=vat
with (src/'umbria.csv').open(encoding='utf-8-sig') as f:
 for r in csv.DictReader(f):
  name=r['MANUTENTORE'].strip();code=findcity(r['COMUNE'],r['PROVINCIA'])
  if not code or not name:continue
  key=(code,norm(name))
  if key in duplicates:
   rec=result[duplicates[key]];rec[2]=sorted(set(rec[2])|{0});continue
  uid='U'+r['_id'];result[uid]=[name,code,[0]];duplicates[key]=uid
records=sorted(result.values(),key=lambda r:(r[1],norm(r[0])))
from collections import Counter
cc=Counter(r[1] for r in records);cp=Counter(cities[r[1]][1] for r in records);cr=Counter(provs[cities[r[1]][1]][1] for r in records)
stats={'imprese':len(records),'comuni':len(cities),'province':len(provs),'regioni':len(regions),'comuni_con_sedi':len(cc),'province_con_sedi':len(cp),'comuni_con_50_sedi':sum(n>=50 for n in cc.values()),'province_con_50_sedi':sum(n>=50 for n in cp.values()),'regioni_con_50_sedi':sum(n>=50 for n in cr.values()),'comuni_con_coordinate':sum(v[2] is not None for v in cities.values())}
assert len(cities)>7800 and len(provs)>100 and len(regions)==20 and len(records)>11000 and all(len(r[2]) for r in records)
write('territori.json',{'c':cities,'p':provs,'r':regions,'categorie':categories,'statistiche':stats});write('imprese.json',records);print(json.dumps(stats))
