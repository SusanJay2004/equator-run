import * as T from 'three'
import {RNG,lerp,clamp} from './math'
import posters from '../assets/posters.webp'
import cloudSky from '../assets/sky.webp'

export const signText=[
 '南洋茶室','KAYA  &  CO.','深夜食堂','Little India','港湾车行','MALAM  24','星洲叻沙','ROTI  KING',
 '永安金铺','ALAMAK!','赤道唱片','Lucky Mart','林记肉骨茶','SOMA  •  08','椰风冰室','NOODLE  LAB',
 'MARINA  BAY','Singapore  •  SG','CHINATOWN','CHANGI  ✈','ORCHARD   RD','LITTLE  INDIA','EAST  COAST','RAFFLES  PL',
 '滨海湾花园','TANJONG  PORT','ISLAND   EXPY','BAYFRONT','EQUATOR   RUN','SEA   BREEZE','NEON   ARCADE','NIGHT   SHIFT',
 'SGR  0628','SG  888 R','LYN  1976','TAXI','PATROL','MARINA  LINE','HARBOUR   AIR','SINGAPORE',
 'MERIDIAN','SKYLINE','S U N D O W N','ORBIT   BANK','GARDEN   CITY','KOPI  KINGS','WAVE   98.6','BAY   CLUB',
 '↑  Bayfront','←  Orchard','→  Airport','↑  City Centre','↑  East Coast','←  Chinatown','Port   →','↑  Island Expy',
 'MRT   牛车水','MRT   滨海湾','MRT   樟宜','MRT   丹戎巴葛','MRT   花柏山','MRT   东海岸','JETTY    01','GARAGE    24H'
]
export function makeSigns(){
 const a=document.createElement('canvas');a.width=2048;a.height=2048
 const ctx=a.getContext('2d')!
 const themes=[['#ac2531','#fff3c0'],['#195452','#b2f2ba'],['#fbba4f','#2b1923'],['#451a57','#ffd2e6'],['#1e3649','#ffdf74'],['#d94925','#fff3dc'],['#086063','#fcf2bf'],['#f4dfb4','#b42d23']]
 for(let i=0;i<64;i++){
  ctx.save();ctx.translate(i%4*512,Math.floor(i/4)*128)
  const [bg,fg]=i>=56?['#142c39','#dcfff6']:i>=48?['#047768','#fffbe3']:i>=40?['#101e30','#e9fcff']:i<=34&&i>=32?['#ffbc39','#111a26']:i===35?['#fcdb37','#081327']:i===36?['#112440','#f6f6f7']:themes[i%8]
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=fg
  ctx.strokeStyle=fg;ctx.lineWidth=i>=48?4:2
  if(i<32||i>=48)ctx.strokeRect(8,8,496,112)
  const name=signText[i]
  ctx.font='900 '+(i<16?74:68)+'px "Barlow Condensed","Microsoft YaHei",Arial,sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,256,66,463)
  if(i>=56&&i<62){ctx.fillStyle='#f0454c';ctx.fillRect(9,108,494,10)}
  ctx.restore()
 }
 const tex=new T.CanvasTexture(a);tex.anisotropy=4;return tex
}
export function noiseTexture(){
 const size=512,rng=new RNG(701)
 const bytes=new Uint8Array(size*size*4),raw=Float32Array.from({length:size*size},()=>rng.next())
 function noise(x:number,y:number,cell:number){
  const u=x/cell,v=y/cell,i=Math.floor(u),j=Math.floor(v)
  const n=(a:number,b:number)=>raw[(a*cell&511)+(b*cell&511)*512]
  const f=(a:number)=>a*a*(3-2*a)
  return lerp(lerp(n(i,j),n(i+1,j),f(u-i)),lerp(n(i,j+1),n(i+1,j+1),f(u-i)),f(v-j))
 }
 for(let i=0;i<raw.length;i++){
  const x=i%size,y=i>>9,fn=(s:number)=>noise(x,y,s)
  const h=fn(64)*.4+fn(32)*.26+fn(16)*.17+fn(8)*.105+fn(4)*.065
  bytes[i*4]=raw[i]*255;bytes[i*4+1]=clamp((h-.5)*1.55+.5)*255
  bytes[i*4+2]=clamp(fn(8)*.42+fn(4)*.3+fn(2)*.16+raw[i]*.12)*255
  bytes[i*4+3]=255
 }
 const t=new T.DataTexture(bytes,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;t.anisotropy=4
 return t
}
export function loadPosters(){
 const t=new T.TextureLoader().load(posters);t.anisotropy=4;return t
}
export function loadSky(){return new T.TextureLoader().load(cloudSky)}
