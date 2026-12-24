import {run} from './harness.mjs'
const list=process.argv.slice(2).length?process.argv.slice(2).map(a=>a.split(',').map(Number)):[[0,-4600,58300], [532,140,2820],[-3300,3390,1710],[-18835,-6390,431],[-8733,-2010,503], [-131,300,907],[300,-99,259]]
await run('tools/sg/survey.ts',async(p,shot)=>{
 await p.waitForFunction(()=>typeof window.survey==='function',null,{timeout:65000})
 for(const [x,z,w] of list){
  await p.evaluate(a=>window.survey(...a),[x,z,w,w<50000]);await shot('map'+x+'_'+z+'_'+w)
 }
},1320,852,'survey')
