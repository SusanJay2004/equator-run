import {outfit,carried} from './outfit'
import {saveCoach} from './coachbuild'
import {graded,ready} from './grade'
import {saveHeads} from './cameo'
const args=process.argv.slice(2)

async function sew(){
 await ready
 const levels=[2,1,0].filter(i=>!args.length||args.includes(String(i)))
 if(levels.length)for(let who=0;who<16;who++){
  const master=outfit(who,2)
  for(const lod of levels){
   const {key,bones,parts}=graded(master,who,lod)
   saveCoach(key,bones,parts)
  }
 }
 if(!args.length||args.includes('kit')){
  const {key,bones,parts}=outfit(8,2,true)
  saveCoach(key,bones,parts)
  carried()
 }
 if(!args.length||args.includes('heads'))saveHeads()
}
sew().catch(err=>{console.error(err);process.exitCode=1})
