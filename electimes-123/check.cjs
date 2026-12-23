const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const resources = process.argv[2];
const expectedBuild = Number(process.argv[3]);
const archive = fs.readFileSync(path.join(resources, 'app.asar'));
const header = JSON.parse(archive.subarray(16, 16 + archive.readUInt32LE(12)));
const offset = 8 + archive.readUInt32LE(4);
function readFile(name) {
  const info = name.split('/').reduce((node, step) => node.files[step], header);
  const start = offset + Number(info.offset);
  const result = archive.subarray(start, start + info.size);
  if (expectedBuild === 123) {
    assert.equal(createHash('sha256').update(result).digest('hex'), info.integrity.hash);
  }
  return result.toString('utf8');
}
async function test() {
  const url = 'https://raw.githubusercontent.com/Her-far/reporter-office-updates/main/electimes-latest.json';
  assert.equal(JSON.parse(fs.readFileSync(path.join(resources, 'electimes-update-source.json'))).url, url);
  assert.equal(JSON.parse(fs.readFileSync(path.join(resources,'electimes-version.json'))).build, expectedBuild);
  const code = readFile('out/main/reporter-updater.cjs');
  if (expectedBuild === 123) {
    assert.equal(JSON.parse(readFile('package.json')).version, '1.0.23');
    assert.doesNotMatch(code, /drive\.google|drive\.usercontent|driveId/i);
    assert.match(code, /currentVersion: version.version/);
    assert.match(readFile('out/main/reporter-update-handoff.cjs'), /helper-committed/);
    const hwp = fs.readFileSync(path.join(resources, 'modules/hwp/renderer/studio/assets/index-Bk_t2nzj.js'), 'utf8');
    const docs = fs.readFileSync(path.join(resources, 'modules/docs/renderer/assets/index-COLjHxtq.js'), 'utf8');
    const start = hwp.indexOf('function electimesSelectionBands(');
    const end = hwp.indexOf('class g1{', start);
    assert.ok(start >= 0 && end > start);
    const bands = new Function(hwp.slice(start, end) + '\nreturn electimesSelectionBands;')();
    const row = (y, pageIndex = 0, x = 10, width = 260) =>
      Object.freeze({ x, y, pageIndex, width, height: 20 });
    const sample = [row(0), row(30), row(90,0,10,50), row(0,1)];
    const engine = {getPageControlLayout: () => ({controls:[]})};
    assert.deepEqual(bands(sample, engine).map(r => r.height), [30,60,20,20]);
    assert.equal(bands(sample, engine)[2].width, 50);
    assert.equal(bands([row(0), row(30,1)])[0].height, 20);
    assert.equal(bands([row(0), row(30,0,300)])[0].height, 20);
    assert.equal(bands([row(0), row(60)], engine, [row(30)])[0].height, 20);
    assert.equal(bands([row(0), row(16)])[0].height, 20);
    assert.ok(hwp.includes('electimesSelectionBands(this.wasm.getSelectionRects(...args),this.wasm,tables)'));
    for (const event of ['paste','keydown','copy']) assert.ok(hwp.includes('ElectimesTables.' + event + '(this,'));
    for (const renderer of [hwp, docs]) {
      assert.match(renderer, /원고지 \$\{\(Math\.round\(\w+\.withSpaces\s*\/\s*20\)\s*\/\s*10\)\.toFixed\(1\)\}매/);
    }
    for (const entry of require('./release.json')) {
      assert.equal(createHash('sha256').update(fs.readFileSync(path.join(resources, entry.path))).digest('hex'), entry.sha256, entry.path);
    }
  }
  const manifest = fs.readFileSync(process.argv[4], 'utf8');
  const getApi = new Function('require', 'module', 'mock', code + `
    fetchUpdateResponse = mock;
    return {readRelease, selectRelease, releaseStatus, verifyInstaller};
  `);
  const client = getApi(name => name === 'electron' ? {} : require(name), { exports:{} }, async target => {
    assert.equal(target, url);
    return new Response(manifest, {headers:{'content-type':'application/json'}});
  });
  const feed = await client.readRelease(url, new AbortController().signal);
  assert.equal(feed.build, 123);
  for (const build of [118,119,120,121,122]) {
    assert.equal(client.releaseStatus(build,feed), 'available');
    assert.equal(client.selectRelease(build,feed).downloadType,'patch');
  }
  assert.equal(client.releaseStatus(123,feed), 'current');
  assert.equal(feed.installer.url,'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.23/ElectimesOffice-Update-1.0.23-x64.exe');
  await client.verifyInstaller(process.argv[5], feed);
  console.log('Verified update client', expectedBuild, '→', feed.build);
}
test().catch(e => { console.error(e); process.exitCode = 1; });
