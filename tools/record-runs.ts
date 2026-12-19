// From the repository root, run node --import tsx tools/record-runs.ts.
// Save the three computer-driven examples only if all routes pass validation.
import {neutral} from '../src/vehicles'
import {World} from '../src/world'
import {Game} from '../src/game'
import {pilotControls,racePath} from '../src/pilot'
import {playback} from '../src/timecard'
import {dist} from '../src/math'
import {writeFileSync} from 'node:fs'
const w=new World(),studio:string[]=[]
for(const i of [0,1,2]){
 const g=new Game(w)
 g.prefs.weather=i===1?1:3
 g.profile.model=[0,2,3][i]
 g.profile.callsign=['米娅','哈米','沈渡'][i]
 g.hour=[18.43,9.28,22.4][i];g.wet=[.96,.13,.89][i]
 g.startJob('race',i)
 const j=g.job!
 let k=neutral()
 for(let n=0;g.job&&n<(j.limit+20)*90;n++){
  if(n%4===0)k=pilotControls(g.p,racePath(w,g.p,j.points,j.index),[32,37,39][i],-4.95)
  g.update(k,1/90)
 }
 const a=g.lastRun
 if(!a)throw Error('Invalid drive on track '+i)
 const errors=j.ghost.map(([x,z],t)=>dist({x:x/10,z:z/10},playback(a,t===j.ghost.length-1?j.elapsed:t/10))).sort((a,b)=>b-a)
 console.log(i,g.result.copy,{knots:a.path.length,bytes:a.code.length,max:errors[0],p95:errors[Math.floor(errors.length*.05)]})
 studio.push(a.code)
}
writeFileSync('src/studioLaps.ts','// Reference laps driven at 90 Hz through live traffic by tools/record-runs.ts.\nexport const studioRuns=[\n'+studio.map(s=>" '"+s+"'").join(',\n')+'\n]\n')
