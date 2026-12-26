import {readFile,writeFile,mkdir,rename} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'
import {offline,payload} from '../../server/offline.mjs'
import {version} from './pack.mjs'

const name='Equator-Run-v'+version
const zip=name+'.zip'
const expected=['index.html','room.cjs','独显启动.cmd','联机开房.cmd','快速开始.txt','THIRD_PARTY_NOTICES.md']
const root='output/sg2070/'+name
const bytes=async file=>{
 const data=await readFile(file==='index.html'?'dist/index.html':file)
 // A Git archive contains LF. A Windows checkout uses CRLF. Publish
 // identical, CRLF-terminated launcher lines from either source.
 if(file.endsWith('.cmd'))return Buffer.from(data.toString('utf8').replace(/\r?\n/g,'\r\n'))
 return data
}
const hash=b=>createHash('sha256').update(b).digest('hex')
const clean=async()=>{
 const online=await readFile('index.html','utf8')
 const local=await readFile('dist/index.html','utf8')
 assert.ok(online.includes('<!--SG-BUNDLE-->')&&online.includes('v'+version+'</span>'))
 assert.ok(local.includes('赤道 2070')&&!local.includes('<!--SG-BUNDLE-->'))
 assert.ok(!online.includes('/*AHEAD*/')&&online.includes('<!--SG-START-AHEAD-->'))
 assert.ok(!local.includes('<!--SG-START-AHEAD-->'))
 assert.ok(offline(online,process.cwd())===local,'Web bundle and local game differ. Rebuild before distributing.')
 assert.equal(local.split('<script>window.SGMedia[').length-1,payload.length)
 assert.ok(!/\/\*(?:SKIN|CLIENT)\*\/|<!--(?:BRAND|CARGO|LICENCES)-->/.test(online),'Incomplete page')
 assert.ok(!/url\(['"]?assets\//i.test(local),'Loose assets in inline build')
}
async function inspectZip(file,extract){
 const archive=await readFile(file),files=unzipSync(archive)
 assert.deepEqual(Object.keys(files).sort(),expected.slice().sort(),'Release contents')
 if(extract)await mkdir(root,{recursive:true})
 // Only these six exact names may be read from an archive, including
 // when verifying a round trip from a public Release.
 for(const key of expected){
  assert.ok((await bytes(key)).equals(files[key]),'Different release bytes in '+key)
  if(extract)await writeFile(join(root,key),files[key])
 }
 console.log('ZIP OK',file,archive.length,'bytes',expected.length,'files')
 return hash(archive)
}
const check=process.argv.indexOf('--verify')
if(check>=0){
 const file=process.argv[check+1]||zip
 const digest=await inspectZip(file,false)
 const checksum=await readFile(file+'.sha256','utf8')
 assert.equal(checksum,digest+'  '+zip+'\n')
 if(resolve(file)!==resolve(zip)){
  assert.equal(checksum,await readFile(zip+'.sha256','utf8'),'Different published checksum')
  assert.equal(digest,hash(await readFile(zip)),'Different published archive')
 }
 console.log(digest)
}else{
 await clean()
 const files=Object.fromEntries(await Promise.all(expected.map(async k=>[k,await bytes(k)])))
 // A fixed ZIP timestamp makes a second local pack byte reproducible.
 const result=zipSync(files,{level:6,mtime:new Date(2026,11,25,0,0,0)})
 await writeFile(zip+'.tmp',result)
 const digest=await inspectZip(zip+'.tmp',true)
 await rename(zip+'.tmp',zip)
 await writeFile(zip+'.sha256',digest+'  '+zip+'\n')
 console.log(digest,resolve(zip))
 console.log('Extracted and checked at',resolve(root))
}
