const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs/promises');
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
 const page=await b.newPage();for(const [kind,extension] of [['articoli','ris'],['strumenti','mos'],['risorse','json']]){
 await page.goto(process.argv[2]+'?tipo='+kind);let card=page.locator('article h3 a').first();const title=await card.innerText();await card.click();await page.getByRole('heading',{name:title,exact:true}).waitFor();await page.reload();await page.getByRole('heading',{name:title,exact:true}).waitFor();
 let promise=page.waitForEvent('download');await page.getByRole('button',{name:/Scarica/}).click();let dl=await promise;assert.equal(dl.suggestedFilename().split('.').pop(),extension);
 const contents=await fs.readFile(await dl.path(),'utf8');if(kind==='articoli')assert.match(contents,/DO  - 10\./);
 if(kind==='strumenti')assert.match(contents,/list\((Buildings|AixLib)\./);if(kind==='risorse')assert.ok(JSON.parse(contents).archivio.endsWith('.zip'));
 console.log(kind+': scheda permanente, fonte ed esportazione '+extension+' OK');
 }
 await page.goto(process.argv[2]+'scheda.html?tipo=anomalo');await page.getByRole('heading',{name:'Scheda non disponibile'}).waitFor();
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
