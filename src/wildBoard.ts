import {gate,counts,rating,nextSite,exposureTitles,captions,tips,Fieldwork,type Shot} from './fieldwork'
import {contactSheet,develop,download,liveView,miniature,printPage,setFolio} from './wildPrint'
import {period,sites} from './habitats'
import {el,show,html} from './hud'
import {icon,type Icon} from './icons'
import {abs,clock,mod,pad,round} from './math'
import type {PhotoHost as Game,FieldCamera as City} from './wildPrint'

const button=(a:string,label:string,s?:Icon,hint='',cls='')=>'<button type="button" data-action="lens-'+a+'"'+(cls?' class="'+cls+'"':'')+' aria-label="'+label+'">'+(s?icon(s,19):'')+'<span>'+label+'</span>'+(hint?'<kbd>'+hint+'</kbd>':'')+'</button>'
const displayKeys:Record<string,string>={KeyR:'next',KeyJ:'book',Escape:'back',KeyT:'track',KeyX:'lock',KeyV:'view',KeyF:'iris',KeyG:'grid',KeyP:'save',KeyC:'skip',KeyZ:'slow',Space:'click',Enter:'pause',KeyL:'sheet',KeyH:'hide',KeyN:'film',ArrowLeft:'prev',ArrowRight:'next'}
const stars=(v:number)=>'★'.repeat(rating(v))+'☆'.repeat(3-rating(v))

function frameUI(){
 return '<section class="finder">'+
  '<div class="filmGate" id="filmGate"><div class="crosshair"></div><i></i><i></i><i></i><i></i><div id="targetBox"></div><div id="portraitLight"></div></div>'+
  '<header><div class="filmTitle">'+button('back','步行','back','Esc')+'<div><small>WILD AT 1°N　/　<span id="negative">01</span></small><b id="species"></b></div></div>'+
  '<div class="wildRoll" id="roll"></div><div class="bookLink">'+button('book','手记','book','J')+'<b id="keeper"></b></div></header>'+
  '<aside class="iris">'+button('view','机位','camera','V')+button('iris','光圈',undefined,'F')+button('film','色调',undefined,'N')+button('lock','追焦',undefined,'X')+
   button('track','复位','focus','T')+button('grid','网格',undefined,'G')+'</aside>'+
  '<div class="wildMeter"><span id="glass"></span><span id="lighting"></span><span id="exposeMode"></span></div>'+
  '<aside class="capture">'+button('in','拉近','plus','E')+button('click','快门','camera','空格')+button('out','拉远','minus','Q')+'</aside>'+
  '<div class="shutterTools">'+button('pause','定格','pause','↵')+button('slow','慢放','clock','Z')+button('skip','等待','speedup','C')+button('save','照片','save','P')+'</div>'+
  '<footer><div class="toShoot"><div id="quest"></div><b id="instruction"></b></div><div class="wildTip" id="tip"></div>'+button('next','下一站','next','R')+'</footer>'+
  '<div id="contact"></div></section>'
}
function roll(w:Fieldwork){
 return sites.map(s=>'<button data-action="lens-site'+s.id+'" class="'+(w.site.id===s.id?'current':'')+'" aria-label="'+s.name+'"><b>'+pad(s.id+1)+'</b><span>'+s.name+'</span><i class="'+(w.book[2*s.id]?'on':'')+'"></i><i class="'+(w.book[2*s.id+1]?'on':'')+'"></i></button>').join('')
}
function journal(w:Fieldwork,review=false){
 const n=counts(w.book),i=w.card
 const total=w.book.reduce((a,v)=>a+rating(v?.score||0),0)
 const bar='<header>'+button('back',i>=0?'目录':review?'返回档案':'取景','back','Esc')+
  '<b>'+n+' / 12　·　'+total+' / 36 ★</b>'+(i>=0&&w.book[i]?button('page','导出单页','save','P'):button('sheet','导出摄影集','save','L'))+'</header>'
 if(i>=0){
  const h=sites[i>>1],v=w.book[i]
  return '<section class="notebook openPage">'+bar+'<article class="plate"><div class="plateFrame">'+(v?'<img alt="'+h.call[i%2]+'" src="'+v.photo+'">':'<div class="awaiting">'+icon('camera',41)+'<p>待拍摄</p></div>')+'</div>'+
   '<div class="plateText"><small>FIELD NOTE　'+pad(i+1)+'　/　12</small><h2>'+h.call[i%2]+'</h2>'+
   '<span>'+h.name+'　'+h.en+'</span><p>'+h.place+'　·　'+clock(h.hour)+'</p><h4>'+(v?stars(v.score)+'　'+v.score+' 分':'拍摄提示')+'</h4><p>'+(v?captions[i]:h.tasks[i%2]+'。'+tips[h.id][i%2])+'</p>'+
   (v?'<small>'+v.lens+' mm　·　'+exposureTitles[v.f]+'　·　'+(v.view?'步道':'低机位')+'</small>':'')+
   '<div class="leaf">'+button('prev','上页','back','←')+button('shoot',review?'目录':v?'重拍':'拍摄',review?'book':'camera','空格')+button('next','下页','next','→')+'</div></div></article></section>'
 }
 const slots=w.book.map((v,index)=>{
  const s=sites[index>>1],name=s.call[index%2]
  return '<button class="frameItem" data-action="lens-slot'+index+'"><figure>'+(v?'<img src="'+v.photo+'" alt="'+name+'">':'<b>'+icon('camera',21)+s.name+'</b>')+
   '<i>'+pad(index+1)+'</i></figure><span>'+name+'<small>'+(v?stars(v.score):'去拍摄')+'</small></span></button>'
 }).join('')
 return '<section class="notebook">'+bar+'<article class="contactRoll">'+
  '<div class="wildMast"><span>岛上邻居<small>WILD AT 1°N</small></span></div><div class="plateStrip">'+slots+'</div>'+
  '<p>首张 S$ 175　·　每颗星 S$ 54　·　收齐十二张另得 S$ 1,250</p></article></section>'
}

export class WildBoard{
 private owner?:Fieldwork
 private page=-2
 private recent?:HTMLCanvasElement
 private imageCode=''
 private exposed?:Shot
 reading?:Fieldwork
 private quiet=false
 private hint=''
 private until=0
 private seen=''
 constructor(){setFolio()}
 inspect(g:Game){
  const w=this.reading=new Fieldwork(0,g.profile.fieldbook)
  w.logbook=true
  const root=el('wild')
  root.innerHTML=journal(w,true)
  el('menu').inert=true
  root.classList.add('reviewing')
  show('wild',true)
 }
 leaf(g:Game,city:City,id:string){
  const w=this.reading!
  const before=w.card
  this.press(displayKeys[id]||id,g,city)
  if(!w.logbook)this.hide()
  else if(before!==w.card)el('wild').innerHTML=journal(w,true)
 }
 hide(){
  show('wild',false)
  if(this.reading){
   this.reading=undefined;el('wild').replaceChildren()
   el('wild').classList.remove('reviewing');el('menu').inert=false
  }
  if(this.owner){this.owner=undefined;this.page=-2;el('wild').replaceChildren()}
 }
 drag(w:Fieldwork,dx:number,dy:number){
  if(w.logbook)return
  const {width,height}=gate(innerWidth/innerHeight)
  w.move(-dx/(innerWidth*width),dy/(innerHeight*height))
 }
 key(k:string,g:Game,city:City){
  const act=/^(Digit|Numpad)[1-6]$/.test(k)?'site'+(Number(k.at(-1))-1):displayKeys[k]
  if(act)return this.press(act,g,city)
 }
 private note(text:string){
  this.hint=text;this.until=performance.now()+2200
 }
 press(id:string,g:Game,city:City){
  const w=this.reading||g.wild
  if(!w)return
  const name=g.profile.callsign
  const failure=()=>{this.note('无法导出，请再试一次')}
  if(id==='book'||id==='back'){
   if(w.logbook){
    if(w.card>=0&&id==='back')w.card=-1
    else{w.logbook=false;w.card=-1}
   }else if(id==='book'){w.logbook=true;w.card=-1}
   else return 'walk'
   this.quiet=false
  }else if(id==='sheet')void contactSheet(w.book,name).catch(failure)
  else if(!this.reading&&/^site[0-5]$/.test(id)){g.fieldSite(Number(id.slice(4)));this.quiet=false}
  else if(w.logbook){
   if(id==='page'||id==='save'){
    const v=w.book[w.card]
    if(v)void printPage(v,w.card,name,v.photo===this.imageCode?this.recent:undefined).catch(failure)
    else if(w.card<0)void contactSheet(w.book,name).catch(failure)
   }else if(id==='next'||id==='prev')w.card=w.card<0?0:mod(w.card+(id==='next'?1:-1),w.book.length)
   else if(id==='click'||id==='shoot'||id==='pause'){
    if(w.card>=0&&this.reading)w.card=-1
    else if(w.card>=0)g.fieldSite(w.card>>1,w.card%2)
    else w.card=0
   }else if(/^slot(?:[0-9]|1[01])$/.test(id))w.card=Number(id.slice(4))
  }else if(id==='next'||id==='prev'){
   g.fieldSite(id==='next'?nextSite(w.book,w.site.id):mod(w.site.id-1,sites.length))
  }else if(id==='pause')w.frozen=!w.frozen
  else if(id==='slow')w.slow=!w.slow
  else if(id==='grid')w.guides=!w.guides
  else if(id==='view'){w.view=1-w.view;w.reframe()}
  else if(id==='lock')w.toggleLock()
  else if(id==='track')w.reframe()
  else if(id==='iris')w.aperture=(w.aperture+1)%4
  else if(id==='film')w.filter=(w.filter+1)%4
  else if(id==='skip')w.skip()
  else if(id==='hide')this.quiet=!this.quiet
  else if(id==='in'||id==='out')w.zoomBy(id==='in'?.139:-.139)
  else if(id==='click'&&w.cooldown<=0){
   const full=develop(g,city),src=miniature(full)
   if(g.photograph(src)){this.imageCode=src;this.recent=full}
  }else if(id==='save'){
   if(!this.recent||!w.last||this.imageCode!==w.last.photo){
    this.recent=develop(g,city)
    this.imageCode=miniature(this.recent)
   }
   download(this.recent,'Frame-'+pad(1+(this.imageCode===w.last?.photo?Math.max(0,w.last.index):w.site.id*2)))
   this.note('已导出底片 · 1800 × 1200')
  }
 }
 draw(g:Game,city:City,dt:number,touch:boolean){
  const w=g.wild!
  const fresh=this.owner!==w
  if(fresh){this.quiet=false;this.owner=w;this.page=-2;this.until=0}
  const page=w.logbook?w.card:-3
  if(page!==this.page){
   const container=el('wild')
   container.innerHTML=w.logbook?journal(w):frameUI()
   this.page=page;this.seen='';this.exposed=undefined
   if(w.logbook)container.querySelector('article')!.scrollTop=0
  }
  const root=el('wild')
  show('wild',!this.quiet)
  if(w.logbook){if(fresh)liveView(g,city);return}
  liveView(g,city,dt)
  if(this.quiet)return
  const h=w.site,pos=w.framing(),lens=w.lens(),s=gate(innerWidth/innerHeight)
  const v=w.evaluate(),hit=v.index>=0,a=w.expected(),j=h.id*2+a
  const count=counts(w.book)
  const hash=[innerWidth,innerHeight,w.view,h.id,w.aperture,w.filter,w.lock,w.guides,w.frozen,w.slow,touch,count].join()
  if(hash!==this.seen){
   root.style.setProperty('--gw',s.width*100+'vw');root.style.setProperty('--gh',s.height*100+'vh')
   root.classList.toggle('gridOn',w.guides);root.classList.toggle('wildTouch',touch)
   html('negative',pad(h.id+1));html('species',h.name);html('roll',roll(w))
   html('keeper',count+' / 12')
   const update=(action:string,text:string,on=false)=>{
    const e=root.querySelector<HTMLButtonElement>('[data-action="lens-'+action+'"]')!
    e.querySelector('span')!.textContent=text;e.classList.toggle('lit',on)
   }
   update('lock',w.lock?'追焦':'定焦',w.lock);update('iris',exposureTitles[w.aperture]);update('grid','网格',w.guides)
   update('film',['原色','暖调','冷调','黑白'][w.filter]);update('view',w.view?'步道':'低位')
   update('pause',w.frozen?'继续':'定格',w.frozen);update('slow','慢放',w.slow)
   html('lighting',clock(h.hour)+'　'+h.place);this.seen=hash
  }
  root.classList.toggle('ready',hit)
  root.dataset.actionId=String(w.action);root.dataset.siteId=String(h.id)
  root.dataset.count=String(count)
  const box=el('targetBox')
  box.style.left=(50+pos.x*100).toFixed(2)+'%';box.style.top=(50-pos.y*100).toFixed(2)+'%'
  show('targetBox',abs(pos.x)<.433&&abs(pos.y)<.384&&pos.depth>0)
  html('glass',lens.mm+' mm　'+exposureTitles[w.aperture]+'　'+w.zoom.toFixed(1)+'×')
  html('exposeMode',w.frozen?'定格':w.slow?'0.21× 慢放':w.lock?'AF-C':'MF')
  el('portraitLight').style.transform='scaleX('+w.beat/period+')'
  html('quest',h.call.map((x,k)=>'<span class="'+(a===k?'now':'')+'">'+(w.book[h.id*2+k]?'✓ ':pad(h.id*2+k+1)+' ')+x+'</span>').join(''))
  html('instruction',hit?'现在拍　·　'+h.tasks[a]:w.action!==-1?v.reason:h.tasks[a])
  html('tip',performance.now()<this.until?this.hint:w.book[j]&&w.book[h.id*2+1-a]?'本站已收齐　·　R 前往下一站':touch?'拖动构图　·　触碰快门拍摄':w.elapsed<18?'绿框亮起按空格　·　滚轮变焦　·　按住 Shift 慢放':tips[h.id][a])
  const last=w.last
  const visible=!!last&&w.reveal>0
  show('contact',visible)
  if(visible&&last&&last!==this.exposed){
   const d=last.verdict
   const text=d.score?'<img src="'+last.photo+'" alt="刚才的取景"><div><b>'+stars(d.score)+'　'+d.score+' 分</b><span>'+d.reason+(d.pay?'　+ S$ '+d.pay:'')+'</span></div>':'<span>'+d.reason+'</span>'
   this.exposed=last
   el('contact').innerHTML=text
  }
  root.classList.toggle('shut',w.cooldown>.103)
 }
}
