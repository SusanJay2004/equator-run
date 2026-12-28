// Use the same keys as JourneyMap.filter in the Windows client.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {places,byId,modeLabel,shelves} from '../../src/sg/places'
import {gps} from '../../src/sg/atlas'
import {gunzipSync} from 'node:zlib'

const source='© OpenStreetMap contributors, ODbL 1.0'
const checked=process.argv.includes('--check')
const points=new Set<string>()
const features=places.map(q=>{
 const {id,title,en,mode,group}=q
 const {latitude,longitude}=gps(q)
 assert.ok(latitude>1.1&&latitude<1.5&&longitude>103.5&&longitude<104.2,id)
 assert.ok(!points.has(id)&&byId(id)?.id===id,id)
 assert.ok(title&&en&&group&&modeLabel[mode],id)
 assert.match(id,/^[a-z0-9-]+(?:=\d+)?$/)
 points.add(id)
 return {type:'Feature',id,
  geometry:{type:'Point',coordinates:[+longitude.toFixed(6),+latitude.toFixed(6)]},
  properties:{name:title,english:en,group,mode:modeLabel[mode],search:id,attribution:source}}
})
const geo={type:'FeatureCollection',name:'赤道 2070 · EQUATOR RUN',attribution:source,license:'https://opendatacommons.org/licenses/odbl/1-0/',features}
const groups=[...new Set([...shelves,...places.map(p=>p.group)])].filter(g=>places.some(p=>p.group===g))
const lines=[
 '# 赤道 2070 · 全岛入口','',
 '在 Windows 客户端按 **M** 打开地图，按 **F** 输入表内的检索词，也可以用 **Ctrl+V** 粘贴。选中结果后按一次 **Enter** 结束输入，再按 **Enter** 前往，或按 **E** 导航。'+points.size+' 个入口也能在 [GeoJSON 地图](places.geojson) 上查看。','',
 '坐标取自角色、车辆或镜头的起始点。比如“滨海湾金沙”从对岸看酒店，“空中花园”才在楼顶。空中、水上、轨道和演出地点可能共用平面位置。请勿将这些坐标用于实际导航。','',
 groups.map(g=>'['+g+'](#'+g+')').join(' · '),'',
 '地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) · [处理说明](geography.md) · [返回首页](../README.md)'
]
for(const g of groups){
 lines.push('','## '+g,'','| 游戏入口 | English | 检索词 | 出发方式 | 对照地图（纬度，经度） |','|---|---|---|---|---|')
 for(const {geometry:{coordinates:[x,z]},properties:p} of features){
  if(p.group!==g)continue
  const ref='https://www.openstreetmap.org/?mlat='+z+'&mlon='+x+'#map=18/'+z+'/'+x
  const plain=(s:string)=>s.replaceAll('|','·')
  lines.push('| '+plain(p.name)+' | '+plain(p.english)+' | `'+p.search+'` | '+p.mode+' | ['+z.toFixed(5)+', '+x.toFixed(5)+']('+ref+') |')
 }
}
lines.push('','索引由 [places.ts](../src/sg/places.ts) 生成。更新入口后运行 `node --import tsx tools/sg/locations.ts`。')
await mkdir('docs',{recursive:true})
for(const [name,data] of [['docs/places.geojson',JSON.stringify(geo,null,1)],['docs/places.md',lines.join('\n')]]){
 const content=data+'\n'
 if(checked)assert.equal((await readFile(name,'utf8')).replaceAll('\r\n','\n')===content,true,'Stale index '+name)
 else await writeFile(name,content)
}
console.log(checked?'Checked':'Exported',features.length,'map entries in',groups.length,'groups')
if(process.argv.includes('--stats')){
 const {loadCity}=await import('./read')
 const a=loadCity()
 const parts=JSON.parse(gunzipSync(await readFile('assets/passages.sgp')).toString('utf8'))
 const kinds=Array.from({length:12},(_,kind)=>({kind,paths:0,metres:0}))
 for(const {kind,points:p} of a.streets){
  const row=kinds[kind]
  row.paths++
  for(let j=2;j<p.length;j+=2)row.metres+=Math.hypot(p[j]-p[j-2],p[j+1]-p[j-1])
 }
 console.table(kinds.map(r=>({...r,metres:Math.round(r.metres)})))
 console.log(JSON.stringify({paths:a.streets.length,names:a.names.filter(Boolean).length,
  areas:a.areas.length,buildingParts:a.towers.length,volumeIds:new Set(a.towers.map(t=>t.id)).size,
  points:a.posts.length,profiles:a.profiles.size,podiums:parts.length,locations:features.length},null,2))
}
