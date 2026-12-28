import './paper'
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import type {Entrance} from '../../src/sg/doorways'
import {floorPlan} from '../../src/sg/street/plan'
import {Kit} from '../../src/sg/street/kit'
import {letterpress} from '../../src/sg/street/letterpress'
import {printKey} from '../Sim/printKey'

const wk=process.env.EQUATOR_WORK!,dir=join(wk,'..','Equator','Content','IsleData','Stationery')
const doors:Entrance[]=JSON.parse(readFileSync(join(wk,'Doors.json'),'utf8'))
const samples=new Map<string,[Entrance,boolean]>()
for(const door of doors){
 const plan=floorPlan(door)
 const k=printKey(door,plan.place)
 if(!samples.has(k))samples.set(k,[door,false])
 if(plan.lift){
  const level=printKey(door,'apartment')
  if(!samples.has(level))samples.set(level,[door,true])
 }
}
const ids:Record<string,number>={}
const names=[...samples.keys()].sort()
const counts:Record<string,number>={}
names.forEach((n,i)=>{ids[n]=i+1;const key=n.split('/')[0];counts[key]=1+(counts[key]||0)})
console.log('Stationery',names.length,counts)
if(process.argv.includes('list'))process.exit(0)
mkdirSync(dir,{recursive:true})
const prev:Record<string,number>=existsSync(join(dir,'index.json'))?JSON.parse(readFileSync(join(dir,'index.json'),'utf8')):{}
for(const name of names){
 const out=join(dir,ids[name]+'.jpg')
 if(prev[name]===ids[name]&&existsSync(out)&&!process.argv.includes('refresh'))continue
 const [door,flat]=samples.get(name)!
 const plan=floorPlan(door,flat?'apartment':undefined)
 const a=letterpress(new Kit(plan),false)
 writeFileSync(out,a.image.toBuffer('image/jpeg',94))
 a.image.width=1;a.image.height=1
 a.dispose()
 if(ids[name]%32===0)console.log('Completed',ids[name],name)
}
writeFileSync(join(dir,'index.json'),JSON.stringify(ids))
console.log('Saved',names.length,'in',dir)
