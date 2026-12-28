import {saveProp} from './prop'
import {patch} from './sward'
for(let i=0;i<4;i++)saveProp('Turf'+i,patch(i))
