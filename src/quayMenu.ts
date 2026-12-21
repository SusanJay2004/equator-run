import {reels} from './riverFilm'
import {coverKey,emulsions,stripOf} from './filmLab'
import {hosted} from './bay'
import type {Game} from './game'
import {crate,audible,parseGroove,stepSec,type Control} from './nightSet'
import {icon} from './icons'
import {cash} from './hud'
import {clock,pad} from './math'
import {printGroove} from './nightPrint'

type Page=Game['quayPage']
export function quayHash(hash:string):{page:Page;title:string;take:string}|undefined{
 if(hash==='#mix')return {page:'mix',title:'不眠仓库 · 上台混音',take:''}
 if(hash==='#quay')return {page:'walk',title:'克拉码头 · 河岸夜游',take:''}
 if(hash==='#prints')return {page:'prints',title:'星海照相 · 河上相册',take:''}
 if(hash==='#boat')return {page:'boat',title:'南风号 · 河上摄影',take:''}
 if(hash.startsWith('#mix=')&&parseGroove(hash.slice(5)))return {page:'take',title:'收听朋友的混音',take:hash.slice(5)}
}
const b=(action:string,name:string,cls='',disabled=false)=>
 '<button type="button" data-action="qq-'+action+'" class="'+cls+'"'+(disabled?' disabled':'')+'>'+name+'</button>'
const names:Page[]=['walk','mix','boat','prints','take']
const titles=['码头','混音','游船','相册','母带']
export function sleeve(id:number){
 return '<i class="qSleeve" style="--record:'+crate[id].color+';background-position:'+id%3*50+'% '+Math.floor(id/3)*50+'%"></i>'
}
export function quayAd(g:Game){
 const shut=g.inRun||g.online
 return '<article class="qAd"><div><small>96.2 FM　 /　CLARKE QUAY</small><h3>克拉码头</h3>'+
  '<p>沿着河岸走进不眠仓库，给自己混一张唱片。或是搭上木船，去桥下拍夜景。</p>'+
  b('mix',icon('wave',17)+' 上台混音','qPrimary',shut)+b('walk','河岸夜游','',shut)+'</div></article>'
}
const gallery=()=>'<div class="qSleeves">'+crate.map((q,i)=>sleeve(i)).join('')+'</div>'
const head=(kicker:string,name:string)=>'<div class="qHeading"><small>'+kicker+'</small><h2>'+name+'</h2></div>'
function walk(g:Game){
 const row=(id:string,n:string,english:string,copy:string,art:string)=>
  b(id,'<span>'+art+'</span><div><small>'+english+'</small><h3>'+n+'</h3><p>'+copy+'</p></div>'+icon('next',19),'qSpot')
 return head('SINGAPORE RIVER　 /　'+clock(g.hour),'沿河走走')+
  '<div class="qList">'+row('mix','不眠仓库','SIDE A　 /　96.2 FM','九张唱片，两台唱机。今晚你来打碟。',sleeve(1))+
  row('boat','南风号','SIDE B　 /　RIVER CRUISE','从西岸登船，拍下河上的暮色与灯火。',sleeve(8))+
  row('gate4','云灯街','SIDE C　 /　CANOPY WALK','穿过七盏彩色巨伞，抬头找亮着灯的旧窗。',sleeve(4))+'</div>'+
  '<footer>'+b('gate0','从北岸出发','qPrimary')+b('gate1','去南边水阶')+b('gate3','到舞厅门口')+'</footer>'
}
function performance(g:Game){
 const q=g.profile.booth
 return head('LIVE SET　 /　120 BPM','不眠仓库')+
  gallery()+
  '<div class="qSteps"><div><b>1 — 9</b><span>按数字或点封面，把客人点的歌装上备用唱机。</span></div>'+
  '<div><b>A　D</b><span>把声音推到 A 或 B。每轮 8 秒，接对一首得 900 分。</span></div>'+
  '<div><b>空格</b><span>推好后，最后 8 拍跟着亮灯加花，额外得 350 分。</span></div></div>'+
  '<p class="qHint">自由混音可拖动推子，按 Q W E R 单独开关声部。结束后可存为车载电台，导出 WAV 或分享给朋友。</p>'+
  '<footer>'+b('requests',icon('play',16)+' 接点唱　64 秒','qPrimary')+b('studio','自由混音')+
   '<small>最高分　'+q.top+'</small></footer>'
}
export const currentCut=(g:Game)=>g.archived?g.profile.booth.take:g.lastSet?.cut||g.guestTake||g.profile.booth.take
const stamp=(seconds:number)=>pad(seconds/60)+':'+pad(seconds%60)
function strip(tape:Control[],amplitude?:number[]){
 let out='<div class="qStrip">'
 for(let i=0;i<tape.length;i+=2){
  const v=tape[i],id=audible(v)
  const level=amplitude?.[i]
  const height=level===undefined?(v.fill||tape[i+1].fill?100:26+10*[1,2,4,8].filter(n=>v.stems&n).length+(i%4===0?9:0)):Math.round(2+level*98)
  out+='<i style="--record:'+crate[id].color+';height:'+height+'%"></i>'
 }
 return out+'</div>'
}
function printTake(g:Game){
 const cut=currentCut(g),tape=parseGroove(cut),m=g.archived?undefined:g.lastSet,book=g.profile.booth,scored=m?.mode==='requests'
 if(!tape)return head('QUAY　 /　96.2 FM','空白母带')+gallery()+
  '<p class="qHint">完成一段演出，就能在这里回听。第一段会自动留在车上，随时可以换成新录音。</p><footer>'+b('mix','前往混音台','qPrimary')+'</footer>'
 const friend=cut===g.guestTake&&g.guestTake!=='',stored=book.take===cut
 const collection=Array.from(new Set(tape.map(audible)))
 const title=scored?m.hits===8?'全场安可':'午夜点唱单':friend?'朋友的混音':m?.mode==='studio'?'我的现场':'河畔母带'
 const caption=stored?'已收进车载电台和公寓唱片机，按 N 选 QUAY。':book.take?'车里已有一份录音，换带会替换原来的版本。':'保存后，在车上按 N 选 QUAY，也可回公寓播放。'
 return head('QUAY 96.2　 /　'+stamp(tape.length*stepSec)+'　 /　STEREO',title)+
  (scored?'<div class="qStats"><span><small>得分</small><b>'+m.score+'</b></span><span><small>接歌</small><b>'+m.hits+' / 8</b></span><span><small>小费</small><b>'+cash(g.takePay)+'</b></span><span><small>生涯最佳</small><b>'+book.top+'</b></span></div>':'')+
  '<div class="qRecord">'+sleeve(collection[0])+'<div>'+strip(tape,m?.dynamics)+'<small>'+collection.length+' 张　·　'+collection.map(i=>crate[i].name).join(' / ')+'</small></div></div>'+
  '<p class="qHint" id="cutHint">'+caption+'</p>'+
  '<footer>'+b('listen',icon('play',17)+' 回放','qPrimary')+b('wav','下载 WAV')+b('share','复制链接')+
   b(stored?'radio':'retain',stored?'收听 96.2':book.take?'换带':'保存到电台')+(book.take&&(book.take!==(g.lastSet?.cut||g.guestTake))&&(g.lastSet||g.guestTake)?b('recall',g.archived?'新录音':'老录音'):'')+b('mix','再来一场')+'</footer>'
}
function hold(g:Game){
 const m=g.mix!
 return head('ON HOLD　 /　'+stamp(m.seconds)+'　·　'+stamp(m.end),'演出暂停')+gallery()+
 '<p class="qHint">按 V 换机位，H 收起面板。'+(m.mode==='studio'?'完成一个小节后，按 F 可以提前收音。':m.mode==='requests'?'数字键选歌，A 或 D 推向目标唱机，最后 8 拍按空格加花。':'这段演出将按原样回放。')+'</p>'+
 '<p class="qHint">退出将回到舞池。'+(m.mode==='replay'?'':'未完成的演出不会保留。')+'</p>'+
 '<footer>'+b('back','继续','qPrimary')+(m.canEnd?b('end','本小节收音'):'')+b('quit','结束并退出')+'</footer>'
}
export function quayMenu(g:Game){
 const p=g.quayPage
 const menu=g.mix||g.cruise?'':names.map((name,i)=>b(name,titles[i],name===p?'active':'')).join('')
 const page=g.cruise?boatPause(g):g.mix?hold(g):p==='prints'?album(g):p==='mix'?performance(g):p==='take'?printTake(g):p==='boat'?boatAdvert(g):walk(g)
 const frame=!g.cruise&&p==='prints'?stripOf(g).find(n=>n.key===coverKey(g)&&n.src):undefined
 const featured=frame?'<figure class="qDevelop"><img alt="'+frame.name+'" style="filter:'+emulsions[g.grade].effect+'" src="'+frame.src+'"><figcaption><small>'+frame.en+'</small><b>'+frame.name+'　 '+frame.minute+'</b></figcaption></figure>':''
 const poster=g.cruise||p==='boat'||p==='prints'?' qRiver qReel'+g.filmReel:''
 return '<div class="qPoster'+poster+(featured?' qPrint':'')+'">'+featured+'<div><small>CLARKE QUAY　 /　SINGAPORE</small><h2>克拉码头</h2></div></div>'+
 '<div class="qBooth"><nav>'+menu+b('back',icon('close',17)+(g.mix||g.cruise?'继续':'返回'),'qClose')+'</nav><section>'+page+'</section></div>'
}
function boatAdvert(g:Game){
 const a=g.filmReel
 return head('WEST PIER　 /　212 M　 /　79 SEC','南风号')+
 '<div class="qSails">'+reels.map((r,i)=>b('roll'+i,
 '<small>'+clock(r.hour)+'　/　'+r.en+'</small><strong>'+r.name+'</strong><span>最佳　'+g.profile.river.sheets[i]+' / 600</span>','qSail qReel'+i+(a===i?' chosen':''))).join('')+'</div>'+
 '<p class="qHint">跟着船长找六处风景。取景框亮起时按空格，倒数到 0 的一刻最好。R 回到本段，U 切换手动构图，每张 80 分以上另奖 S$ 55。</p>'+
 '<p class="qHint">自由游船随时可拍，照片直接下载。V 换机位，拖动转向，滚轮变焦。按 H 隐藏面板。</p>'+
 '<footer>'+b('board',icon('play',16)+' 登船拍照','qPrimary')+b('free','自由游船')+b('gate2','去西岸码头')+'</footer>'
}
function boatPause(g:Game){
 const a=g.cruise!
 return head('ON BOARD　 /　'+stamp(a.clock)+'　·　'+stamp(a.clock+a.left),'航程暂停')+
 '<div class="qSail qReel'+a.reel+'"><small>'+a.plan.en+'</small><strong>'+a.plan.name+'</strong><span>'+(a.free?'自由游船':a.count+' / 6　　'+a.score+' 分')+'</span></div>'+
 '<p class="qHint">拖动或按方向键转动镜头，＋ / − 变焦，C 慢放，R 重拍。按 V 换机位，U 回导览，H 隐藏面板。'+
 (a.free?'随时按空格拍照。':'在导览机位按空格拍摄任务。隐藏面板或切换到其他机位，可以直接拍照下载。')+'</p>'+
 '<p class="qHint">提前下船会放弃这趟未冲印的底片。</p>'+
 '<footer>'+b('back','继续','qPrimary')+b('ashore','提前下船')+'</footer>'
}
function album(g:Game){
 const a=g.riverRoll?.reel===g.filmReel?g.riverRoll:undefined
 const f=stripOf(g),first=coverKey(g),any=f.some(n=>n.src),r=g.filmReel
 const m=!!a&&!g.showArchive,win=!!g.profile.river.window&&g.profile.river.pick===first
 const prefix=m?'本航次　'+a.score+' / 600 分　　+'+cash(a.pay)+'　　实拍 '+a.count+'/6':'历史精选　'+f.filter(n=>n.src).length+'/6'
 const info=!any?'拍完一趟船，就有了第一张底片。':m?'点选封面，空位由往期精选补齐。离开游戏前可下载本次大图。':'历史精选以小图保存在此浏览器。再次登船可更新最佳成绩。'
 const tiles=f.map((n,j)=>b('cover'+j,(n.src?'<img src="'+n.src+'" alt="'+n.name+'" style="filter:'+emulsions[g.grade].effect+'">':'')+
 '<small>'+pad(j+1)+'</small><span>'+n.name+(n.src?'　'+n.score:'')+'</span>','qFrame'+(n.src&&first===n.key?' chosen':''),!n.src)).join('')
 return '<header class="qLab"><div><small>'+reels[r].en+'　/　'+prefix+'</small><h2>星海照相</h2></div>'+
  '<div>'+b('roll'+(1-r),r?'看晨光':'看夜景','qBtn')+(a?b('archive',m?'历史精选':'本航次','qBtn'):'')+'</div></header>'+
  '<div class="qPhotos">'+tiles+'</div>'+
  '<div class="qGrades">'+emulsions.map((x,i)=>b('grade'+i,x.name,i===g.grade?'selected':'',!any)).join('')+'</div>'+
  '<p class="qHint" id="qLabStatus">'+info+'</p><footer>'+
  (any?b('card','导出旅行卡','qPrimary')+b('original','单张 PNG')+b('hang',win?'更新橱窗':'挂到橱窗'):'')+
  b('gate5','去照相馆')+b('boat','再登船',any?'':'qPrimary')+'</footer>'
}

const hint=(msg:string)=>{
 const el=document.getElementById('cutHint')
 if(el)el.textContent=msg
}
export async function shareCut(take:string){
 if(!parseGroove(take))return
 const url=hosted+'#mix='+take
 try{
  await navigator.clipboard.writeText(url)
  hint('链接已复制。朋友打开后，选「收听朋友的混音」就能回放。')
 }catch{
  const el=document.getElementById('cutHint')
  if(!el)return
  hint('选中后复制链接')
  const text=document.createElement('input')
  text.value=url;text.readOnly=true;text.setAttribute('aria-label','演出链接')
  el.appendChild(text);text.focus();text.select()
 }
}
let saving=false
export async function saveCut(take:string){
 const tape=parseGroove(take)
 if(saving||!tape)return
 saving=true
 try{
  const gen=printGroove(tape)
  hint('正在合成 WAV …')
  for(;;){
   const next=gen.next()
   if(next.done){
    const url=URL.createObjectURL(new Blob([next.value],{type:'audio/wav'}))
    const a=document.createElement('a')
    a.href=url;a.download='Equator-Run-QUAY-'+Math.round(tape.length*stepSec)+'s.wav'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(url),36000)
    hint('已生成 44.1 kHz 立体声 WAV，查看浏览器下载列表。')
    return
   }
   hint('制成母带　'+Math.floor(next.value*100)+' %')
   await new Promise<void>(resolve=>setTimeout(resolve,1))
  }
 }catch{hint('导出未完成。可以先复制演出链接，再重试。')}
 finally{saving=false}
}
export function quayKey(k:string){
 if(k==='Escape'||k==='Tab')return 'back'
 const controls=Array.from(document.querySelectorAll<HTMLButtonElement>('.qDialog button:not(:disabled)'))
 const i=controls.findIndex(b=>b===document.activeElement)
 if(k.startsWith('Arrow')&&controls.length){
  const n=i<0?0:(i+(k==='ArrowUp'||k==='ArrowLeft'?-1:1)+controls.length)%controls.length
  const target=controls[n]
  target.focus();target.scrollIntoView({block:'nearest'})
 }
 if(k==='Enter'||k==='Space'){
  const target=i>=0?controls[i]:controls.find(b=>b.classList.contains('qPrimary'))
  target?.click()
 }
 return ''
}
