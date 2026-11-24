const { chromium, firefox } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'stitchinator-help-'));
const base = 'http://127.0.0.1:18091';
const server = spawn('./target/debug/stitchinator', [], {env:{...process.env, STITCHINATOR_DATA:data, STITCHINATOR_BIND:'127.0.0.1:18091'},stdio:'ignore'});
(async()=>{
  try {
    let ready = false;
    for(let i=0;i<100;i++) {
      try {if((await fetch(base+'/health')).ok){ready=true;break;}}catch{}
      await new Promise(r=>setTimeout(r,100));
    }
    assert.ok(ready,'test server starts');
    for(const engine of [chromium,firefox]) {
      const browser = await engine.launch({headless:true});
      try {
        const page = await browser.newPage();
        const errors=[], remote=[];
        page.on('pageerror',e=>errors.push(e.message));
        page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))remote.push(r.url());});
        await page.goto(base);
        await page.locator('#helpOpen').waitFor();
        await page.locator('#helpOpen').click();
        await page.getByRole('button',{name:'Replay welcome',exact:true}).click();
        assert.match(await page.locator('#helpBody').innerText(),/Welcome to Stitchinator/);
        await page.getByRole('button',{name:'Skip for now',exact:true}).click();
        await page.reload();
        await page.locator('#helpOpen').waitFor();
        assert.equal(await page.locator('#helpDialog[open]').count(),0,'skip remembered');
        // Validate every target and cross-link in the application adapter.
        assert.deepEqual(await page.evaluate(async()=>{
          const {helpContent:c}=await import('/help-content.mjs');
          const targets=[...c.paths.flatMap(p=>p.steps.map(s=>s[0])),...c.tour.map(s=>s[0]),...Object.keys(c.contexts),...c.topics.flatMap(t=>t.target?[t.target]:[])];
          return targets.filter(id=>!document.getElementById(id));
        }),[]);
        assert.deepEqual(await page.evaluate(async()=>{
          const {helpContent:c}=await import('/help-content.mjs');return c.topics.flatMap(t=>t.related??[]).filter(id=>!c.topics.some(t=>t.id===id));
        }),[]);
        await page.locator('#helpOpen').click();
        await page.getByRole('button',{name:'Getting Started',exact:true}).click();
        const before = await page.evaluate(async()=>await(await fetch('/api/projects')).json());
        await page.route('**/api/projects/*',route=>route.request().method()==='PUT'?route.fulfill({status:500,body:'Test save failure'}):route.continue());
        await page.getByRole('button',{name:'Create optional example project',exact:true}).click();
        await page.getByText('Example was not created.',{exact:false}).waitFor();
        assert.equal((await page.evaluate(async()=>await(await fetch('/api/projects')).json())).length,before.length,'save failure prevents example creation');
        await page.unroute('**/api/projects/*');
        await page.getByRole('button',{name:'Create optional example project',exact:true}).click();
        await page.getByText('Example created as a separate project.',{exact:false}).waitFor();
        const after = await page.evaluate(async()=>await(await fetch('/api/projects')).json());
        assert.equal(after.length,before.length+1);
        assert.ok(before.every(p=>after.some(q=>q.id===p.id)),'existing projects retained');
        await page.getByRole('button',{name:'Simple crochet chart',exact:true}).click();
        assert.equal(await page.locator('#helpRunner[open]').count(),1);
        assert.equal(await page.locator('#newProjectName').evaluate(el=>el.classList.contains('help-highlight')),true);
        await page.locator('#helpRunner').getByRole('button',{name:'Next',exact:true}).click();
        assert.match(await page.locator('#helpStepHeading').textContent(),/2 of/);
        await page.locator('#helpRunner').getByRole('button',{name:'Back',exact:true}).click();
        assert.match(await page.locator('#helpStepHeading').textContent(),/1 of/);
        await page.locator('#helpRunner').getByRole('button',{name:'Choose another path',exact:true}).click();
        await page.getByRole('button',{name:'Adapt a picture pattern',exact:true}).click();
        await page.locator('#helpRunner').getByRole('button',{name:'Next',exact:true}).click();
        await page.locator('#helpRunner').getByRole('button',{name:'Next',exact:true}).click();
        assert.match(await page.locator('#helpRunner').innerText(),/not visible yet/,'hidden copy editor explained');
        await page.locator('#pictureLibraryCards').getByRole('button',{name:'View / edit a new copy',exact:true}).first().click();
        await page.waitForFunction(()=>document.querySelector('#helpRunner').parentElement.id==='picturePatternDialog');
        await page.locator('#helpRunner').getByRole('button',{name:'Locate control',exact:true}).click();
        assert.equal(await page.locator('#pictureNewName').evaluate(el=>el.classList.contains('help-highlight')),true);
        await page.locator('#helpRunner').getByRole('button',{name:'Next',exact:true}).click();
        assert.match(await page.locator('#helpStepHeading').textContent(),/4 of/);
        await page.locator('#cancelPictureDraft').click();
        await page.waitForFunction(()=>document.querySelector('#helpRunner').parentElement===document.body);
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('.help-highlight').count(),0);
        await page.keyboard.press('Control+Shift+P');
        await page.locator('#helpSearch').fill('swatches');
        assert.match(await page.locator('#helpResults').innerText(),/Swatches, yarn estimates/);
        await page.locator('#helpSearch').fill('zznonexistent');
        assert.match(await page.locator('#helpBody').innerText(),/No matching help/);
        await page.getByRole('button',{name:'Troubleshooting',exact:true}).click();
        await page.getByRole('button',{name:'My changes will not save',exact:true}).click();
        await page.getByRole('button',{name:'Yes',exact:true}).click();
        assert.match(await page.locator('#helpBody').innerText(),/Download your edits first/);
        await page.locator('.help-nav').getByRole('button',{name:'Report Problem',exact:true}).click();
        await page.locator('#helpReportNotes').fill('Test: expected a save, got a conflict.');
        const download = page.waitForEvent('download');
        await page.getByRole('button',{name:'Download local problem report',exact:true}).click();
        const file=await download;
        assert.match(fs.readFileSync(await file.path(),'utf8'),/expected a save/);
        await page.getByRole('button',{name:'Close help',exact:true}).click();
        await page.waitForFunction(()=>document.activeElement?.id==='helpOpen');
        await page.locator('#task-settings').click();
        await page.locator('#backupNow').evaluate(el=>el.closest('section').querySelector('button').focus());
        await page.keyboard.press('F1');
        assert.match(await page.locator('#helpBody').innerText(),/Collection backups and recovery/);
        await page.getByRole('button',{name:'Close help',exact:true}).click();
        await page.locator('#task-yarn').click();
        await page.locator('#inventoryPanel > summary').click();
        await page.locator('#inventorySearch').fill('no-such-yarn');
        assert.equal(await page.locator('#inventoryList + .help-empty').isVisible(),true);
        await page.locator('#helpOpen').click();
        await page.setViewportSize({width:390,height:844});
        await page.screenshot({path:'/tmp/stitchinator-help-'+engine.name()+'.png'});
        for (const ref of ['/help/user-guide','/help/faq','/help/releases']) {
          const response=await page.request.get(base+ref);
          assert.ok(response.ok()); assert.match(response.headers()['content-type'],/text\/plain/);
        }
        assert.deepEqual(errors,[]);
        assert.deepEqual(remote,[],'help uses no remote services');
        console.log(engine.name()+': help onboarding, paths, search, context, report, example and offline checks passed');
      } finally { await browser.close(); }
    }
  } finally {server.kill();fs.rmSync(data,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
