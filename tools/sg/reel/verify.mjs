// Run after master.mjs. Decode both exports, compare chapter centres with the
// uncompressed capture's JPEG witnesses, and check continuity inside each shot.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const [ffmpeg,source,master,preview='film/island.mp4']=process.argv.slice(2)
assert.ok(ffmpeg&&source&&master,'Expected the ffmpeg path, capture directory and downloadable MP4')
const {data:{points,fps},meta}=JSON.parse(readFileSync(join(source,'verified.json'),'utf8'))
assert.deepEqual([fps,points.length,meta.duration,meta.frames],[60,20,48,2880])
const run=(...args)=>execFileSync(ffmpeg,['-nostdin','-loglevel','error','-xerror','-threads','3',...args,'-'],
 {maxBuffer:64*1024*1024,windowsHide:true})
const N=160*90
const grey=(file,...flags)=>run('-i',file,...flags,'-an','-vf','scale=160:90:flags=area','-f','rawvideo','-pix_fmt','gray')
function difference(a,b){
 assert.equal(a.length,N);assert.equal(b.length,N)
 let total=0
 for(let i=0;i<N;i++)total+=Math.abs(a[i]-b[i])
 return total/N
}
const ref=points.map(([id,,,length],idx)=>{
 const file=String(idx+1).padStart(2,'0')+'-'+id+'-'+String(length>>1).padStart(3,'0')+'.jpg'
 return grey(join(source,file))
})
for(const [file,rate] of [[master,60],[preview,30]]){
 const video=grey(file,'-fps_mode','passthrough')
 const pcm=run('-i',file,'-vn','-ac','2','-ar','48000','-f','f32le')
 const stereo=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.byteLength/4)
 const duration=stereo.length/96000
 let peak=0,power=0
 for(const val of stereo){peak=Math.max(peak,Math.abs(val));power+=val*val}
 console.log(file,{fps:rate,frames:video.length/N,duration,peakDB:20*Math.log10(peak),rmsDB:10*Math.log10(power/stereo.length)})
 assert.equal(video.length,N*meta.duration*rate)
 assert.ok(Math.abs(duration-meta.duration)<.022&&peak<1&&power/stereo.length>.0001)
 let start=0,maxDelta=0,maxCentreError=0,maxFreeze=0
 const at=i=>video.subarray(i*N,i*N+N)
 for(const [index,[,,,length,label]] of points.entries()){
  const frames=length*rate/fps
  assert.ok(Number.isInteger(frames))
  const match=difference(ref[index],at(start+Math.floor(frames/2)))
  let streak=0,hold=0,delta=0
  for(let i=start+1;i<start+frames;i++){
   const d=difference(at(i-1),at(i))
   streak=d<.02?streak+1:0
   hold=Math.max(hold,streak)
   delta=Math.max(delta,d)
  }
  maxFreeze=Math.max(maxFreeze,hold)
  maxDelta=Math.max(maxDelta,delta)
  maxCentreError=Math.max(maxCentreError,match)
  console.log(label,start,frames,'centre',match.toFixed(2),'hold',hold,'step',delta.toFixed(3))
  start+=frames
 }
 assert.equal(start*N,video.length)
 console.log('maxima',{maxDelta,maxCentreError,maxFreeze})
 assert.ok(maxCentreError<10&&maxFreeze<rate*.31,'Check the chapter with the largest mismatch or hold')
}
