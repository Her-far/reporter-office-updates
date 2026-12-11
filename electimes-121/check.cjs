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
  if (expectedBuild === 121) {
    assert.equal(createHash('sha256').update(result).digest('hex'), info.integrity.hash);
  }
  return result.toString('utf8');
}
async function test() {
  const url = 'https://raw.githubusercontent.com/Her-far/reporter-office-updates/main/electimes-latest.json';
  assert.equal(JSON.parse(fs.readFileSync(path.join(resources, 'electimes-update-source.json'))).url, url);
  assert.equal(JSON.parse(fs.readFileSync(path.join(resources,'electimes-version.json'))).build, expectedBuild);
  const code = readFile('out/main/reporter-updater.cjs');
  if (expectedBuild === 121) {
    assert.equal(JSON.parse(readFile('package.json')).version, '1.0.21');
    assert.doesNotMatch(code, /drive\.google|drive\.usercontent|driveId/i);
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
  assert.equal(feed.build, 121);
  for (const build of [118,119,120]) {
    assert.equal(client.releaseStatus(build,feed), 'available');
    assert.equal(client.selectRelease(build,feed).downloadType,'patch');
  }
  assert.equal(client.releaseStatus(121,feed), 'current');
  assert.equal(feed.installer.url,'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.21/ElectimesOffice-Update-1.0.21-x64.exe');
  await client.verifyInstaller(process.argv[5], feed);
  console.log('Verified update client', expectedBuild, '→', feed.build);
}
test().catch(e => { console.error(e); process.exitCode = 1; });
