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
  if (expectedBuild === 122) {
    assert.equal(createHash('sha256').update(result).digest('hex'), info.integrity.hash);
  }
  return result.toString('utf8');
}
async function test() {
  const url = 'https://raw.githubusercontent.com/Her-far/reporter-office-updates/main/electimes-latest.json';
  assert.equal(JSON.parse(fs.readFileSync(path.join(resources, 'electimes-update-source.json'))).url, url);
  assert.equal(JSON.parse(fs.readFileSync(path.join(resources,'electimes-version.json'))).build, expectedBuild);
  const code = readFile('out/main/reporter-updater.cjs');
  if (expectedBuild === 122) {
    assert.equal(JSON.parse(readFile('package.json')).version, '1.0.22');
    assert.doesNotMatch(code, /drive\.google|drive\.usercontent|driveId/i);
    assert.match(code, /currentVersion: version.version/);
    assert.match(readFile('out/main/reporter-update-handoff.cjs'), /helper-committed/);
    const hwp = fs.readFileSync(path.join(resources, 'modules/hwp/renderer/studio/assets/index-Bk_t2nzj.js'), 'utf8');
    const docs = fs.readFileSync(path.join(resources, 'modules/docs/renderer/assets/index-COLjHxtq.js'), 'utf8');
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
  assert.equal(feed.build, 122);
  for (const build of [118,119,120,121]) {
    assert.equal(client.releaseStatus(build,feed), 'available');
    assert.equal(client.selectRelease(build,feed).downloadType,'patch');
  }
  assert.equal(client.releaseStatus(122,feed), 'current');
  assert.equal(feed.installer.url,'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.22/ElectimesOffice-Update-1.0.22-x64.exe');
  await client.verifyInstaller(process.argv[5], feed);
  console.log('Verified update client', expectedBuild, '→', feed.build);
}
test().catch(e => { console.error(e); process.exitCode = 1; });
