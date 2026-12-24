import type {Mosaic} from './inlay'
type Workshop={profile:{ceramics:Mosaic[]};east:{inlay?:Inlay};hasStreetExit?:boolean}
import {Inlay,murals,restored} from './inlay'
import {icon} from './icons'
import tilemasters from '../assets/tilemasters.webp'

const button=(id:string,title:string,cls='',disabled=false)=>'<button data-action="ee-'+id+'" class="eeBtn '+cls+'"'+(disabled?' disabled':'')+'>'+title+'</button>'
const banner=(title:string,sub:string,s:string,label:string)=>'<header><div><small>'+sub+'</small><h2>'+title+'</h2></div>'+button(s,icon('back',16)+' '+label,'eeClose')+'</header>'
const paper='style="--glazed:url(&quot;'+tilemasters+'&quot;)"'
const finished=(id:number)=>'<span class="inPicture" style="--motif:'+id*50+'%"></span>'
function select(g:Workshop){
 const a=g.profile.ceramics
 return '<section class="eeSheet inLobby" '+paper+'>'+banner('南屏花砖工坊','KATONG　/　PEONY HALL','back',g.hasStreetExit?'回街面':'回庭院')+
 '<p>用旧照片对照，把三幅瓷画拼回去。每修好一幅，就能在南窗工作室的墙上看见它。</p>'+
 '<div class="inPieces">'+murals.map(({en,name,n,price},i)=>{
  const q=a[i],done=q.cells.every((v,k)=>v===4*k)
  return '<button data-action="ee-art'+i+'">'+finished(i)+'<div><small>'+en+'　/　'+n+' × '+n+'</small><strong>'+name+'</strong>'+
   '<span>'+['旋转','交换','旋转与交换'][i]+'<i>'+(done?'已装裱':q.moves?'继续 · '+q.moves+' 步':q.solved?'再试一次':'S$ '+price)+'</i></span></div></button>'
 }).join('')+'</div><footer><span>修复 '+restored(a)+' / 3　·　进度自动保存</span>'+button('guide',g.hasStreetExit?'城市生活':'东岸手册','eeSmall')+'</footer></section>'
}
function square(a:Inlay,i:number){
 const n=a.m.n,code=a.cells[i],id=code>>2
 const x=(a.index*n+id%n)/(n*3-1)*100,y=Math.floor(id/n)/(n-1)*100
 const chosen=a.chosen===i,here=a.cursor===i,hint=a.hint===i||a.mate===i
 const from=a.to===i?a.from:a.from===i?a.to:i
 const spin=from===i&&a.to===i?a.spin:0
 const rotate=(code%4)*90
 const css='--turn:'+rotate+'deg;--spin:'+(rotate-90*spin)+'deg;--dx:'+((from%n)-(i%n))*100+'%;--dy:'+Math.round(Math.floor(from/n)-Math.floor(i/n))*100+'%;background-size:'+n*300+'% '+n*100+'%;background-position:'+x+'% '+y+'%'
 return '<button class="inTile'+(chosen?' inPicked':'')+(here?' inCursor':'')+(hint?' inHint':'')+(code===i*4?' inReady':'')+(spin||i!==from?' inMove':'')+'" data-tile="'+i+'" data-action="ee-pos'+i+'" aria-label="第 '+(i+1)+' 片'+(chosen?'，已选':'')+(code===4*i?'，已复原':'')+'">'+
 '<span style="'+css+'"></span></button>'
}
function stats(a:Inlay){
 const panel=a.q
 return '<div class="inCount">'+[['归位',a.placed+' / '+a.cells.length],['步数',panel.moves],['提示',panel.helps]].map(([k,v])=>'<span><b>'+v+'</b><small>'+k+'</small></span>').join('')+'</div>'
}
export function inlayPrint(g:Workshop){
 const a=g.east.inlay
 if(!a)return select(g)
 const {name,n,en,rule,story}=a.m
 const art=a.done||a.peek?finished(a.index):a.cells.map((_,i)=>square(a,i)).join('')
 const body=a.done?
  '<p>'+story+'</p>'+stats(a)+'<div class="inPrize"><b>'+(a.payout?'首次修复　+ S$ '+a.payout:'已装裱')+'</b>'+
  '<small>最佳 '+a.q.best+' 步　·　每次提示计 4 步</small></div>'+button('wall','回家看看','eePrimary')+
  button('art'+(a.index+1)%3,'下一幅 · '+murals[(a.index+1)%3].name+'　↵')+button('restart','重拼这一幅','eeSmall'):
  stats(a)+'<p class="inRule">'+(a.peek?'这是修复后的样子。找一找每片砖的方向。':a.suggested||rule)+'</p>'+
  '<div class="inTools">'+button('look',a.peek?'继续拼图':'看原图 R',a.peek?'eePrimary':'')+
  button('help','提示 H','',a.peek||a.confirm)+
  (a.index!==1?button('left','↶　左转 Q','',a.peek)+button('right','↷　右转 E','',a.peek):'')+
  button('undo','撤销 Z','',!a.history.length)+button('restart','重拼')+'</div>'+
  '<small class="inKeys">方向键移动 · 回车选砖 · 绿色角标表示归位。<br>每次提示计 4 步，撤销计 1 步。</small>'
 return '<section class="inStudy" '+paper+'><div class="inWood"><div class="inCanvas" style="--size:'+n+'">'+art+'</div></div>'+
 '<div class="eeSheet">'+banner(name,en+'　/　'+n+' × '+n,'browse','换画')+
 (a.confirm?'<h3>从第一步重拼？</h3><p>这一局的进度会重置。已装裱的画和最佳成绩都会保留。</p>'+button('exit','保留进度','eePrimary')+button('restart','重拼这一幅','eeFire'):body)+
 '</div></section>'
}

export function inlayKeys(a:Inlay,k:string){
 if(k==='Escape')return 'exit'
 if(a.confirm)return k==='Enter'?'restart':''
 if(a.done)return k==='Enter'?'art'+(a.index+1)%3:k==='KeyJ'?'wall':''
 if(k==='KeyR'||a.peek&&k==='Enter')return 'look'
 if(a.peek)return ''
 if(k==='ArrowUp'||k==='ArrowLeft'||k==='ArrowDown'||k==='ArrowRight'||/^Key[WASD]$/.test(k)){
  const u=['ArrowRight','KeyD'].includes(k)?1:['ArrowLeft','KeyA'].includes(k)?-1:0
  a.step(u,u?0:['ArrowDown','KeyS'].includes(k)?1:-1)
  a.from=a.to=-1
  return 'focus'
 }
 if(k==='Enter'||k==='Space')return 'pos'+a.cursor
 if(k==='KeyQ')return 'left'
 if(k==='KeyE')return 'right'
 if(k==='KeyZ')return 'undo'
 if(k==='KeyH')return 'help'
 return ''
}
