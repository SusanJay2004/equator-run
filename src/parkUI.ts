import type {Game} from './game'
import type {City} from './scene'
import {Slide,hoops,ringWindow,rideAt} from './playground'
import {frame,shutter,souvenir} from './parkPost'
import {clamp} from './math'

const btn=(id:string,name:string,key='')=>'<button type="button" data-action="park-'+id+'">'+name+(key?'<kbd>'+key+'</kbd>':'')+'</button>'
const title='<header><small>TOA PAYOH　/　RAINBOW</small><h2>海龙滑梯</h2></header>'

type Rider=Pick<Game,'dragon'|'sound'>&{startJob:(id:'dragon')=>void}
export class ParkUI{
 root=document.getElementById('dragon')!
 private state=''
 private last?:Slide
 private photos:HTMLCanvasElement[]=[]
 private paper?:HTMLElement
 private portrait?:HTMLElement
 private timing?:HTMLElement
 hide(){this.root.hidden=true}
 control(id:string,g:Rider){
  const a=g.dragon
  if(!a)return
  if(id==='leave')return 'leave'
  if(id==='repeat'){g.startJob('dragon');return}
  if(id==='save'&&a.done)souvenir(a,this.photos)
  if(id==='hit')a.hit()
 }
 key(k:string,g:Rider){
  if(k==='Escape'||k==='KeyF')return 'leave'
  if(k==='KeyP')return this.control('save',g)
  if(k==='KeyR')return this.control('repeat',g)
  if(k==='Enter'||k==='Space'||k==='KeyE')return this.control(g.dragon!.done?'repeat':'hit',g)
 }
 draw(g:Game,city:City,dt:number){
  const light=g.state
  light.hour=18.456;light.wet=.233;light.rain=light.flash=light.damage=0
  city.draw(g.p,g.traffic,g.parked,light,dt,false,true,g)
  this.paint(g,city.display.canvas)
 }
 paint(g:Rider,canvas:HTMLCanvasElement){
  const a=g.dragon!,box=this.root
  if(a!==this.last){this.last=a;this.state='';this.photos=[]}
  box.hidden=false
  if(this.photos.length<3&&a.t>=shutter[this.photos.length]){
   this.photos.push(frame(canvas))
   g.sound('snap')
  }
  const state=a.ready?'ready':a.done?'done':'go'
  if(this.state!==state){
   this.state=state
   box.className='park-'+state
   if(a.ready){
    box.innerHTML='<section>'+title+'<p>彩环亮起，白点进入中线时拍一下。<br>连中五环，留下一组三连拍。</p>'+
     '<div class="parkStats"><strong>最佳　'+a.log.best+' 分</strong><b>'+(a.log.perfect?'全中纪念章　★':'首获满分　＋S$ 650')+'</b></div>'+
     '<footer>'+btn('hit','出发','空格')+btn('leave','回街上','Esc')+'</footer></section>'
   }else if(a.done){
    box.innerHTML='<section>'+title+
     '<div class="parkPhotos"></div><div class="parkStats"><strong>'+a.score+' / 1500　·　'+a.hits+' 环</strong><b>'+(a.award?'＋S$ '+a.award:a.perfect?'全中　★':'最佳 '+a.log.best)+'</b></div>'+
     '<footer>'+btn('save','保存三连拍','P')+btn('repeat','再来','R')+btn('leave','回街上','Esc')+'</footer></section>'
    const parent=box.querySelector('.parkPhotos')!
    for(const image of this.photos)parent.appendChild(image)
   }else{
    box.innerHTML='<div class="parkScore"><small>TOA PAYOH　/　01° N</small><strong></strong></div>'+
      '<div class="parkExit">'+btn('leave','离开','Esc')+'</div><div class="parkStrip">'+
      '<div class="parkFeedback"></div><div class="parkTicks"><b></b><i></i></div>'+
      btn('hit','踩拍子','空格')+'</div><div class="parkCount"></div>'
    this.timing=box.querySelector('.parkStrip')!
    this.paper=box.querySelector('.parkFeedback')!
    this.portrait=box.querySelector('.parkCount')!
   }
  }
  if(state!=='go')return
  const n=a.next
  const text=a.score+' 分　·　'+a.hits+' / 5'
  const label=box.querySelector('.parkScore strong')!
  if(label.textContent!==text)label.textContent=text
  if(n>=0){
   const diff=a.t-hoops[n].t,u=.5+.456*clamp(diff/.79,-1,1)
   this.timing!.style.setProperty('--beat',u*100+'%')
   this.timing!.classList.toggle('inTime',a.near)
   this.timing!.querySelector('button')!.setAttribute('aria-pressed',String(a.near))
  }else if(a.t>rideAt-2.6)this.timing!.hidden=true
  const hint=n<0?'看镜头！':a.t<hoops[0].t-ringWindow?'白点到中线时按一下':'第 '+(n+1)+' 环'
  this.paper!.textContent=a.flash>0?a.message:hint
  this.portrait!.textContent=this.photos.length?'▣　'+this.photos.length+' / 3':''
 }
}
