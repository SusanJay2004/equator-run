import {Output,Mp4OutputFormat,WebMOutputFormat,BufferTarget,CanvasSource,AudioBufferSource,canEncodeAudio,canEncodeVideo} from 'mediabunny'
import type {Soundscape} from './audio'
import type {Matinee} from './matinee'
import {scanNegative,frameInterval,movieFps} from './filmClock'

const bitrate=8_810_000
const audioSpec={sampleRate:48000,numberOfChannels:2,bitrate:160000}
export function frameSupport(mixed=false){
 return typeof VideoEncoder!=='undefined'&&(!mixed||typeof AudioEncoder!=='undefined'&&typeof OfflineAudioContext!=='undefined')
}
async function choose(width:number,height:number,mixed:boolean){
 const size={width,height,bitrate}
 for(const [video,audio] of [['avc','aac'],['vp8','opus']] as const){
  const ok=await Promise.all([canEncodeVideo(video,size),mixed?canEncodeAudio(audio,audioSpec):true]).catch(()=>[false])
  if(ok.every(Boolean))return {video,audio}
 }
}

export async function startFilm(plate:HTMLCanvasElement,film:Matinee,audio:Soundscape|undefined,onError:()=>void){
 if(!frameSupport(!!audio))return
 const codecs=await choose(plate.width,plate.height,!!audio)
 if(!codecs)return
 const mp4=codecs.video==='avc'
 const target=new BufferTarget()
 const out=new Output({target,format:mp4?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat()})
 const video=new CanvasSource(plate,{codec:codecs.video,bitrate,latencyMode:'realtime',keyFrameInterval:1.5})
 const music=audio?new AudioBufferSource({codec:codecs.audio,bitrate:audioSpec.bitrate}):undefined
 out.addVideoTrack(video,{frameRate:movieFps})
 if(music)out.addAudioTrack(music)
 let frames=0,cancelled=false,failed=false
 const plan=scanNegative(film)
 const cancel=()=>{
  if(cancelled)return
  cancelled=true
  void out.cancel().catch(()=>{})
 }
 try{await out.start()}catch{cancel();return}
 // Render the stereo mix in parallel with capture. The audio source and the
 // camera can run at different speeds. Their timestamps use one film clock.
 const sound=audio&&music?audio.dubFilm(plan).then(async buffer=>{
  if(cancelled)return
  await music.add(buffer)
  music.close()
 }).catch(()=>{failed=true;if(!cancelled)onError()}):undefined
 return {
  mixed:!!sound,cancel,
  add(){
   const i=frames++
   return video.add(i*frameInterval,frameInterval)
  },
  async finish(){
   if(!frames||frames!==plan.frames.length||failed)throw Error('Missing picture frames')
   video.close()
   await sound
   if(failed||cancelled)throw Error('Missing soundtrack')
   await out.finalize()
   const buffer=target.buffer
   if(!buffer?.byteLength)throw Error('No encoded film')
   return new Blob([buffer],{type:mp4?'video/mp4':'video/webm'})
  }
 }
}
export type Writer=NonNullable<Awaited<ReturnType<typeof startFilm>>>
