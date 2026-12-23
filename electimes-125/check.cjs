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
  if (expectedBuild === 125) {
    assert.equal(createHash('sha256').update(result).digest('hex'), info.integrity.hash);
  }
  return result.toString('utf8');
}
async function test() {
  const url = 'https://raw.githubusercontent.com/Her-far/reporter-office-updates/main/electimes-latest.json';
  assert.equal(JSON.parse(fs.readFileSync(path.join(resources, 'electimes-update-source.json'))).url, url);
  assert.equal(JSON.parse(fs.readFileSync(path.join(resources,'electimes-version.json'))).build, expectedBuild);
  const code = readFile('out/main/reporter-updater.cjs');
  if (expectedBuild === 125) {
    assert.equal(JSON.parse(readFile('package.json')).version, '1.0.25');
    assert.doesNotMatch(code, /drive\.google|drive\.usercontent|driveId/i);
    assert.match(code, /currentVersion: version.version/);
    assert.match(readFile('out/main/reporter-update-handoff.cjs'), /helper-committed/);
    const hwp = fs.readFileSync(path.join(resources, 'modules/hwp/renderer/studio/assets/index-Bk_t2nzj.js'), 'utf8');
    const docs = fs.readFileSync(path.join(resources, 'modules/docs/renderer/assets/index-COLjHxtq.js'), 'utf8');
    const start = hwp.indexOf('function electimesSelectionBands(');
    const end = hwp.indexOf('class g1{', start);
    assert.ok(start >= 0 && end > start);
    const [bands,paint] = new Function(hwp.slice(start, end) + '\nreturn [electimesSelectionBands,electimesRangePaint];')();
    const row = (y, pageIndex = 0, x = 10, width = 260) =>
      Object.freeze({ x, y, pageIndex, width, height: 20 });
    const sample = [row(0), row(30), row(90,0,10,50), row(0,1)];
    const engine = {getPageControlLayout: () => ({controls:[]})};
    assert.deepEqual(bands(sample, engine).map(r => r.height), [30,60,20,20]);
    assert.equal(bands(sample, engine)[2].width, 50);
    assert.equal(bands([row(0), row(30,1)])[0].height, 20);
    assert.equal(bands([row(0), row(30,0,300)])[0].height, 20);
    assert.equal(bands([row(0), row(60)], engine, [row(30)])[0].height, 20);
    assert.equal(bands([row(0), row(16)])[0].height, 16);
    assert.ok(hwp.includes('electimesRangePaint(this,args,this.wasm.getSelectionRects(...args),tables,null)'));
    // A legacy layout can report one rectangle for three displayed lines.
    const run=(text,x,y,charStart,paraIdx=0)=>({text,x,y,charStart,paraIdx,secIdx:0,w:Math.max(1,text.length*10),h:20,
      charX:Array.from({length:text.length+1},(_,i)=>10*i)});
    const runs=[run('가나다라',10,0,0),run('ab',10,30,4),run('라 ',30,30,6),
                run('한글',10,60,8),run('',10,90,0,1),run('다음',10,120,0,2)];
    const editor={wasm:{...engine,pageCount:1,getPageInfo:()=>({columns:[]}),doc:{
      getPageTextLayout:()=>JSON.stringify({runs}),getCursorRect:()=>JSON.stringify({pageIndex:0})}}};
    const native=[row(0)];
    const rects=paint(editor,[0,0,1,0,9],native,[],null);
    assert.deepEqual(rects.map(r=>[r.x,r.y,r.width,r.height]),[[20,0,30,30],[10,30,30,30],[10,60,10,20]]);
    const full=paint(editor,[0,0,0,2,2],native,[],null);
    assert.equal(full.length,5);
    assert.ok(full[3].width>0 && full[3].width<15);
    assert.equal(full[4].width,20);
    assert.equal(native[0].width,260);
    assert.equal(bands([{...row(0),col:0},{...row(30),col:1}])[0].height,20);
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
  assert.equal(feed.build, 125);
  for (const build of [118,119,120,121,122,123,124]) {
    assert.equal(client.releaseStatus(build,feed), 'available');
    assert.equal(client.selectRelease(build,feed).downloadType,'patch');
  }
  assert.equal(client.releaseStatus(125,feed), 'current');
  assert.equal(feed.installer.url,'https://github.com/Her-far/reporter-office-updates/releases/download/electimes-v1.0.25/ElectimesOffice-Update-1.0.25-x64.exe');
  await client.verifyInstaller(process.argv[5], feed);
  console.log('Verified update client', expectedBuild, '→', feed.build);
}
test().catch(e => { console.error(e); process.exitCode = 1; });
