const assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
 const browser = await chromium.launch({headless:true});
 try {
  for (const prefix of ['app','chrome-app/app']) {
   const context = await browser.newContext();
   try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto('http://127.0.0.1:8765/'+prefix+'/index.html');
    await page.waitForSelector('#viewPane');
    for (const route of ['dashboard','shifts','map','incidents','equipment','ba','simulation','reports','settings']) {
     await page.evaluate(async r => { if (!APP.views[r]) throw new Error('Missing view: '+r); location.hash = '#/'+r; }, route);
     await page.waitForFunction(r => location.hash === '#/'+r && document.querySelector('#viewPane')?.textContent.trim().length > 0, route);
     await page.evaluate(() => APP.render());
     assert.equal(await page.locator('#viewPane .card.err').count(),0, prefix+' '+route+' render failed');
     assert.equal(errors.length,0, prefix+' '+route+': '+errors.join('; '));
    }
    const id = await page.evaluate(async () => (await DB.put('equipment',{id:'v6-ci-test',name:'CI test only'})).id);
    await page.reload();
    await page.waitForSelector('#viewPane');
    assert.equal(await page.evaluate(async id => (await DB.get('equipment',id))?.id,id),id);
    await page.evaluate(async id => { const r = await DB.get('equipment',id); await DB.put('equipment',{...r,name:'CI updated'}); },id);
    assert.equal(await page.evaluate(async id => (await DB.get('equipment',id)).name,id),'CI updated');
    await page.evaluate(id => DB.del('equipment',id),id);
    assert.equal(await page.evaluate(async id => !!(await DB.get('equipment',id)),id),false);
    assert.equal(errors.length,0,errors.join('; '));
    console.log(prefix+' smoke checks passed');
   } finally { await context.close(); }
  }
 } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode=1; });
