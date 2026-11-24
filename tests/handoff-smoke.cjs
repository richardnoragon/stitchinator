// Exercise a disposable packaged instance; never point this at personal data.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const base = process.env.STITCHINATOR_HANDOFF_URL;
if (!base || new URL(base).hostname !== '127.0.0.1' || !new URL(base).port || new URL(base).port === '8080') {
  throw Error('Set STITCHINATOR_HANDOFF_URL to a disposable loopback instance on a port other than 8080.');
}
(async () => {
  assert.equal((await fetch(base + '/health')).status, 200);
  assert.deepEqual(await (await fetch(base + '/api/projects')).json(), [], 'use an empty test volume');
  for (const asset of ['studio.mjs', 'app.js']) {
    assert.equal(await (await fetch(base + '/' + asset)).text(), fs.readFileSync('web/' + asset, 'utf8'));
  }
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage(), errors = [], remote = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      if (!request.url().startsWith(base) && !/^(blob:|data:)/.test(request.url())) remote.push(request.url());
    });
    await page.goto(base);
    await page.getByRole('button', {name:'Create a chart', exact:true}).click();
    await page.locator('#palette button').last().click();
    await page.locator('#chart button').first().click();
    await page.waitForFunction(() => document.querySelector('#studioSaved').textContent.includes('Saved locally'));
    const projects = await (await fetch(base + '/api/projects')).json();
    assert.equal(projects.length, 1);
    const id = projects[0].id;
    const saved = await (await fetch(base + '/api/projects/' + id)).json();
    assert.equal(saved.pieces[0].cells[(saved.pieces[0].rows - 1) * saved.pieces[0].cols], 'ch');
    await page.reload();
    await page.locator('#task-design').waitFor();
    assert.match(await page.locator('#chart button').first().getAttribute('title'), /: Chain$/);
    await page.locator('#task-export').click();
    await page.locator('#previewExport').click();
    await page.locator('#exportPage').waitFor({state:'visible'});
    if (await page.locator('#exportAcknowledge').isVisible()) await page.locator('#exportAcknowledge').check();
    const download = page.waitForEvent('download');
    await page.locator('#exportPng').click();
    const file = await download;
    const output = path.join(os.tmpdir(), 'stitchinator-handoff-export.png');
    await file.saveAs(output);
    assert.ok(fs.statSync(output).size > 1000);
    await page.locator('#closeExport').click();
    await page.locator('#task-settings').click();
    await page.waitForFunction(() => !document.querySelector('#backupStatus').textContent.includes('Loading'));
    const before = await (await fetch(base + '/api/backups')).json();
    assert.equal(before.configured, true); assert.equal(before.error, null); assert.ok(before.points.length >= 1);
    const backup = await fetch(base + '/api/backups', {method:'POST', headers:{'X-Stitchinator':'1'}});
    assert.equal(backup.status, 200); assert.ok((await backup.json()).backup);
    assert.deepEqual(errors, []); assert.deepEqual(remote, []);
    console.log(JSON.stringify({project:id, chart_first_stitch:'ch', health:true, current_assets:true,
      autosave:true, reload:true, png_export:true, automatic_and_manual_backups:true, remote_requests:remote.length}));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
