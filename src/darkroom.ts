import type {Game} from './game'
import type {City} from './scene'
import {clamp,min,offset,round} from './math'
import {icon,key} from './icons'
import {glassNames,type Outing,type Souvenir} from './outing'
import {outings} from './filmRoute'

// Full-size photographs live in the browser's private object store. Never
// serialize a data URL with the lightweight profile or a multiplayer message.
const storageName='equator-run-pandan'
function cabinet(write?:Souvenir){
 return new Promise<Souvenir|undefined>((resolve,reject)=>{
  const op=indexedDB.open(storageName,1)
  op.onblocked=op.onerror=()=>reject(Error('album unavailable'))
  op.onupgradeneeded=()=>{op.result.createObjectStore('album')}
  op.onsuccess=()=>{
   const db=op.result,tx=db.transaction('album',write?'readwrite':'readonly')
   const a=tx.objectStore('album'),q=write?a.put(write,'last'):a.get('last')
   tx.onabort=tx.onerror=()=>reject(Error('album unavailable'))
   tx.oncomplete=()=>{db.close();resolve(write||q.result)}
  }
 })
}
function printable(q?:Souvenir){
 return q&&Number.isInteger(q.id)&&outings[q.id]&&Number.isSafeInteger(q.money)&&Number.isSafeInteger(q.score)&&
  Array.isArray(q.stills)&&q.stills.length===4&&q.stills.every(a=>a&&Number.isInteger(a.score)&&a.score>=0&&a.score<=100&&
  Number.isInteger(a.glass)&&glassNames[a.glass]&&typeof a.url==='string'&&a.url.length<4e6&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(a.url))
}
export async function recoverRoll(g:Game){
 try{
  const q=await cabinet()
  if(q&&printable(q)&&!g.east.roll&&g.profile.outing.runs[q.id]){
   const stops=outings[q.id].points.filter(a=>!Array.isArray(a))
   q.stills.forEach((a,i)=>{
    const spot=stops[i]
    if(!Array.isArray(spot)){a.name=spot.name;a.caption=spot.line}
   })
   g.east.roll=q
  }
 }catch{}
}
export function fileRoll(q:Souvenir){void cabinet(q).catch(()=>{})}
const action=(a:string,b:string,cls='')=>'<button class="'+cls+'" data-action="lens-'+a+'">'+b+'</button>'
const click=(a:string,b:string)=>action(a,b,'dKnob')
export class Finder{
 root?:HTMLDivElement
 last=''
 get open(){return !!this.root}
 hide(){this.root?.remove();this.root=undefined;this.last=''}
 private panel(a:Outing,touch:boolean){
  const host=this.root??=document.body.appendChild(document.createElement('div'))
  const stamp=[a.id,a.index,touch,!!a.preview].join()
  if(stamp===this.last)return
  this.last=stamp
  host.id='finder'
  host.className=a.preview?'dPrint':''
  const m=a.next
  const label='<div class="dInfo"><small>'+a.card.en+'　/　0'+(a.index+1)+'　OF　04</small><b>'+m.name+'</b><p>'+m.line+'</p></div>'
  if(a.preview){
   const q=a.preview
   host.innerHTML='<div class="dPreview"><figure><img draggable="false" alt="'+m.name+'"><figcaption>'+m.name+'　<span>'+glassNames[q.glass]+'　·　'+q.score+' 分</span></figcaption></figure>'+
    '<div>'+label+'<div class="dTools">'+action('again',(touch?'':key('R'))+' 重拍')+action('keep',(touch?'':key('↵'))+(a.index===3?' 冲印整卷':' 留下这张'),'dFill')+'</div></div></div>'
   host.querySelector('img')!.src=q.url
   return
  }
  host.innerHTML='<div class="dScreen"></div><header>'+label+action('quit',icon('close',16)+' 结束行程')+'</header>'+
   '<div class="dTarget"><i></i><i></i><i></i><i></i><u></u><em></em></div><div class="dCue"></div>'+
   '<footer><div class="dMeasure"><small></small><div></div></div><div class="dTools">'+
    action('assist',(touch?'':key('H'))+' 对准')+click('minus','−')+
    action('take','<span aria-label="快门">'+icon('camera',29)+'</span>','dShot')+click('plus','＋')+action('glass','','dFilm')+
   '</div><div class="dNotes">'+(touch?'拖动取景 · ＋ / − 变焦':'拖动 / 方向键 移动 · Q / E 变焦<br>空格 快门 · V 换胶片')+'</div></footer>'
 }
 draw(g:Game,c:City,touch:boolean,dt:number){
  const a=g.trip!,cam=c.display.camera,o=a.origin,t=offset(o,a.yaw,10)
  if(!a.preview){
   cam.position.set(o.x,o.y,o.z)
   cam.lookAt(t.x,o.y+Math.tan(a.pitch)*10,t.z)
   const view=c.display,{quality,scale}=view,v=view.canvas
   const original:[number,number]=[v.width,v.height]
   const adaptive=v.width!==view.width||v.height!==view.height
   const aspect=clamp(cam.aspect,1.469,1.862)
   const width=quality?1440:1080,height=round(width/aspect)
   // Portrait phones only show a narrow strip of the screen as the final
   // picture. Project the same frustum directly onto the film instead of
   // enlarging a crop of the phone's adaptive render buffer.
   const renderPrint=a.snap&&(cam.aspect!==aspect||view.width<width||v.width<width)
   try{
    if(renderPrint)view.resize(quality,1,[width,height])
    cam.fov=Math.atan(Math.tan(a.fov*Math.PI/360)/a.resize(cam.aspect))*360/Math.PI
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    const light=g.state
    light.filter=a.glass;light.boost=light.damage=light.alert=0
    c.draw(g.p,g.traffic,g.parked,light,dt,false,true,g,true)
    if(a.snap){
     const copy=document.createElement('canvas')
     copy.width=width;copy.height=height
     const ctx=copy.getContext('2d')!
     ctx.imageSmoothingQuality='high'
     ctx.drawImage(v,0,0,width,height)
     a.print(copy.toDataURL('image/jpeg',.927),aspect)
     g.sound('snap')
    }
   }finally{
    if(renderPrint){
     if(adaptive)view.resize(quality,scale,original)
     view.resize(quality,scale,undefined,adaptive)
    }
   }
  }
  this.panel(a,touch)
  if(a.preview)return
  const root=this.root!,sz=a.resize(cam.aspect)
  const write=(q:string,s:string)=>{
   const b=root.querySelector(q)!
   if(b.textContent!==s)b.textContent=s
  }
  const cx=clamp(a.dx*sz/cam.aspect,-.415,.415),cy=clamp(a.dy*sz,-.311,.311)
  const crisp=a.quality>=90
  root.style.setProperty('--ddX',cx*100+'vw')
  root.style.setProperty('--ddY',cy*100+'dvh')
  root.style.setProperty('--dW',min(1,1.862/cam.aspect)*100+'vw')
  root.style.setProperty('--dH',sz*100+'dvh')
  root.classList.toggle('dGreen',crisp)
  write('.dMeasure small',round(12/Math.tan(a.fov*Math.PI/360))+' mm　/　'+a.grade)
  write('.dMeasure div','构图　'+a.quality+' / 100')
  write('.dCue',a.advice)
  write('.dFilm',glassNames[a.glass])
 }
 key(k:string,a:Outing){
  if(a.preview){
   if(['Escape','KeyR','KeyF'].includes(k))return 'again'
   if(['Enter','Space','KeyE'].includes(k))return 'keep'
   return ''
  }
  if(k==='Escape'||k==='KeyM')return 'menu'
  return ({KeyH:'assist',KeyV:'glass',Space:'take',Enter:'take',KeyF:'quit',Minus:'minus',Equal:'plus'} as Record<string,string>)[k]
 }
 act(g:Game,id:string){
  const a=g.trip
  if(!a?.aim||a.snap)return
  if(a.preview){
   if(id==='again'){a.preview=undefined;return}
   if(id!=='keep')return
   g.printPhoto()
   if(g.east.roll&&!g.trip)fileRoll(g.east.roll)
   return 'exit'
  }
  if(id==='assist'){a.center();g.sound('click')}
  if(id==='glass')a.glass=(a.glass+1)%glassNames.length
  if(id==='plus'||id==='minus')a.zoom(id==='minus'?-.089:.089)
  if(id==='take')a.request()
  if(id==='quit'){g.stopJob();return 'exit'}
 }
}

// Export at a stable aspect, using the actual rendered view at shutter time.
export async function printRoll(q:Souvenir,index=-1){
 if(!printable(q))return false
 const title=outings[q.id]
 const name='Equator-Run-'+title.en.replace(/ /g,'-')
 const download=(url:string,file:string)=>{
  const a=document.createElement('a')
  a.href=url;a.download=file
  document.body.append(a);a.click();a.remove()
 }
 if(q.stills[index]){
  download(q.stills[index].url,name+'-0'+(index+1)+'.jpg')
  return true
 }
 const images=await Promise.all(q.stills.map(a=>{
  const i=new Image();i.src=a.url
  return i.decode().then(()=>i)
 }))
 const c=document.createElement('canvas'),w=c.width=2472,h=c.height=1784
 const t=c.getContext('2d')!,ink='#143a38',paper='#fff1db',verm='#b83519'
 const font='"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
 const rect=(x:number,y:number,u:number,v:number,color:string)=>{t.fillStyle=color;t.fillRect(x,y,u,v)}
 const txt=(s:string,x:number,y:number,size:number,color=ink,align:CanvasTextAlign='left',bold=750)=>{
  t.fillStyle=color;t.font=bold+' '+size+'px '+font;t.textAlign=align;t.fillText(s,x,y)
 }
 rect(0,0,w,h,paper)
 rect(0,0,w,17,ink)
 txt(title.name,62,119,76)
 txt('EQUATOR RUN    /    '+title.en,434,114,37,verm)
 txt('PANDAN   ·   35 MM',w-62,86,37,ink,'right')
 txt('EAST COAST     SINGAPORE',w-62,124,24,ink,'right')
 rect(52,167,w-104,1434,'#092729')
 for(let j=0;j<2;j++){
  const y=167+j*719
  for(let i=0;i<60;i++)rect(69+i*39,y+10,20,12,'#f6d9ac')
  for(let i=0;i<60;i++)rect(69+i*39,y+694,20,12,'#f6d9ac')
 }
 images.forEach((pic,i)=>{
  const a=q.stills[i]
  const x=80+(i%2)*1169,y=i<2?204:923
  const width=1143,height=604
  const ratio=min(pic.width/width,pic.height/height),u=width*ratio,v=height*ratio
  t.drawImage(pic,(pic.width-u)/2,(pic.height-v)/2,u,v,x,y,width,height)
  txt('0'+(i+1)+'   /   '+a.name,x,y+641,26,'#f7bc66')
  txt(a.caption,x+264,y+639,23,paper,'left',500)
  txt(a.score+' PT',x+width,y+640,24,'#f7bc66','right')
 })
 txt('赤道夜航      ·      东岸边车旅社',66,1693,32)
 txt('01°18′ N       103°54′ E',66,1734,23,verm)
 txt('•••    '+q.score+'  /  400',w-68,1718,64,verm,'right')
 const image=await new Promise<Blob|null>(res=>c.toBlob(res,'image/png'))
 if(!image)return false
 const url=URL.createObjectURL(image)
 download(url,name+'.png');setTimeout(()=>URL.revokeObjectURL(url),60000)
 return true
}
