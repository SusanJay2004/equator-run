import './paper'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {loadCity} from '../../tools/sg/read'
import {addresses,placeOf,type Entrance} from '../../src/sg/doorways'
import {floorPlan} from '../../src/sg/street/plan'

const world=loadCity()
const list:Entrance[]=[]
const names=new Map<string,number>()
const ids=new Set<string>(),summary:Record<string,number>={}
const floors=new Set<number>()
for(const t of world.towers)for(const d of addresses(world,t)){
 if(ids.has(d.id))continue
 ids.add(d.id)
 list.push(d)
 const kind=placeOf(d)
 const plan=floorPlan(d)
 if(!Number.isFinite(plan.width)||!Number.isFinite(plan.height)||!Number.isFinite(plan.depth))throw Error('invalid plan')
 summary[kind]=(summary[kind]||0)+1
 names.set(d.title,1+(names.get(d.title)||0))
 floors.add(d.floor)
}
writeFileSync(join(process.env.EQUATOR_WORK!,'Doors.json'),JSON.stringify(list))
console.log('Sites',world.towers.length,'doors',list.length,'brands',names.size,'floors',floors.size,Math.max(...floors))
console.log('Room plans',JSON.stringify(summary))
console.log('Common',JSON.stringify([...names].sort((a,b)=>b[1]-a[1]).slice(0,12)))
