from pathlib import Path
import collections,json,os,re,subprocess,sys,urllib.parse
base=Path(sys.argv[1])
sources=Path(os.environ["SOS_SOURCE_CACHE"])
count=collections.Counter()
urls=set()
for k in ["articoli","strumenti","risorse"]:
 rows=json.loads((base/(k+".json")).read_text())
 for row in rows:
  assert all(isinstance(row[f],str) and row[f].strip() for f in ["url","title","detail","source","tag"])
  u=urllib.parse.urlparse(row["url"])
  assert u.scheme=="https" and row["url"] not in urls
  urls.add(row["url"])
  if k=="strumenti":
   _,org,repo,blob,sha,relative=u.path.split("/",5)
   root=sources/{"modelica-buildings":"buildings","AixLib":"aix"}[repo];f=root/urllib.parse.unquote(relative)
   assert f.exists() and re.search(r'^\s*(model|block|function)\s+'+re.escape(row["title"])+r'\b',f.read_text(),re.M)
  if k=="articoli":assert u.hostname=="doi.org" and re.match(r'^/10\.\d{4,9}/',u.path)
  if k=="risorse":assert u.hostname=="climate.onebuilding.org" and u.path.endswith(".zip")
  count[k]+=1
print(json.dumps(count,ensure_ascii=False));print("HTTPS, unicità URL, modelli sorgente e struttura: OK")
