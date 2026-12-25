'use strict'
const el=id=>document.getElementById(id)
const area=el('compare'),range=el('split'),rail=el('rail'),bar=el('bar')
const weather={street:'雨后',midnight:'夜雨',lagoon:'晴天',sunset:'日落',lightning:'雷雨',blue:'暮色',dawn:'晨雾'}
const root=location.protocol==='file:'?'../index.html':'../'
const pad=n=>String(n).padStart(2,'0')
const stamp=h=>pad(Math.floor(h))+':'+pad(Math.floor(h*60+1e-7)%60)
const file=(s,f)=>'views/'+s.id+'-'+f.light+'.webp'
const jump=(s,f)=>root+'?look='+f.light+'#'+s.id
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
let index=0,cycle=0,timer
el('brand').href=document.querySelector('.home').href=root
el('total').textContent=pad(scenes.length)
function position(value){
 const x=Math.max(0,Math.min(100,Math.round(value)))
 const s=scenes[index],side=x>=50?0:1,frame=s.shots[side]
 range.value=String(x)
 range.setAttribute('aria-valuetext',stamp(s.shots[0].hour)+' 占 '+x+'%，'+stamp(s.shots[1].hour)+' 占 '+(100-x)+'%')
 area.style.setProperty('--ratio',x+'%')
 bar.className=x===0?'near-start':x===100?'near-end':''
 el('a').setAttribute('aria-pressed',x===100?'true':'false')
 el('b').setAttribute('aria-pressed',x===0?'true':'false')
 el('play').href=jump(s,frame)
 el('play').querySelector('span').textContent=stamp(frame.hour)
 el('play').setAttribute('aria-label','进入游戏，前往'+s.title+'，'+stamp(frame.hour)+' '+weather[frame.light])
}
// Keep the original 16:9 frame in portrait full screen. Use the remaining
// area for a movable crop. It samples the two existing captures and shares
// their split instead of fetching a second size or changing the camera.
const lens=el('loupe'),crop=el('crop')
let u=.5,v=.5,drag,excessX=0,excessY=0
const clamp=n=>Math.min(1,Math.max(0,n))
function focusCrop(x=.5,y=.5){
 u=clamp(x);v=clamp(y)
 const w=lens.clientWidth,h=lens.clientHeight
 if(!w||!h)return
 const zoom=Math.max(2.5,Math.ceil(11*h*16/9/w)/10)
 const frameWidth=zoom*w,frameHeight=frameWidth*9/16
 excessX=frameWidth-w
 excessY=frameHeight-h
 const left=excessX*u,top=excessY*v
 lens.style.setProperty('--frame',frameWidth+'px '+frameHeight+'px')
 lens.style.setProperty('--offset',-left+'px '+(-top)+'px')
 crop.style.left=100*left/frameWidth+'%'
 crop.style.top=100*top/frameHeight+'%'
 crop.style.width=100*w/frameWidth+'%'
 crop.style.height=100*h/frameHeight+'%'
 el('magnification').textContent=zoom.toFixed(1)+'×'
}
new ResizeObserver(()=>focusCrop(u,v)).observe(lens)
lens.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 lens.setPointerCapture(e.pointerId)
 drag=[e.pointerId,e.clientX,e.clientY,u,v]
}
lens.onpointermove=e=>{
 if(!drag||e.pointerId!==drag[0])return
 focusCrop(drag[3]+(drag[1]-e.clientX)/Math.max(1,excessX),drag[4]+(drag[2]-e.clientY)/Math.max(1,excessY))
}
lens.onlostpointercapture=()=>{drag=undefined}
lens.ondblclick=()=>focusCrop()
el('recenter').onclick=()=>focusCrop()
lens.onkeydown=e=>{
 const delta={ArrowLeft:[-.08,0],ArrowRight:[.08,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key]
 if(delta||e.key==='Home'){
  e.preventDefault();e.stopPropagation()
  if(delta)focusCrop(u+delta[0],v+delta[1])
  else focusCrop()
 }
}
const buttons=scenes.map((scene,i)=>{
 const button=document.createElement('button'),text=document.createElement('strong'),thumb=new Image()
 text.textContent=scene.title
 thumb.alt='';thumb.loading='lazy';thumb.decoding='async';thumb.fetchPriority='low'
 thumb.src='views/'+scene.id+'.webp'
 button.title=pad(i+1)+'　'+scene.title+'　'+scene.en
 button.append(thumb,text)
 button.onclick=()=>go(i)
 rail.appendChild(button)
 return button
})
function center(quick=false){
 const node=buttons[index]
 const x=node.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft
 rail.scrollTo({left:x+(node.clientWidth-rail.clientWidth)*.5,behavior:quick||reduce.matches?'instant':'smooth'})
}
async function show(){
 const tag=++cycle
 const [id,ratio]=location.hash.slice(1).split('/')
 index=Math.max(0,scenes.findIndex(s=>s.id===id))
 const scene=scenes[index]
 area.dataset.pin=scene.id
 const [x,y]=scene.gps
 el('num').textContent=pad(index+1)
 el('view-pos').textContent=pad(index+1)+' / '+pad(scenes.length)
 el('view-name').textContent=scene.title
 el('en').textContent=scene.en
 el('title').textContent=scene.title
 document.title=scene.title+' · 新加坡光影图鉴 · 赤道 2070'
 el('gps').textContent=y.toFixed(5)+'° N\n'+x.toFixed(5)+'° E'
 el('gps').href='https://www.openstreetmap.org/?mlat='+y+'&mlon='+x+'#map=18/'+y+'/'+x
 buttons.forEach((b,i)=>b.setAttribute('aria-current',index===i?'true':'false'))
 center(tag===1)
 el('plates').classList.add('busy')
 el('progress').textContent='正在读取实机画面'
 el('progress').hidden=false
 const shots=scene.shots.map((frame,i)=>{
  const b=el(i?'b':'a'),label=stamp(frame.hour),kind=weather[frame.light]
  b.querySelector('strong').textContent=label
  b.querySelector('span').textContent=kind
  b.setAttribute('aria-label',label+' '+kind+'，切换全图或对比')
  const img=new Image()
  img.alt=scene.title+' · '+label+' '+kind
  img.draggable=false;img.fetchPriority='high'
  img.src=file(scene,frame)
  return img
 })
 position(/^\d{1,3}$/.test(ratio||'')?Number(ratio):61)
 try{
  await Promise.all(shots.map(img=>img.decode()))
  if(tag!==cycle)return
  el('plates').replaceChildren(...shots)
  lens.style.setProperty('--first','url("'+file(scene,scene.shots[0])+'")')
  lens.style.setProperty('--second','url("'+file(scene,scene.shots[1])+'")')
  focusCrop()
  el('plates').classList.remove('busy')
  el('progress').hidden=true
 }catch{
  if(tag===cycle){
   el('plates').replaceChildren()
  lens.style.removeProperty('--first')
  lens.style.removeProperty('--second')
   el('progress').textContent='这组照片未加载，点下方地点重试'
  }
 }
}
function go(i){
 const id=scenes[(i+scenes.length)%scenes.length].id
 if(location.hash==='#'+id)void show()
 else location.hash=id
}
el('prev').onclick=el('prev-view').onclick=()=>go(index-1)
el('next').onclick=el('next-view').onclick=()=>go(index+1)
el('a').onclick=()=>position(+range.value===100?61:100)
el('b').onclick=()=>position(+range.value===0?61:0)
range.addEventListener('input',()=>position(+range.value))
function announce(text){
 clearTimeout(timer)
 el('notice').textContent=text
 el('notice').hidden=false
 timer=setTimeout(()=>{el('notice').hidden=true},4800)
}
el('copy').onclick=async()=>{
 const online=location.protocol==='file:'?'https://susanjay2004.github.io/equator-run/gallery/':location.origin+location.pathname
 const href=online+'#'+scenes[index].id+'/'+range.value
 try{
  await navigator.clipboard.writeText(href)
  announce('已复制当前街景和分界线位置')
 }catch{
  announce(href)
  const r=document.createRange()
  r.selectNodeContents(el('notice'))
  const selection=getSelection()
  if(selection){selection.removeAllRanges();selection.addRange(r)}
 }
}
const icon=el('wide').querySelector('path'),expandIcon=icon.getAttribute('d')
const surrounding=document.querySelectorAll('body > header, #infobar, nav, body > footer')
function expanded(){
 const open=!!(document.fullscreenElement||area.classList.contains('expanded'))
 el('wide').setAttribute('aria-label',open?'退出全屏':'全屏对比')
 el('wide').title=open?'退出全屏':'全屏对比'
 el('hint').textContent=open?'点时间看全图 · 点箭头切换地点':'拖动分界线对比 · 点时间看全图'
 icon.setAttribute('d',open?'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6':expandIcon)
 for(const section of surrounding)section.inert=area.classList.contains('expanded')
 el('wide').focus({preventScroll:true})
}
el('wide').onclick=async()=>{
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(area.classList.contains('expanded'))area.classList.remove('expanded')
 else{
  try{await area.requestFullscreen()}catch{area.classList.add('expanded')}
 }
 expanded()
}
addEventListener('keydown',event=>{
 if(event.altKey||event.metaKey||event.ctrlKey)return
 if(event.key==='Escape'&&area.classList.contains('expanded')){area.classList.remove('expanded');expanded();return}
 if(event.target===range)return
 if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
  event.preventDefault()
  go(index+(event.key==='ArrowLeft'?-1:1))
 }
})
document.addEventListener('fullscreenchange',expanded)
addEventListener('hashchange',show)
addEventListener('resize',()=>center(true))
void show()
