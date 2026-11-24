const { chromium, firefox } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const base='http://127.0.0.1:18096';
const data=fs.mkdtempSync('/tmp/stitchinator-studio-');
const server=spawn('./target/debug/stitchinator',[],{env:{...process.env,STITCHINATOR_DATA:data,STITCHINATOR_BIND:'127.0.0.1:18096'},stdio:'ignore'});
(async()=>{try{
  for(let i=0;i<100;i++){try{if((await fetch(base+'/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  for(const engine of [chromium,firefox]){
    const browser=await engine.launch({headless:true});
    try{
      const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(base);await page.locator('#task-start').waitFor();
      assert.equal(await page.locator('#helpDialog[open]').count(),0);
      const ids=[...fs.readFileSync('web/index.html','utf8').matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
      assert.deepEqual(await page.evaluate(ids=>ids.filter(id=>!document.getElementById(id)),ids),[],'all existing controls remain reachable');
      assert.equal(await page.locator('.studio-view:visible').count(),1);
      await page.getByRole('button',{name:'Create a chart',exact:true}).click();
      assert.ok(await page.locator('#chart').isVisible());assert.ok(!(await page.locator('#radialSection').isVisible()));assert.ok(!(await page.locator('#amigurumiSection').isVisible()));
      assert.ok((await page.locator('#chart').boundingBox()).y<900,'chart visible without scrolling');
      await page.locator('#palette button').last().click();await page.locator('#chart button').first().click();
      await page.waitForFunction(()=>document.querySelector('#studioSaved').textContent.includes('Saved locally'));
      await page.locator('#cols').fill('14');await page.locator('#resize').click();
      assert.ok(await page.locator('#studioPending').isVisible());
      await page.locator('#task-yarn').click();await page.getByRole('button',{name:'Chart size',exact:true}).click();
      assert.ok(await page.locator('#chart').isVisible());await page.locator('#cancel').click();
      await page.waitForFunction(()=>document.querySelector('#studioPending').hidden);
      await page.locator('#studioEditor').selectOption('radial');assert.ok(await page.locator('#radialSection').isVisible());assert.ok(!(await page.locator('#chart').isVisible()));
      await page.locator('#studioEditor').selectOption('amigurumi');await page.locator('#amiStarter').click();
      assert.ok(await page.locator('#studioPending').isVisible());
      await page.locator('#amiCancel').click();
      await page.locator('#task-patterns').click();assert.ok(await page.locator('#pictureLibrarySearch').isVisible());
      await page.getByRole('button',{name:'This project',exact:true}).click();assert.ok(await page.locator('#patternName').isVisible());
      await page.getByRole('button',{name:'Another project',exact:true}).click();assert.ok(await page.locator('#patternSource').isVisible());
      await page.locator('#helpOpen').click();await page.getByRole('button',{name:'Guided Tasks',exact:true}).click();await page.getByRole('button',{name:'Simple crochet chart',exact:true}).click();
      assert.ok(await page.locator('#newProjectName').isVisible());await page.locator('#helpRunner').getByRole('button',{name:'Next',exact:true}).click();assert.ok(await page.locator('#palette').isVisible());await page.keyboard.press('Escape');
      await page.locator('#task-projects').click();await page.locator('#pieceName').fill('Practice piece');await page.locator('#pieceName').press('Tab');
      await page.waitForFunction(()=>document.querySelector('#studioContext').textContent.includes('Practice piece'));
      await page.getByText('Project details',{exact:true}).click();await page.locator('#projectDescription').fill('Description saved while moving between fields');await page.locator('#projectTags').fill('practice, gift');await page.locator('#projectFolder').fill('Practice/Samples');await page.locator('#projectFolder').press('Tab');
      await page.waitForFunction(()=>document.querySelector('#studioSaved').textContent.includes('Saved locally'));
      assert.equal(await page.locator('#projectDescription').inputValue(),'Description saved while moving between fields');assert.equal(await page.locator('#projectTags').inputValue(),'practice, gift');assert.equal(await page.locator('#projectFolder').inputValue(),'Practice/Samples');
      await page.locator('#task-export').click();assert.ok(await page.locator('#previewExport').isVisible());
      await page.reload();await page.locator('#studio-export').waitFor();assert.ok(await page.locator('#studio-export').isVisible());
      await page.setViewportSize({width:390,height:844});await page.locator('#task-design').click();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile shell fits');
      await page.setViewportSize({width:1280,height:900});
      await page.locator('#studioEditor').selectOption('grid');
      await page.route('**/api/projects/*',route=>route.request().method()==='PUT'?route.fulfill({status:503,body:'Test storage unavailable'}):route.continue());
      await page.locator('#chart button').last().click();await page.waitForFunction(()=>document.querySelector('#studioSaved').textContent.includes('Save failed'));
      await page.locator('#task-yarn').click();assert.match(await page.locator('#studioSaved').textContent(),/Test storage unavailable/);
      await page.unroute('**/api/projects/*');await page.locator('#save').click();await page.waitForFunction(()=>document.querySelector('#studioSaved').textContent.includes('Saved locally'));
      await page.locator('#task-design').click();await page.locator('#studioEditor').selectOption('radial');await page.reload();await page.locator('#studioEditor').waitFor();assert.equal(await page.locator('#studioEditor').inputValue(),'radial');
      await page.locator('#studioEditor').selectOption('grid');await page.screenshot({path:'/tmp/stitchinator-studio-'+engine.name()+'.png',fullPage:true});
      assert.deepEqual(errors,[]);console.log(engine.name()+': task navigation, editor isolation, pending recovery, autosave, patterns, help, persistence and mobile passed');
    }finally{await browser.close();}
  }
}finally{server.kill();}})().catch(error=>{console.error(error);process.exitCode=1;});
