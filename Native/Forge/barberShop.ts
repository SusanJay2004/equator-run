import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {guides,uncovered} from './barber'
import {cuts} from '../../src/wardrobe'

for(const id of uncovered){
 const locks=guides(id)
 writeFileSync(join(process.env.EQUATOR_WORK!,'Cast','Civic'+id+'.json'),JSON.stringify({locks,style:cuts[id][1]}))
 console.log(id,'guides',locks.length)
}
