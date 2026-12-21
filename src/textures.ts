import * as T from 'three'
import {RNG,lerp,clamp} from './math'
import pearl from '../assets/pearl-tide.webp'
import films from '../assets/rivoli.webp'
import sleeves from '../assets/club-sleeves.webp'
import posters from '../assets/posters.webp'
import cloudSky from '../assets/sky.webp'
import interiors from '../assets/interiors.webp'
import workshops from '../assets/river-workshops.webp'
import amberArcade from '../assets/amber-arcade.webp'
import {amberInk} from './amberInk'
import nightlife from '../assets/river-nightlife.webp'
import arcades from '../assets/arcades.webp'
import galleria from '../assets/galleria.webp'
import paving from '../assets/paving.webp'
import diwali from '../assets/diwali.webp'
import porcelain from '../assets/porcelain.webp'
import fanlights from '../assets/fanlights.webp'
import murals from '../assets/murals.webp'
import {kitchens} from './tasting'
import food from '../assets/food.webp'
import malam from '../assets/pasarmalam.webp'
import {plates} from './nightMenu'
import {riverInk} from './riverInk'
import {businesses} from './retail'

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
 const a=document.createElement('canvas');a.width=3072;a.height=3456
 const ctx=a.getContext('2d')!
 ctx.scale(.75,.75)
 const themes=[['#ac2531','#fff3c0'],['#195452','#b2f2ba'],['#fbba4f','#2b1923'],['#451a57','#ffd2e6'],['#1e3649','#ffdf74'],['#d94925','#fff3dc'],['#086063','#fcf2bf'],['#f4dfb4','#b42d23']]
 for(let i=0;i<64;i++){
  ctx.save();ctx.translate(i%8*512,Math.floor(i/8)*128)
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
 const palettes=[
  ['#276458','#ffedb5'],['#a92526','#ffe9ac'],['#e6e0c9','#14624b'],['#291737','#fcaad9'],
  ['#182b53','#e4ddab'],['#78221e','#ffd16b'],['#fac151','#5b2b23'],['#164759','#efd5aa'],
  ['#f5cc99','#822a18'],['#73372c','#ebd17a'],['#225d70','#d9e6cf'],['#372b5a','#ffd277'],
  ['#3e154b','#ffeeae'],['#f8eac2','#652a24'],['#2c5482','#f9e1be'],['#9f1e36','#ffd5da']
 ]
 businesses.forEach(([name,subtitle,kind],i)=>{
  const luxury=i>=48&&i<56,heritage=i<32
  ctx.save();ctx.translate(i%8*512,1024+Math.floor(i/8)*128)
  const [bg,fg]=luxury?['#18202d','#ffeada']:palettes[kind+((i>>3)%2)*8]
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,128)
  ctx.fillStyle=ctx.strokeStyle=fg
  if(heritage||i>=56){
   ctx.lineWidth=2;ctx.strokeRect(7,7,498,114)
   for(const x of [15,497])for(const y of [15,113])ctx.fillRect(x-4,y-4,8,8)
  }else if(i<48){
   for(const x of [29,483])for(let j=0;j<4;j++){
    ctx.beginPath();ctx.ellipse(x,64,17,4,j*Math.PI/4,0,Math.PI*2);ctx.stroke()
   }
  }
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='900 '+(heritage?66:68)+'px '+(heritage&&(i&8)?'"KaiTi", "STKaiti", serif':luxury?'Georgia, serif':'"Barlow Condensed","Microsoft YaHei",sans-serif')
  ctx.fillText(heritage?Array.from(name).join(' '):name,256,50,heritage?428:395)
  ctx.font='bold 23px "Space Grotesk",Arial,sans-serif';ctx.fillText(subtitle,256,99,443)
  ctx.restore()
 })
 riverInk(ctx)
 amberInk(ctx)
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
 const c=document.createElement('canvas')
 document.documentElement.style.setProperty('--sleeves','url("'+sleeves+'")')
 c.width=1536;c.height=3840
 const t=new T.CanvasTexture(c);t.anisotropy=4
 const g=c.getContext('2d')!
 for(const [src,y,h] of [[posters,0,1024],[films,1024,768],[pearl,1792,768],[sleeves,2560,1280]] as const){
  const img=new Image()
  img.onload=()=>{g.drawImage(img,0,y,1536,h);t.needsUpdate=true}
  img.src=src
 }
 return t
}
export function loadSky(){return new T.TextureLoader().load(cloudSky)}
export function loadInteriors(){
 const c=document.createElement('canvas')
 c.width=1254;c.height=4074
 const t=new T.CanvasTexture(c);t.anisotropy=8
 const g=c.getContext('2d')!
 for(const [src,y,h] of [[interiors,0,1254],[workshops,1254,940],[nightlife,2194,940],[amberArcade,3134,940]] as const){
  const img=new Image()
  img.onload=()=>{
   g.drawImage(img,0,y,1254,h)
   if(src===nightlife){
    // The juice counter and gallery have slightly wider framing than the noodle bar.
    const cuts=[0,544,1025,1448]
    for(let i=0;i<3;i++)g.drawImage(img,cuts[i]+2,1,cuts[i+1]-cuts[i]-4,268,i*418,y,418,235)
   }
   t.needsUpdate=true
  }
  img.src=src
 }
 return t
}
export function loadGalleria(){
 // Keep both sets in the same sampler on minimum-spec WebGL2.
 const c=document.createElement('canvas')
 c.width=1254;c.height=2508
 const t=new T.CanvasTexture(c);t.anisotropy=8
 const g=c.getContext('2d')!
 for(const [i,src] of [galleria,arcades].entries()){
  const img=new Image()
  img.onload=()=>{g.drawImage(img,0,i*1254,1254,1254);t.needsUpdate=true}
  img.src=src
 }
 return t
}
export function loadPaving(){
 const t=new T.TextureLoader().load(paving);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
export function loadFestival(){
 // All of the small architectural insets share one WebGL texture unit.
 const c=document.createElement('canvas')
 c.width=1536;c.height=3072
 const t=new T.CanvasTexture(c);t.anisotropy=4
 const g=c.getContext('2d')!
 for(const [i,src] of [diwali,porcelain,fanlights].entries()){
  const img=new Image()
  img.onload=()=>{g.drawImage(img,0,i*1024,1536,1024);t.needsUpdate=true}
  img.src=src
 }
 return t
}
export function loadMurals(){
 const t=new T.TextureLoader().load(murals);t.anisotropy=8;return t
}
export function loadFood(){
 document.documentElement.style.setProperty('--dishes','url("'+food+'")')
 const c=document.createElement('canvas')
 c.width=1536;c.height=2816
 const g=c.getContext('2d')!
 const t=new T.CanvasTexture(c);t.anisotropy=4
 const img=new Image()
 img.onload=()=>{g.drawImage(img,0,0,1536,1024);t.needsUpdate=true}
 img.src=food
 document.documentElement.style.setProperty('--malam','url("'+malam+'")')
 const fair=new Image()
 fair.onload=()=>{g.drawImage(fair,0,1408,1536,1024);t.needsUpdate=true}
 fair.src=malam
 g.textAlign='center';g.textBaseline='middle'
 for(const [i,[name,english,price,color]] of plates.entries()){
  const x=i%3*512,y=2432+Math.floor(i/3)*192
  const tint='#'+color.toString(16).padStart(6,'0')
  g.fillStyle=tint;g.fillRect(x,y,512,192)
  g.fillStyle=g.strokeStyle='#ffe39a';g.lineWidth=3
  g.strokeRect(x+9,y+9,494,174)
  g.fillRect(x+377,y+17,118,158)
  g.font='bold 71px "KaiTi","Microsoft YaHei",serif';g.fillText(name,x+191,y+77,343)
  g.font='bold 34px Arial';g.fillText(english,x+191,y+143,331)
  g.fillStyle=tint;g.font='bold 34px Arial';g.fillText('S$',x+436,y+51)
  g.font='bold 93px "Barlow Condensed",Arial';g.fillText(String(price),x+436,y+122,94)
 }
 for(const {meal,i} of kitchens){
  const x=i%3*512,y=1024+Math.floor(i/3)*128
  g.fillStyle='#ffdda2';g.fillRect(x,y,512,128)
  const tint=['#983625','#633154','#623122','#11476a','#106e64','#93332c','#2b582d','#7f441e'][i]
  g.fillStyle=tint;g.fillRect(x+6,y+6,500,116)
  g.fillStyle='#ffd190';g.fillRect(x+389,y+12,109,104)
  g.font='800 64px "Microsoft YaHei",sans-serif';g.fillStyle='#fff0ca';g.fillText(meal.name,x+197,y+48,349)
  g.font='bold 26px "Space",Arial';g.fillStyle='#ffe3a0';g.fillText(meal.english,x+197,y+99,349)
  g.fillStyle=tint;g.font='900 24px Arial';g.fillText('S$',x+444,y+36)
  g.font='bold 69px "Barlow Condensed",Arial';g.fillText(String(meal.price),x+444,y+79,84)
 }
 return t
}
