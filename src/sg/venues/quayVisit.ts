import {NightSet,parseGroove} from '../../nightSet'
import {mixAction,mixKey,MixerHUD} from '../../mixerHud'
import type {Input} from '../../motion'
import {hosted} from '../../bay'
import {escape,toast} from '../client/dom'
import {entry} from '../client/ui'
import type {Session} from '../client/main'
import {QuayLights} from './quayLights'
import {Stage} from './stage'
import {Programme,type Listing} from './program'

const edit=[0,1,2,3,4,1,5,0,2,1,3,0,4,1,5,3]
const rows:Listing[]=[
 {name:'八轮接力',tag:'64 秒',sign:'star',detail:'按 1–9 选择灯片，按 A 或 D 推到指定一侧。每轮后半段，跟着光标按空格加花。八轮最高 10,000 分。'},
 {name:'自由调光',tag:'双台',sign:'tape',detail:'拖动推子混合两种图案。Q W E R 控制四层灯光。两秒后按 F 提前收尾。V 换机位，H 隐藏面板，P 拍照。'}
]
export class QuayVisit extends Programme{
 private s!:Stage
 private light!:QuayLights
 private hud=new MixerHUD()
 private tapes:string[]=[]
 private printed=''
 private showing=''
 private reveal=false
 game!:NightSet
 constructor(a:Session){
  super(a,'mix')
  const invited=location.hash.startsWith('#mix=')?location.hash.slice(5):''
  if(invited&&parseGroove(invited))this.showing=invited
  this.list()
 }
 protected list(){
  const book=this.a.db.booth
  this.tapes=['','']
  const add=(take:string,name:string)=>{
   if(take&&!this.tapes.includes(take)){
    const n=parseGroove(take)?.length
    if(n){
     labels.push({name,detail:'回放无声灯光秀　·　'+(n*.125).toFixed(1)+' 秒　·　V 切换机位',sign:'play'})
     this.tapes.push(take)
    }
   }
  }
  const labels=[{...rows[0],detail:rows[0].detail+'  最高 '+book.top+' 分。'},rows[1]]
  add(this.showing,'朋友的灯光秀')
  add(this.printed,'上一场演出')
  add(book.take,'收藏的演出')
  this.options=labels
  this.selection=this.showing?2:0
  this.reveal=false
  super.list()
 }
 protected begin(i:number){
  this.reveal=false
  this.game=new NightSet(i===0?'requests':i===1?'studio':'replay',this.a.db.booth.nights,this.tapes[i])
  this.s=new Stage(this.a,-725.00346,0,-540.29295,undefined,2.02372)
  this.light=new QuayLights(this.s)
  this.hud.show(this.game,false)
 }
 protected advance(_:Input,dt:number){
  const g=this.game
  g.advance(dt)
  if(!g.finished)return
  const db=this.a.db,b=db.booth
  let reward=0
  if(g.mode==='requests'){
   reward=60*g.hits+(g.score>b.top?200:0)+(g.hits===8?360:0)
   db.money+=reward;b.nights++;b.top=Math.max(g.score,b.top)
  }
  this.printed=g.cut
  if(!b.take&&g.mode!=='replay')b.take=this.printed
  this.tapes[2]=this.printed
  this.options[2]={name:'回放这一场',tag:'回放'}
  this.hud.hide()
  this.finish({title:g.mode==='requests'?g.hits===8?'满堂彩':'谢幕':g.mode==='studio'?'已录制':'回放结束',
   score:g.mode==='requests'?g.score+' 分　·　'+g.hits+' / 8':g.seconds.toFixed(1)+' 秒',
   detail:'QUAY 96.2　·　克拉码头　/　无声灯光秀'+(b.take===this.printed?'　·　已收藏':''),reward})
 }
 protected actions(){
  if(this.lobby!=='result'||!this.printed)return ''
  const saved=this.a.db.booth.take===this.printed
  return entry('play-cut','play','回放这一场','切换机位查看灯光')+(saved?'':entry('store-cut','tape','替换收藏','覆盖个人存档里的上一份演出'))+
   entry('share-cut','next','复制演出链接','只含灯光选择、操作和推子位置')+
   (this.reveal?'<input id="mix-url" readonly aria-label="复制演出链接" value="'+escape(hosted+'#mix='+this.printed)+'">':'')
 }
 command(id:string,e?:Event){
  if(this.lobby==='result'){
   if(id==='play-cut'){this.start(2);return}
   if(id==='store-cut'){
    this.a.db.booth.take=this.printed;this.a.save();this.display();toast('已收藏这场灯光秀')
    return
   }
   if(id==='share-cut'){void this.share();return}
  }
  super.command(id,e)
 }
 private async share(){
  const url=hosted+'#mix='+this.printed
  try{await navigator.clipboard.writeText(url);toast('已复制灯光秀链接')}
  catch{
   if(this.lobby!=='result'||this.a.rooms.active!==this)return
   this.reveal=true
   this.display()
   const field=document.querySelector<HTMLInputElement>('#mix-url')!
   field.focus();field.select()
   toast('请复制选中的链接')
  }
 }
 protected press(k:string){
  if(k==='KeyP'){this.shortcuts(k);return}
  const cmd=mixKey(this.game,k)
  if(cmd)this.action('mx-'+cmd)
 }
 protected action(id:string){
  if(!id.startsWith('mx-'))return
  if(id==='mx-pause'){this.hud.hide();this.pause();return}
  if(id==='mx-cam')this.a.r.d.invalidate()
  mixAction(this.game,id.slice(3))
 }
 private shot(g:NightSet){
  const camera=this.s.camera,beat=g.beat,narrow=camera.aspect<1.073
  const shot=g.camera?g.camera-1:edit[Math.floor(beat/8)%edit.length]
  const x=Math.sin(beat*Math.PI/16),y=Math.cos(beat*Math.PI/16)
  const view=(x:number,y:number,z:number,u:number,h:number,w:number,fov:number)=>{
   camera.position.set(x,y,z)
   camera.lookAt(u,h,w)
   camera.fov=fov+(narrow?13:0)
   camera.updateProjectionMatrix()
   if(!g.clean&&g.mode!=='replay')camera.projectionMatrix.elements[9]=narrow?-.108:-.162
   camera.updateMatrixWorld()
  }
  if(shot===0)view(-.941+1.571*x,3.243+.247*y,11.424+.35*y,0,1.53,5,68)
  if(shot===1)view(.711+2.01*x,2.581+.422*y,-9.39+.68*y,.312,1.782,5.921,68)
  if(shot===2)view(1.264+.176*x,2.937+.163*y,9.572+.227*y,.042,2.17,8.079,59)
  if(shot===3)view(-.337+.836*x,2.581+.151*y,5.531+.327*y,0,2.171,8.4,53)
  if(shot===4)view(-4.858+.36*x,2.48+.32*y,-6.64+.241*y,.277,2.426,6.53,68)
  if(shot===5)view(1.75*x,4.55+.08*y,-4.671+.92*y,.088,1.081,5.73,78)
  camera.updateMatrixWorld()
 }
 protected paint(dt:number){
  this.s.reflow()
  this.shot(this.game)
  this.s.draw(dt,hero=>this.light.update(this.game,hero))
  if(this.lobby==='play')this.hud.show(this.game,false)
 }
 protected teardown(){
  this.light.dispose()
  this.s.dispose()
  this.hud.hide()
 }
}
