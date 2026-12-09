const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const assert=require('node:assert/strict');
(async()=>{let b=await chromium.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});try{
for(const width of [390,1280]){
 const page=await b.newPage({viewport:{width,height:860}}), errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.argv[2];await page.goto(base);await page.locator('article').first().waitFor();
 const count=async()=>+(await page.locator('#count').innerText()).replace(/\D/g,'');assert.equal(await count(),9829);
 assert.equal(await page.locator('article').count(),20);await page.getByRole('link',{name:'Successiva'}).click();assert.ok(page.url().includes('p=2'));await page.goBack();
 for(const [kind,n] of [['strumenti',3214],['risorse',3704],['articoli',2911]]){await page.locator('#tipo').selectOption(kind);assert.equal(await count(),n);}
 await page.locator('#q').fill('pompa di calore');await page.locator('#q').press('Enter');assert.ok(await count()>0);await page.locator('#q').fill('no-match-7829421');await page.locator('#q').press('Enter');assert.equal(await count(),0);
 await page.getByRole('link',{name:'Calcola consumi e costi'}).click();
 const expect=[6,6,2/3,2/3,2/3,2*3*4.186/3600];
 for(let i=0;i<6;i++){await page.locator('select').selectOption(String(i));await page.locator('input').nth(0).fill('2');await page.locator('input').nth(1).fill('3');await page.getByRole('button',{name:'Calcola'}).click();let actual=parseFloat((await page.locator('output').innerText()).replace(',','.'));assert.ok(Math.abs(actual-expect[i])<0.00006);}
 await page.locator('select').selectOption('2');await page.locator('input').nth(0).fill('2');await page.locator('input').nth(1).fill('0');await page.getByRole('button',{name:'Calcola'}).click();assert.match(await page.locator('output').innerText(),/denominatore/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);await page.close();console.log(width+' px: conteggi, ricerca IT/EN, filtri, cronologia, paginazione, 6 formule e denominatore nullo OK');
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
