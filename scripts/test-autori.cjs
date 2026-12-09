const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const {chromium}=require('playwright-core');
(async()=>{const origin=process.argv[2];const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{
 const page=await b.newPage();await page.goto(origin);await page.locator('article').first().waitFor();
 const records=await page.evaluate(async()=>await(await fetch('dati/articoli.json')).json());
 const r=records.find(x=>x.autori?.length);
 for(const q of [r.autori[0],r.url]){
 await page.getByRole('searchbox').fill(q);await page.getByRole('searchbox').press('Enter');assert.ok((await page.locator('article').count())>0);
 }await page.getByRole('link',{name:r.title,exact:true}).click();
 await page.getByRole('heading',{name:'Autori'}).waitFor();const down=page.waitForEvent('download');await page.getByRole('button',{name:'Scarica citazione RIS'}).click();const dl=await down;assert.ok((await fs.readFile(await dl.path(),'utf8')).includes('AU  - '+r.autori[0]));
 console.log('PASS ricerca per autore e DOI completo, attribuzione ed esportazione RIS sulla scheda.');
}finally{await b.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});