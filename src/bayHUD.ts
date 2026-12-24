import {BayShow,defaultText,invite,messageForSky,scenes,skyShells} from './bay'
import {icon,key} from './icons'
import {el,visible as show,fill as html} from './sg/client/dom'
import {floor,pad} from './math'
import type {City} from './scene'
import type {Game} from './game'

const control=(id:string,s:string,k='',extra='')=>'<button type="button" data-action="bay-'+id+'" '+extra+'>'+(k?key(k):'')+s+'</button>'
const fontColor=['#ffc167','#73caff','#ff79aa','#75eabb']
function launch(i:number){
 return control(String(i),'<i></i>'+skyShells[i],String(i+1),'style="--hue:'+fontColor[i]+'"')
}
const ui='<div class="bayRibbon"><header><aside><strong id="bayTitle"></strong><small id="bayClock"></small></aside>'+
 '<nav>'+control('view','<span id="bayView"></span>','V')+control('photo',icon('camera',18),'P','aria-label="保存照片"')+
 control('hide','隐藏','H')+control('back',icon('close',18),'','aria-label="返回栈道"')+'</nav></header>'+
 '<footer><div id="bayLine"><span id="bayPosition"></span><div id="bayMarkers"></div>'+
 scenes.map((title,i)=>control('s'+i,'<i>0'+(i+1)+'</i> '+title)).join('')+'</div>'+
 '<div class="bayRow"><div>'+control('pause','<span id="bayPlay"></span>','','aria-label="播放或暂停"')+
 control('repeat','重播','R')+'</div><div id="bayKeys">'+[0,1,2,3].map(launch).join('')+
 control('undo','撤销','','title="退格键撤销上一发"')+'</div><div>'+
 control('write','写信','T')+control('share','分享','C')+'</div></div></footer></div>'+
 '<button type="button" data-action="bay-hide" id="bayReveal" aria-label="显示控制栏" hidden></button>'+
 '<div role="status" id="bayTip" hidden></div>'+
 '<div id="bayEdit" hidden><section><small>MARINA BAY　 /　 LIGHT LETTERS</small><h2>把这句话写在天上</h2>'+
 '<input id="bayMessage" maxlength="32" type="text" aria-label="寄语" placeholder="'+defaultText+'" autocomplete="off" spellcheck="false">'+
 '<p id="bayPreview"></p><p>最多 8 个汉字或 16 个英文字母。分享链接会带上这句话和自编烟花，拿到链接的人都能看到。</p>'+
 '<div>'+control('cancel','返回')+control('apply','预览第四幕')+'</div><hr><p>每次燃放都会记入时间轴，重播时可以接着加。最多 64 发。</p>'+
 '<div>'+control('clear','清空烟花')+control('share','复制链接')+'</div>'+
 '<input readonly id="bayURL" aria-label="演出链接" hidden></section></div>'

export function still(city:City,g:Game){
 const d=city.display,light={...g.state,hour:21.33,rain:0,wet:.87,flash:0}
 city.draw(g.p,g.traffic,g.parked,light,0,false,false,g)
 d.canvas.toBlob(blob=>{
  if(!blob){g.bay?.say('保存失败，请重试');return}
  const a=document.createElement('a'),url=URL.createObjectURL(blob)
  a.href=url;a.download='Light-Letters-'+Date.now()+'.png';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),20000)
  g.bay?.say('已拍下这一刻')
 })
}
export class BayHUD{
 private message:HTMLInputElement
 private lastMarkers=''
 private lastTime=''
 private last?:BayShow
 private armed=0
 constructor(private act:(v:string)=>void){
  html('bayBoard',ui)
  const entry=this.message=el<HTMLInputElement>('bayMessage')
  entry.addEventListener('input',()=>this.preview())
  entry.addEventListener('keydown',e=>{
   if(!e.isComposing&&e.key==='Enter'){e.preventDefault();e.stopPropagation();this.act('apply')}
  })
 }
 active(showing:boolean){show('bayBoard',showing)}
 dispose(){this.active(false);this.last=undefined;el('bayBoard').replaceChildren()}
 private preview(){
  el('bayPreview').textContent='天空预览　'+(messageForSky(this.message.value)||defaultText)
  show('bayURL',false)
 }
 private async share(b:BayShow){
  if(b.editor)b.message=messageForSky(this.message.value)||defaultText
  const url=invite(b)
  try{
   await navigator.clipboard.writeText(url)
   b.say('链接已复制　·　包含寄语和 '+b.cues.length+' 发自编烟花')
  }catch{
   if(b!==this.last)return
   if(!b.editor){b.compose();this.message.value=b.message;this.preview()}
   show('bayEdit',true);show('bayURL',true)
   const input=el<HTMLInputElement>('bayURL')
   input.value=url;input.focus();input.select()
   b.say('请复制已选中的链接')
  }
 }
 press(b:BayShow,id:string){
  if(id==='share'){void this.share(b);return}
  if(b.editor){
   if(id==='apply'||id==='cancel'||id==='back')b.closeEditor(id==='apply'?this.message.value:undefined)
   if(id==='clear'){
    if(!b.cues.length){b.say('还没有自编烟花');return}
    if(this.armed>performance.now()){b.cues=[];b.say('已清空自编烟花');this.armed=0;show('bayURL',false)}
    else{b.say('再按一次清空烟花');this.armed=performance.now()+2500}
   }
   return
  }
  if(id==='write'){
   b.compose();this.armed=0
   this.message.value=b.message===defaultText?'':b.message
   this.preview();show('bayEdit',true)
   this.message.focus();this.message.select()
  }
  if(id==='pause')b.toggle()
  if(id==='repeat')b.seek(0)
  if(id==='prev'||id==='next')b.change(id==='prev'?-1:1)
  if(id==='view')b.view=(b.view+1)%3
  if(id==='hide')b.hidden=!b.hidden
  if(id==='undo')b.undo()
  if(/^s[0-4]$/.test(id))b.seek(+id[1]*16)
  if(id==='fire'||/^[0-3]$/.test(id))b.fire(id==='fire'?b.cues.length%4:+id)
 }
 update(b:BayShow){
  this.last=b
  this.active(true)
  const e=el('bayBoard')
  e.classList.toggle('clean',b.hidden);show('bayReveal',b.hidden)
  show('bayEdit',b.editor)
  show('bayTip',b.toast>0&&!b.hidden)
  if(b.toast>0&&el('bayTip').textContent!==b.notice)el('bayTip').textContent=b.notice
  if(b.hidden)return
  const now=[b.scene,b.view,floor(b.t),b.paused,b.cues.length,b.done].join()
  if(now!==this.lastTime){
   html('bayTitle',b.done?'天亮之前，再看一场':'滨海来信　'+scenes[b.scene])
   html('bayClock',pad(floor(b.t/60))+':'+pad(b.t%60)+' / 01:20　·　自编烟花 '+b.cues.length+' / 64')
   html('bayView',['岸边','航拍','水面'][b.view])
   html('bayPlay',icon(b.paused?'play':'pause',18))
   el('bayLine').querySelectorAll('button').forEach((el,i)=>el.classList.toggle('live',i===b.scene))
   this.lastTime=now
  }
  const signature=b.cues.map(c=>4*c.tick+c.kind).join()
  if(signature!==this.lastMarkers){
   html('bayMarkers',b.cues.map(c=>'<b style="left:'+c.tick/16+'%;background:'+fontColor[c.kind]+'"></b>').join(''))
   this.lastMarkers=signature
  }
  el('bayPosition').style.transform='scaleX('+b.t/80+')'
 }
}
