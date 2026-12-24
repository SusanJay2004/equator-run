import {Matinee,type ProductionSound} from './matinee'

export const movieFps=30
export const frameInterval=1/movieFps
export const substeps=3
const input={gas:0,steer:0,brake:false} as const
export type CueTime={at:number;effect:ProductionSound}
export type NegativeFrame={clock:number;speed:number;steer:number;skid:number;rate:number}
export type Negative={id:number;frames:NegativeFrame[];sounds:CueTime[];duration:number}

// This dry run goes through the same cuts, slip frames and final freeze as
// the camera. Never consume or rewind the screening the player is watching.
export function scanNegative(f:Matinee):Negative{
 if(!f.replay||!f.source)throw Error('A recording needs a completed film')
 const film=new Matinee(f.id,f.assisted,f.version,f.source,f.location)
 const sounds:CueTime[]=[],frames:NegativeFrame[]=[]
 for(let n=0;n<movieFps*160&&!film.end;n++){
  for(let i=0;i<substeps&&!film.end;i++){
   film.tick(input,frameInterval/substeps)
   for(const effect of film.signals)sounds.push({at:frames.length*frameInterval,effect})
   film.signals.length=0
  }
  if(film.first||film.end)continue
  const {speed,steering,skid}=film.pose()
  frames.push({clock:film.elapsed,speed,steer:steering,skid,rate:film.playbackRate})
 }
 if(!film.end||!frames.length)throw Error('Invalid film length')
 return {id:f.id,frames,sounds,duration:frames.length*frameInterval}
}
