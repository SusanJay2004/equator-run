// Inputs come from prints.mjs (both orientations) and castPrint.mjs.
// These are unlabelled native WebGL frames, without HUD or film lettering.
import {join} from 'node:path'
import {readFile,writeFile,rename,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'

const [wide,phone,cast,output]=process.argv.slice(2)
assert.ok(wide&&phone&&cast&&output,'Specify the landscape, portrait, ensemble and output directories')
const root='Singapore-2070-4K'
const desktop=[
 [cast,'crew-street','Robinson-Crew'],[cast,'crew-sands','Bay-Crew'],
 [wide,'01-sands','Marina-Bay'],[wide,'03-nus','University-Town'],
 [wide,'04-ntu','The-Hive'],[wide,'08-merlion','Merlion-Park'],
 [wide,'10-robinson','Kite-900R'],[wide,'11-robinson','Orchid-V12'],
 [wide,'14-sentosa','Siloso'],[wide,'16-market','Lau-Pa-Sat']
]
const mobile=[
 [phone,'02-merlion','Lan'],[phone,'05-jewel','Jewel'],
 [phone,'06-street','Hami'],[phone,'09-street','McCallum-Street'],
 [phone,'12-uss','Sentosa'],[phone,'13-sentosa','Mia'],
 [phone,'15-gardens','Supertrees'],[phone,'17-street','Shen']
]
const items={},digests=new Set()
const checksum=file=>createHash('sha256').update(file).digest('hex')
for(const [type,entries,w,h] of [['Desktop',desktop,3840,2160],['Phone',mobile,2160,3840]]){
 for(const [i,[folder,name,caption]] of entries.entries()){
  const bytes=await readFile(join(folder,name+'.png'))
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.equal(bytes.readUInt32BE(16),w,name)
  assert.equal(bytes.readUInt32BE(20),h,name)
  assert.equal(bytes.subarray(-8,-4).toString(),'IEND',name)
  digests.add(checksum(bytes))
  const key=type+'/'+String(i+1).padStart(2,'0')+'-'+caption+'.png'
  items[root+'/'+key]=bytes
  console.log(key,w,h,bytes.length)
 }
}
assert.equal(digests.size,18)
items[root+'/THIRD_PARTY_NOTICES.md']=await readFile('THIRD_PARTY_NOTICES.md')
items[root+'/README.txt']=Buffer.from(`赤道 2070   /   EQUATOR RUN
https://susanjay2004.github.io/equator-run/

Desktop   3840 × 2160  ·  10 张横幅
Phone     2160 × 3840  ·   8 张竖幅

拍摄地点从南大到滨海湾，人物与场景由游戏实时渲染器生成。
两张合影使用专门的站位和摄影机。游戏中按 P 可以自己取景。

Map data © OpenStreetMap contributors (ODbL)
https://www.openstreetmap.org/copyright
Terrain, other data and model credits are listed in THIRD_PARTY_NOTICES.md.
`.replaceAll('\n','\r\n'))
await mkdir(output,{recursive:true})
const file=join(output,root+'.zip')
const packed=zipSync(items,{level:0,mtime:new Date(2026,11,26,0,0,0)})
await writeFile(file+'.tmp',packed)
const bytes=await readFile(file+'.tmp'),roundtrip=unzipSync(bytes)
assert.deepEqual(Object.keys(items).sort(),Object.keys(roundtrip).sort())
for(const name of Object.keys(items))assert.ok(items[name].equals(roundtrip[name]),name)
await rename(file+'.tmp',file)
console.log('Checked',digests.size,'4K PNGs',file,bytes.length,'bytes',checksum(bytes))
