import {fares,fareCell} from './fares'
import {CabTrip,cabBook,Receipt} from './cab'
import {Game} from './game'
import {fmtTime,pad} from './math'
import {icon,key} from './icons'
import {el,show,html,cash} from './hud'
import faces from '../assets/fares.webp'

document.documentElement.style.setProperty('--passengers','url("'+faces+'")')
export const cabId=(hash:string)=>/^#cab=[1-6]$/.test(hash)?Number(hash.slice(-1))-1:-1
const face=(id:number)=>'<span class="cabFace" style="background-position:'+fareCell(id)+'"></span>'
const stars=(n:number)=>'★ '+(n/10).toFixed(1)
export function cabList(g:Game){
 const a=g.profile,scores=a.cabs
 return '<header class="sectionTitle"><h2>夜班来客</h2><small>AFTER HOURS　/　'+cabBook(scores)+' 位乘客　·　'+scores.filter(Boolean).length+' / 12 张票</small></header>'+
  '<p class="fine cabIntro">从路边接一位乘客。每个人都有两条路可走。靠近黄色车位，减速按 E。精准停车和舒适驾驶可以多拿小费。</p>'+
  '<div class="cabList">'+fares.map((f,i)=>{
   const route=(k:number)=>{
    const n=scores[2*i+k]
    return '<span class="'+(n?'stamped':'')+'">'+(n?f.tokens[k]+'　'+stars(n):(k?'绕路':'直达')+'　·　未收录')+'</span>'
   }
   return '<button data-action="fare-'+i+'">'+face(i)+'<section><small>'+pad(i+1)+'　'+f.name+'　/　'+f.profession+'</small><h3>'+f.title+'</h3>'+route(0)+route(1)+'</section>'+icon('next',17)+'</button>'
  }).join('')+'</div>'
}
export function cabTalk(a:CabTrip|undefined,touch:boolean){
 const b=el('cabTalk')
 const talk=!!a?.line
 show('cabTalk',talk)
 document.body.classList.toggle('cabLock',!!a?.locked)
 if(!a||!talk)return
 const f=a.fare
 const action=(id:number,line:string,place:string)=>'<button data-action="farepick-'+id+'">'+(touch?'':key(String(id+1)))+'<span><b>'+line+'</b><small>'+place+'</small></span>'+icon('next',15)+'</button>'
 const next=a.phase==='errand'||a.phase==='leave'||a.phase==='bye'
 const choices=a.choosing?'<div class="cabChoices">'+action(0,f.direct,'直达　'+f.finish.name)+action(1,f.detour,'绕道　'+f.extra.name)+'</div>':''
 const advance=a.advance?'<button class="cabAdvance" data-action="cabskip">'+(touch?'':key('E'))+a.advance+icon('next',16)+'</button>':''
 const line='<div class="cabLine">'+face(a.n)+'<section><b>'+f.name+'<small>'+f.tag+'</small></b><p>'+a.line+'</p></section></div>'+choices+advance
 b.className=next?'arrival':a.choosing?'choose':'journey'
 if(line!==b.dataset.value){
  html('cabTalk',line)
  b.animate([{opacity:.2,translate:'0 10px'},{opacity:1,translate:'0 0px'}],{duration:230})
 }
}
export function receiptHTML(r:Receipt,pay:number){
 const f=fares[r.n],path=r.path
 return '<div class="cabReceipt"><small>NIGHT TAXI　　　/　　　'+pad(r.n*2+path+1)+'　　　·　　　'+(r.first?'新车票':'再次相遇')+'</small>'+
 '<div class="cabReceiptHead">'+face(r.n)+'<div><b>'+f.name+'　·　'+(path?'绕道':'直达')+'</b><h3>'+f.tokens[path]+'</h3></div><strong>'+stars(r.rating)+'</strong></div>'+
 '<p>'+f.endings[path]+'</p><div class="cabMoney">'+
 '<span>'+fmtTime(r.seconds)+'　·　精准 '+r.aligned+' / '+r.stops+'</span><b>+ '+cash(pay)+'</b></div>'+
 '车费 '+r.base+'　/　小费 '+r.tip+(r.first?'　/　首获 +280':'')+'</div>'
}
// The paper ticket is composed at print resolution. It never stores or uploads a screen capture.
export async function cabPoster(r:Receipt){
 const f=fares[r.n],im=new Image()
 im.src=faces
 await im.decode()
 const page=document.createElement('canvas');page.width=1080;page.height=1512
 const c=page.getContext('2d')!,ink='#142732',gold='#ffb44e',paper='#fff3d6'
 const fill=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const line=(v:string,x:number,y:number,size:number,color:string,align:CanvasTextAlign='left',font='',width=921)=>{
  c.fillStyle=color;c.textAlign=align
  c.font=font||'700 '+size+'px Space,"Microsoft YaHei",system-ui,sans-serif'
  c.fillText(v,x,y,width)
 }
 fill(0,0,1080,1512,ink);fill(30,30,1020,1452,paper)
 fill(30,30,1020,114,gold)
 line('EQUATOR RUN',76,108,62,ink,'left','italic 800 62px Drive')
 line('NIGHT TAXI     /     SINGAPORE',1003,99,27,ink,'right')
 const u=im.width/3
 c.drawImage(im,(r.n%3)*u,Math.floor(r.n/3)*u+u*.089,u,u*.706,30,144,1020,720)
 const shade=c.createLinearGradient(0,580,0,865)
 shade.addColorStop(0,'#07142000');shade.addColorStop(1,'#071420f4')
 c.fillStyle=shade;c.fillRect(30,580,1020,285)
 line('NO. '+pad(r.n*2+r.path+1)+'    /    '+f.tag,78,736,30,gold)
 line(f.title,74,824,71,paper)
 line(f.name+'  ·  '+f.profession,1002,818,33,paper,'right')
 line(f.pick.name+'　→　'+f.finish.name,78,940,33,ink)
 line((r.path?'绕道　':'直达　')+f.tokens[r.path],77,1019,51,ink)
 line(stars(r.rating),1000,1015,47,'#aa4c29','right')
 const words=f.endings[r.path]
 let row='',z=1094
 for(const a of words){
  if(row.length>=23&&!'。，！？、”』'.includes(a)){line(row,78,z,39,ink);z+=61;row=''}
  row+=a
 }
 line(row,78,z,39,ink)
 for(let x=30;x<=1030;x+=30)fill(x,1256,18,3,ink)
 for(const x of [30,1050]){c.fillStyle=ink;c.beginPath();c.arc(x,1256,26,0,Math.PI*2);c.fill()}
 line('留在车上的纪念品',78,1322,28,'#985334')
 line(f.gift,78,1384,43,ink)
 line('METER   '+fmtTime(r.seconds),1002,1322,27,ink,'right')
 line('S$ '+(r.base+r.tip)+'.00',1002,1390,59,ink,'right','italic 800 59px Drive')
 line('赤 道 夜 航     /     夜 班 来 客',78,1446,24,ink)
 line('THANK YOU FOR RIDING WITH US',1000,1446,23,ink,'right')
 const link=document.createElement('a')
 link.download='Equator-Ticket-'+pad(r.n*2+r.path+1)+'.png'
 link.href=page.toDataURL('image/png');link.click()
}
