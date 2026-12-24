import {BayHUD} from '../../bayHUD'
import {BayShow,decodeBay,bayKeys} from '../../bay'
import type {Input} from '../../motion'
import {seaLevel} from '../ground'
import {showTime} from '../marinaShow'
import {saveFile} from '../client/dom'
import type {Session} from '../client/main'
import type {Interior} from './stage'

export class BayVisit implements Interior{
 id='letters'
 readonly b:BayShow
 private ui=new BayHUD(s=>this.press(s))
 private camera=false
 get yaw(){return this.a.point.yaw}
 constructor(private a:Session){
  const card=decodeBay(location.hash)
  this.b=new BayShow(card)
  if(!card&&location.hash.startsWith('#bay='))this.b.say('无法读取这封信，已为你打开默认演出。')
  a.r.v.landmarks.letters=this.b
  a.i.sky.setTime('hold',21.33);a.i.sky.weather='after'
  a.i.sky.step(a.point,0,Date.now(),true)
  this.ui.update(this.b);a.r.d.invalidate()
 }
 tick(_:Input,dt:number){this.b.update(dt)}
 draw(dt:number){
  const {a,b}=this,{r}=a
  r.reflow()
  const pose=showTime(b,r.d.camera.aspect,a.g.reduced)
  r.render(dt,{steady:true,hide:true,pose,mirror:seaLevel})
  if(this.camera){
   this.camera=false
   r.d.r.domElement.toBlob(o=>{
    if(o)saveFile(o,'Light-Letters-'+Date.now()+'.png')
    b.say(o?'已拍下这一刻':'保存失败，请重试')
   },'image/png')
  }
  this.ui.update(b)
 }
 private press(op:string){
  if(op==='back'&&!this.b.editor){this.a.rooms.exit();return}
  if(op==='photo'&&!this.b.editor){this.camera=true;return}
  this.ui.press(this.b,op)
  if(['view','apply','repeat','prev','next'].includes(op)||/^s[0-4]$/.test(op))this.a.r.d.invalidate()
 }
 key(k:string){if(bayKeys[k])this.press(bayKeys[k])}
 command(id:string){if(id.startsWith('bay-'))this.press(id.slice(4))}
 close(){
  this.ui.dispose()
  this.a.r.v.landmarks.letters=undefined
  this.a.r.apply(false,true)
 }
}
