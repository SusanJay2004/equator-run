// Run after render.mjs and audio.py. Derive chapter timings from the recorded frames.
import {execFileSync} from 'node:child_process'
import {mkdir,readFile,readdir,stat} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const [ffmpeg,session,audio,output]=process.argv.slice(2)
const name='Equator-Run-2070.mp4'
const input=resolve(session,name)
const final=resolve(output,name)
assert.notEqual(input,final)
const {data,meta}=JSON.parse(await readFile(resolve(session,'verified.json'),'utf8'))
assert.deepEqual([data.fps,meta.frames,meta.duration,data.points.length],[60,2880,48,20])
assert.equal((await stat(input)).size,meta.length)
const chapter=[],frames=[]
let n=0
for(const [,,,length] of data.points){
 chapter.push(String(n/60))
 frames.push(n+Math.floor(length/2))
 n+=length
}
const run=(...args)=>execFileSync(ffmpeg,['-nostdin','-loglevel','error','-y','-threads','4',...args],{stdio:'inherit',windowsHide:true})
await mkdir(output,{recursive:true})
const previews=resolve(output,'frames')
await mkdir(previews,{recursive:true})
const flags=['-map_metadata','-1','-movflags','+faststart']
run('-i',input,'-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','224k',...flags,final)
console.log('Master', (await stat(final)).size)
run('-ss','46.3','-i',input,'-frames:v','1','-q:v','2',resolve(output,'poster.jpg'))
// Crop above the burned-in caption and centre on the subject for small screens.
const picks=frames.map(k=>'eq(n\\,'+k+')').join('+')
run('-i',input,'-an','-vf','select='+picks+',crop=1472:828:224:0,scale=352:198:flags=lanczos',
 '-fps_mode','passthrough','-c:v','libwebp','-quality','86',resolve(previews,'%02d.webp'))
assert.equal((await readdir(previews)).filter(s=>/^\d\d\.webp$/.test(s)).length,20)
console.log('Chapters',chapter.join(','))
run('-i',final,'-vf','fps=30,scale=1280:720:flags=lanczos,setsar=1','-fps_mode','cfr',
 '-force_key_frames',chapter.join(','),'-c:v','libx264','-preset','slow','-crf','19',
 '-maxrate','3900k','-bufsize','7200k','-pix_fmt','yuv420p','-threads','4',
 '-c:a','aac','-b:a','160k',...flags,resolve(output,'island.mp4'))
console.log('Online', (await stat(resolve(output,'island.mp4'))).size)
