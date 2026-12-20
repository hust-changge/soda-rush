'use strict'
// Check the exact files published by the orphan gh-pages branch, including both QR codes.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {readCode}=require('../tools/share.cjs')
const {pagesHtml}=require('../build.cjs')
const url=require('../package.json').homepage
const folder=path.join(__dirname,'../play')
const at=file=>fs.readFileSync(path.join(folder,file))
const files=['.nojekyll','index.html','qr.png','share.png']
assert.deepEqual(fs.readdirSync(folder).sort(),files)
const html=at('index.html').toString('utf8')
assert.equal(html===pagesHtml(),true,'Run npm run build to refresh play/index.html')
assert.ok(!html.includes('window.__testGame'))
assert.ok(html.includes('<link rel="canonical" href="'+url+'">'))
assert.ok(!/<script\s+src=/i.test(html))
assert.equal(readCode(at('qr.png')),url)
assert.equal(readCode(at('share.png')),url)
console.log('Verified Pages entry point and both QR codes:',url)
