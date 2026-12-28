// Build the two local guide maps directly from the same road and shoreline
// vectors as M. No tile service, browser API or external geocoder is used.
import './paper'
import {drawChart,canvas} from '../../src/sg/mapInk'
import {loadCity} from '../../tools/sg/read'
import {places,modeLabel} from '../../src/sg/places'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const a=loadCity()
const tiles=[
 {id:'isle',left:-28800,top:-21600,right:27200,bottom:12000,width:2800},
 {id:'bay',left:-8400,top:-4860,right:5600,bottom:3540,width:2800}
]
const tab=Object.fromEntries(places.map(q=>[q.id,[Math.round(q.x),Math.round(q.z)]]))
mkdirSync('docs/native',{recursive:true})
for(const t of tiles){
 const {width,id}=t,h=width*.6,ctx=canvas(width,h)
 assert.equal((t.right-t.left)/(t.bottom-t.top),width/h)
 drawChart(ctx,a,t,{grid:true})
 const image=(ctx.canvas as unknown as {toBuffer(mime:string,quality:number):Buffer}).toBuffer('image/webp',87)
 writeFileSync('docs/native/roads-'+id+'.webp',image)
 const n=places.filter(q=>q.x>=t.left&&q.x<t.right&&q.z>=t.top&&q.z<t.bottom).length
 if(id==='isle')assert.equal(n,places.length)
 console.log(id,n,image.length)
}
const list=places.map(p=>[p.id,p.title,p.en,p.group,...tab[p.id],modeLabel[p.mode]])
writeFileSync('docs/native/guide.js','// © OpenStreetMap contributors · ODbL 1.0 · see docs/geography.md\n'+
 'const guide='+JSON.stringify({tiles,list})+';\n')
