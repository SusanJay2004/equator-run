import {join} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'
import {requiredLooks} from '../Sim/sportStyles'
import {garb,aliases} from './tailor'
const out=join(process.env.EQUATOR_WORK!,'Cast')
mkdirSync(out,{recursive:true})
const summary=[]
const sports=process.argv.includes('teams')
const wardrobe=process.argv.includes('base')?[0]:[0,1,2,3,4,5,6,7]
for(const [i,alias] of aliases.entries())for(const kit of sports?requiredLooks(i):wardrobe){
 const name=alias+(kit?'K'+kit:'')
 const {payload,affected,...rest}=garb(i,kit)
 const key='Suit'+name
 writeFileSync(join(out,key+'.era'),payload)
 summary.push({name,bytes:payload.length,...rest})
 console.log(name,payload.length,rest.tris,'triangles',rest.labels,'patch points',affected.size,'joints')
}
writeFileSync(join(out,sports?'teams.json':'wardrobe.json'),JSON.stringify(summary,null,2))
