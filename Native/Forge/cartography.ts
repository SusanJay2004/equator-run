import {copyFileSync,mkdirSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {cityMap,surveyFiles} from '../Sim/world'
const work=process.env.EQUATOR_WORK!
const root=process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content')
const folder=join(root,'IsleData','Survey')
mkdirSync(folder,{recursive:true})
for(const file of surveyFiles){
 const src=join('assets',file),dst=join(folder,file)
 copyFileSync(src,dst)
 if(!readFileSync(src).equals(readFileSync(dst)))throw Error('data '+file)
}
const city=cityMap(folder)
console.log('survey',city.cells.size,'cells,',city.streets.length,'streets')
