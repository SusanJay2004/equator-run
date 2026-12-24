import type {Game} from './game'
import type {City} from './scene'
import {moments,photoBounds,reels,shutters} from './riverFilm'
import {clock,pad} from './math'

export const emulsions=[
 {name:'原色',effect:'none'},
 {name:'蜜糖',effect:'sepia(0.29) saturate(1.38) brightness(1.07) contrast(.938)'},
 {name:'月光',effect:'saturate(.796) hue-rotate(14deg) contrast(1.156)'},
 {name:'银盐',effect:'grayscale(1) contrast(1.16) brightness(1.086)'}
]
export const develop=(width:number,height:number)=>{
 const c=document.createElement('canvas')
 c.width=width;c.height=height
 const p=c.getContext('2d',{alpha:false})!
 p.imageSmoothingQuality='high'
 return p
}
const save=(url:string,file:string)=>{
 const a=document.createElement('a')
 a.href=url;a.download='Equator-Run-'+file+'.png';a.click()
}
export const png=(img:HTMLCanvasElement,file:string)=>img.toBlob(blob=>{
 if(!blob)return
 const url=URL.createObjectURL(blob)
 save(url,file);setTimeout(()=>URL.revokeObjectURL(url),30000)
},'image/png')
export function proof(c:HTMLCanvasElement){
 for(const [width,height,quality] of [[540,360,.81],[510,340,.743],[420,280,.694],[360,240,.587],[300,200,.52]]){
  const ctx=develop(width,height)
  ctx.drawImage(c,0,0,width,height)
  const s=ctx.canvas.toDataURL('image/jpeg',quality)
  if(s.startsWith('data:image/jpeg;base64,')&&s.length<58000)return s
 }
 return ''
}
export function renderRoll(city:City,g:Game,dt:number){
 const a=g.cruise!
 const light=g.state
 light.hour=a.hour;light.flash=light.damage=light.boost=light.rain=0
 light.wet=a.reel?.514:.088
 city.draw(g.p,g.traffic,g.parked,light,dt,true,false,g)
}
export function takePicture(city:City,g:Game){
 const a=g.cruise
 if(!a||a.flash>0||a.over)return
 const before=a.frames[a.shot]
 a.capture()
 if(!a.pending&&!a.click)return
 const d=city.display,quality=d.quality,scale=d.scale
 try{
  // The high resolution pass uses the same virtual gate for a phone
  // and a wide monitor. Read it synchronously before WebGL swaps buffers.
  d.resize(2,1,[1575,1050])
  renderRoll(city,g,0)
  const c=d.canvas,r=photoBounds(c.width,c.height),p=develop(1440,960)
  p.drawImage(c,r.x,r.y,r.w,r.h,0,0,1440,960)
  if(a.pending){
   const i=a.pending.frame,s=proof(p.canvas)
   if(!s)throw Error('Cannot encode frame')
   a.large[i]=p.canvas.toDataURL('image/jpeg',.972);a.proofs[i]=s
  }else{
   png(p.canvas,'River-'+(a.reel?'Night':'Day')+'-'+pad(a.clock)+'-'+pad(a.clock*100%100))
   a.say('已拍摄一张独立照片')
  }
  g.sound('snap')
 }catch{
  if(a.pending)a.frames[a.shot]=before
  a.say('冲印失败，请按 R 重拍')
 }finally{
  a.pending=undefined;a.click=false
  d.resize(quality,scale)
 }
}
type Lab=Pick<Game,'profile'|'riverRoll'|'showArchive'|'filmReel'|'galleryCover'|'grade'|'save'>&{scenes?:typeof moments}
type Negative={key:number;src:string;score:number;name:string;minute:string;en:string}
function latest(g:Lab,k:number){
 const a=g.riverRoll,j=k%6
 return !g.showArchive&&a?.reel===Math.floor(k/6)&&a?.proofs[j]?a:undefined
}
export function negative(g:Lab,k:number,full=false):Negative{
 const a=latest(g,k),i=k%6,s=(g.scenes??moments)[k],roll=g.profile.river
 const src=a?(full?a.large:a.proofs)[i]:roll.photos[k]
 return {key:k,src,score:a?a.frames[i]!.points:roll.best[k],
  name:s.name,en:s.title,minute:clock(reels[Math.floor(k/6)].hour+s.at*(k>=6?.01191:.021))}
}
export function stripOf(g:Lab,full=false){return shutters.map(i=>negative(g,g.filmReel*6+i,full))}
export function coverKey(g:Lab){
 const a=stripOf(g),book=g.profile.river
 return (a.find(f=>f.key===g.galleryCover&&f.src)||a.find(f=>f.key===book.pick&&f.src)||a.find(f=>f.src)||a[0]).key
}
async function printImage(s:string){
 if(!s)return
 const x=new Image()
 await new Promise<void>((resolve,reject)=>{x.onload=()=>resolve();x.onerror=reject;x.src=s})
 return x
}
type Ink=CanvasRenderingContext2D
function colour(c:Ink,img:HTMLImageElement,x:number,y:number,w:number,h:number,grade:number){
 c.save()
 c.filter=emulsions[grade].effect
 c.drawImage(img,x,y,w,h)
 c.restore()
}
export async function printOne(g:Lab){
 const f=negative(g,coverKey(g),true)
 const img=await printImage(f.src)
 if(!img)return
 const p=develop(1440,960)
 colour(p,img,0,0,1440,960,g.grade)
 png(p.canvas,'Quay-'+pad(f.key+1)+'-'+emulsions[g.grade].name)
}
export async function keepWindow(g:Lab){
 const k=coverKey(g),f=negative(g,k)
 if(!f.src)return
 const book=g.profile.river
 const img=await printImage(f.src)
 if(!img)return
 const p=develop(720,480)
 colour(p,img,0,0,720,480,g.grade)
 book.window=proof(p.canvas)
 book.pick=k;book.tint=g.grade;g.save()
}
function label(p:Ink,t:string,x:number,y:number,color:string,face:string,max=2400){
 p.fillStyle=color;p.font=face;p.fillText(t,x,y,max)
}
function seal(c:Ink,x:number,y:number,color:string,day:boolean){
 c.save();c.translate(x,y);c.rotate(-.227)
 c.strokeStyle=c.fillStyle=color;c.lineWidth=4
 for(const r of [107,95]){
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
 }
 for(let k=0;k<7;k++){
  c.beginPath();c.moveTo(-194,k*13-42)
  c.bezierCurveTo(-163,k*13-20,-145,k*13-58,-87,k*13-42);c.stroke()
 }
 c.textAlign='center'
 label(c,'SINGAPORE',0,-47,color,'600 21px Space')
 label(c,day?'AM':'PM',0,24,color,'italic 800 84px Drive')
 label(c,'· 南 風 ·',0,64,color,'900 23px "Microsoft YaHei",sans-serif')
 c.restore()
}
function fillSlot(c:Ink,n:Negative,img:HTMLImageElement|undefined,x:number,y:number,w:number,h:number,grade:number){
 c.save()
 c.beginPath();c.rect(x,y,w,h);c.clip()
 if(img){
  colour(c,img,x,y,w,h,grade)
  const dark=c.createLinearGradient(0,y+h-142,0,y+h+34)
  dark.addColorStop(0,'#07132100');dark.addColorStop(1,'#05111dd9')
  c.fillStyle=dark;c.fillRect(x,y+h-144,w,146)
 }else{
  c.fillStyle='#ded8c4';c.fillRect(x,y,w,h)
  c.strokeStyle='#b7b19e';c.lineWidth=1
  for(let i=0;i<w+h;i+=27){c.beginPath();c.moveTo(x+i,y);c.lineTo(x+i-h,y+h);c.stroke()}
  c.textAlign='center'
  label(c,'未 曝 光',x+w/2,y+h/2,'#7b7a6c','800 31px "Microsoft YaHei",sans-serif')
  c.textAlign='left'
 }
 const shade=img?'#fff8e1':'#525c5c'
 label(c,pad(n.key%6+1),x+26,y+h-24,shade,'800 47px "Barlow Condensed"')
 label(c,n.name,x+83,y+h-25,shade,'700 28px "Microsoft YaHei",sans-serif')
 c.textAlign='right'
 label(c,n.minute,x+w-27,y+h-24,shade,'600 28px Space')
 c.restore()
}
export async function printCard(g:Lab){
 const items=stripOf(g,true),key=coverKey(g),r=g.filmReel,grade=g.grade
 const ordered=[items[key%6],...items.filter(n=>n.key!==key)]
 const photos=await Promise.all(ordered.map(n=>printImage(n.src)))
 if(!photos.some(Boolean))return
 const c=develop(2460,2076)
 const base='#f8f0d6',ink='#102e39',line=r?'#bd3425':'#107e74',muted='#435855'
 c.fillStyle=base;c.fillRect(0,0,2460,2076)
 for(let i=0;i<128;i++){
  c.fillStyle=i%2?'#184257':'#d74b32'
  const x=i*45-21
  c.beginPath();c.moveTo(x,0);c.lineTo(x+32,0);c.lineTo(x+19,18);c.lineTo(x-13,18);c.fill()
 }
 c.textAlign='left'
 label(c,'CLARKE QUAY',72,213,ink,'italic 800 194px Drive',1076)
 label(c,'克 拉 码 头',1153,126,line,'900 62px "Microsoft YaHei",sans-serif')
 label(c,'S I N G A P O R E    R I V E R    /    '+reels[r].en,1156,196,ink,'600 32px Space')
 label(c,'南 风 号  ·  旅 行 相 册',86,275,line,'700 34px "Microsoft YaHei",sans-serif')
 label(c,'01° 17′ N     /     103° 51′ E',721,275,muted,'600 32px Space')
 seal(c,2265,168,line,!r)
 const w=752,h=502,gap=22
 const cells=[[0,0,2],[2,0,1],[2,1,1],[0,2,1],[1,2,1],[2,2,1]]
 for(const [i,[u,v,k]] of cells.entries())fillSlot(c,ordered[i],photos[i],80+u*(w+gap),321+v*(h+gap),k*w+(k-1)*gap,k*h+(k-1)*gap,grade)
 c.fillStyle=ink;c.fillRect(80,1914,2300,3)
 label(c,'EQUATOR RUN',82,2007,ink,'italic 800 65px Drive')
 label(c,'南 风 号　 /　'+reels[r].name+'　 /　'+emulsions[grade].name,566,2005,muted,'700 35px "Microsoft YaHei",sans-serif')
 c.textAlign='right'
 label(c,pad(photos.filter(Boolean).length)+'   /   06      •      ROLL  '+pad(r+1),2379,2007,line,'600 39px Space')
 png(c.canvas,'River-Postcard-'+(r?'Night':'Day'))
}
