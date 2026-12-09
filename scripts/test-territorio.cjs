const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{const origin=process.argv[2];const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 for(const width of [390,1280]){
  const page=await b.newPage({viewport:{width,height:880}});await page.goto(origin+'territorio.html');await page.locator('#imprese article').first().waitFor();
  const data=await page.evaluate(async()=>await Promise.all(['territori','imprese'].map(f=>fetch('directory-dati/'+f+'.json').then(r=>r.json()))));const [g,rows]=data;assert.equal(rows.length,g.statistiche.imprese);
  const cityCounts=new Map(),provCounts=new Map(),regionCounts=new Map(),keys=new Set();
  for(const [name,id,cats] of rows){const key=id+':'+name;assert.ok(!keys.has(key));keys.add(key);assert.ok(name&&g.c[id]&&cats.every(n=>g.categorie[n]));const p=g.c[id][1],r=g.p[p][1];for(const [m,i] of [[cityCounts,id],[provCounts,p],[regionCounts,r]])m.set(i,(m.get(i)||0)+1)}
  assert.equal(Object.keys(g.c).length,7894);for(const v of Object.values(g.c))assert.ok(g.p[v[1]]&&g.r[g.p[v[1]][1]]);assert.equal([...cityCounts.values()].filter(n=>n>=50).length,g.statistiche.comuni_con_50_sedi);
  const check=async(param,id,n)=>{await page.goto(origin+'territorio.html?'+param+'='+id);await page.locator('#imprese article').first().waitFor();assert.equal(await page.locator('#imprese article').count(),50);const txt=await page.locator('#totali').innerText();assert.ok(txt.includes(n.toLocaleString('it-IT')+' imprese'));await page.locator('#amb').selectOption('locale');assert.equal(await page.locator('#imprese article').count(),Math.min(50,n));};
  await check('com',[...cityCounts].sort((a,b)=>b[1]-a[1])[0][0],Math.max(...cityCounts.values()));
  const zero=Object.keys(g.c).find(id=>!cityCounts.has(id));await check('com',zero,0);
  const small=[...provCounts].find(([,n])=>n<50);await check('prov',...small);
  await check('reg',...([...regionCounts].sort((a,b)=>a[1]-b[1])[0]));
  await page.locator('#cerca-comune').fill('Vermezzo con Zelo');await page.locator('#suggerimenti a').first().click();await page.locator('#imprese article').first().waitFor();assert.ok((await page.locator('#totali').innerText()).includes('Vermezzo con Zelo'));
  await page.getByRole('link',{name:'Successiva'}).click();assert.ok((await page.locator('#stato').innerText()).includes('Pagina 2'));await page.goBack();await page.locator('#att').selectOption('0');assert.ok((await page.locator('article p').allTextContents()).some(t=>t.includes('catasto umbro')));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);console.log(width+' px: città grande e comune senza sedi, provincia e regione sotto soglia, nominativi, filtri, 50 risultati distinti, URL condivisibile e navigazione OK');await page.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});