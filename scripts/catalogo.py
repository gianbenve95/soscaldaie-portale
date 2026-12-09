from pathlib import Path
import collections, concurrent.futures, datetime, html, json, os, re, subprocess, sys, time
import urllib.parse as U
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
CACHE=Path(os.environ["SOS_SOURCE_CACHE"])
OUT=Path(os.environ.get("SOS_CATALOG_OUTPUT", ROOT/"docs"/"dati"))
OUT.mkdir(parents=True,exist_ok=True)
def write(name,items):
    urls=[r["url"] for r in items]
    assert len(set(urls))==len(items) and len(items)>=2500,(name,len(items))
    (OUT/(name+".json")).write_text(json.dumps(items,ensure_ascii=False,separators=(",",":")))
    print(name,len(items),flush=True)
def articles():
    def journal(spec):
        issn,topic=spec
        cursor="*"; result={}
        for page in range(12):
            q={"offset":page*250,"rows":250,"sort":"published","order":"desc","filter":"type:journal-article,until-pub-date:2026-12-09","select":"DOI,title,container-title,published,type,author"}
            url="https://api.crossref.org/journals/"+issn+"/works?"+U.urlencode(q)
            cache=CACHE/(issn+"-autori-"+str(page)+".json")
            if not cache.exists():
                data=subprocess.check_output(["curl","-fsSL","--retry","3","--max-time","60",url])
                json.loads(data);cache.write_bytes(data)
            msg=json.loads(cache.read_bytes())["message"]
            if not msg["items"]:break
            for r in msg["items"]:
                if not r.get("title"):continue
                t=html.unescape(re.sub("<[^>]+>","",r["title"][0])).strip()
                if len(t)<22 or re.search(r"corri(gend|get)|erratum|retract|editorial|contents|reviewer acknowledg|front matter|preface|withdrawn",t,re.I):continue
                doi=r["DOI"].lower()
                result[doi]={"title":t,"url":"https://doi.org/"+U.quote(doi,safe="/:();._-"),"source":r["container-title"][0],"detail":str(r["published"]["date-parts"][0][0])+" · DOI "+doi,"tag":topic}
                authors=[', '.join(a[k].strip() for k in ('family','given') if a.get(k)) or a.get('name','').strip() for a in r.get('author',[])]
                if any(authors):result[doi]['autori']=[a for a in authors if a]
            if len(result)>=700:break
            pass
        return list(result.values())
    specs=[("0378-7788","Energia negli edifici"),("0360-1323","Ambiente costruito"),("0140-7007","Refrigerazione"),("0143-0750","Servizi energetici degli edifici")]
    with concurrent.futures.ThreadPoolExecutor(1) as ex: groups=list(ex.map(journal,specs))
    out={}; titles=set()
    for group in groups:
        for i in group:
            title=re.sub(r"\W+"," ",i["title"].lower()).strip()
            if title not in titles:out[i["url"]]=i;titles.add(title)
    write("articoli",list(out.values()))
def tools():
    items=[];seen=set()
    for dirname,package,repo in [("buildings","Buildings","lbl-srg/modelica-buildings"),("aix","AixLib","RWTH-EBC/AixLib")]:
        root=CACHE/dirname;sha=subprocess.check_output(["git","-C",str(root),"rev-parse","HEAD"],text=True).strip()
        for f in sorted((root/package).rglob("*.mo")):
            if set(f.parts)&{"Validation","BaseClasses","Tests","Obsolete","Experimental"}:continue
            s=f.read_text(errors="replace")
            m=re.search(r'^\s*(model|block|function)\s+(\w+)\s*(?:"([^"]*)")?',s,re.M)
            if not m or m[2]!=f.stem:continue
            path=f.relative_to(root); qualified=".".join(path.with_suffix("").parts)
            # Ignore mirrored classes with the same name, documentation and implementation.
            sig=re.sub(r'\b(Buildings|AixLib)\.',"",s[s.find(m.group(0)):].split("annotation (Documentation")[0])
            sig=re.sub(r'\s+'," ",sig).strip()
            if sig in seen:continue
            seen.add(sig)
            topic=path.parts[1]
            kind="Esempio eseguibile" if "Examples" in path.parts else {"block":"Blocco","model":"Modello","function":"Funzione"}[m[1]]
            items.append({"title":m[2],"url":"https://github.com/"+repo+"/blob/"+sha+"/"+U.quote(str(path)),"source":package,"detail":(m[3] or qualified)+" · "+qualified,"tag":kind+" · "+topic})
    write("strumenti",items)
def resources():
    stations={}
    for p in ET.parse(CACHE/"region.kml").findall(".//{*}Placemark"):
        d=p.findtext("{*}description") or ""
        url=re.search(r'URL (https://climate\.onebuilding\.org/[^\s<>]+\.zip)',d)
        wmo=re.search(r'WMO <b>(\d+)</b>',d)
        if not url or not wmo:continue
        url=url[1]
        if not url.endswith(".2011-2025.zip"):continue
        country=url.split("/")[4].split("_",1)[-1].replace("_"," ")
        hdd=re.search(r'HDD18 <b>([\d.]+)</b>, CDD10 <b>([\d.]+)',d)
        coords=p.findtext(".//{*}coordinates") or ""
        name=p.findtext("{*}name") or ""
        record=re.search(r'Period of Record\s*=\s*(\d{4}-\d{4})',d)
        stations[(country,wmo[1])]={"title":name.replace("."," "),"source":"Climate.OneBuilding","tag":country,"detail":"Archivio climatico TMYx · WMO "+wmo[1]+(" · dati disponibili "+record[1] if record else "")+(" · HDD18 "+hdd[1]+" / CDD10 "+hdd[2] if hdd else "")+" · "+coords,"url":url}
    write("risorse",sorted(stations.values(),key=lambda x:(x["tag"]!="Italy",x["tag"],x["title"])))
if __name__=="__main__":
    {"articoli":articles,"strumenti":tools,"risorse":resources}[sys.argv[1]]()
