import {sapling} from './nursery'
import {saveProp} from './prop'
for(let k=0;k<10;k++){
 const family=k<4?k:(k-4)%3
 const variant=k<4?0:1+Math.floor((k-4)/3)
 saveProp('Tree'+k,sapling(family,variant))
}
