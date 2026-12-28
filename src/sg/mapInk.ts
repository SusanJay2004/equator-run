import {riady,graduation} from './townPlan'
import {Area,Atlas,Bounds,cellRange,Street,Tower} from './atlas'
import type {P} from '../math'
import {mast,promenadeLine,ridges,wings,shopLots} from './resortPlan'
import {containers,berthPoint,eastGate} from './tuasPlan'
import {boardwalkFootprint} from './gatewayRoute'
type Pen=CanvasRenderingContext2D
export function poly(c:Pen,a:Float32Array,loop=true){
 c.moveTo(a[0],a[1])
 for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
 if(loop)c.closePath()
}
function footprint(c:Pen,p:Area){
 poly(c,p.points)
 if(p.holes)for(const q of p.holes)poly(c,q)
}
function near(b:Bounds,s:Bounds){return s.left<=b.right&&s.top<=b.bottom&&s.right>=b.left&&s.bottom>=b.top}
export function canvas(w:number,h:number,read=false){
 const node=document.createElement('canvas')
 node.width=w;node.height=h
 return node.getContext('2d',{willReadFrequently:read})!
}
export function mapBox(x:number,z:number,w:number,d:number){
 return {left:x-w*.5,right:x+w*.5,top:z-d*.5,bottom:z+d*.5}
}
export function transform(c:Pen,b:Bounds){
 const sx=c.canvas.width/(b.right-b.left),sy=c.canvas.height/(b.bottom-b.top)
 c.setTransform(sx,0,0,sy,-b.left*sx,-b.top*sy)
 return sx
}
export function featureSet(a:Atlas,b:Bounds,roads:boolean,build:boolean){
 const areas=new Set<Area>(),ways=new Set<Street>(),towers=new Set<Tower>()
 cellRange(b.left,b.top,b.right,b.bottom,id=>{
  const p=a.cells.get(id)
  if(!p)return
  for(const s of p.areas)if(near(b,s))areas.add(s)
  if(roads)for(const s of p.streets)if(near(b,s))ways.add(s)
  if(build)for(const s of p.towers)if(near(b,s))towers.add(s)
 })
 return {areas:[...areas].sort((p,q)=>p.kind-q.kind),ways:[...ways],towers:[...towers]}
}
const sea='#081624',earth='#203340',deep='#0a1f2d',lawn='#183e39'
const chartColors=[earth,sea,'#113532',lawn,'#705e4b','#225653','#125163','#233f4a','#294155','#3a4e5f','#425566']
// Ground channels. Red distinguishes land from open water. Green encodes
// the surface class. Blue carries narrow distant roads and airfield markings.
const cover=['#ff2000','#000000','#ffc800','#ff9900','#ffff00','#ff7400','#001111','#ff1200','#ff2000','#ff0a00','#ff0800']
export const gardenDistricts=[
 [-19730,-7372,-17606,-5722],[-9175,-2463,-8406,-2019],[-9372,-1883,-7096,-791],
 [-3925,3038,-2723,3721],[-4480,3291,-3202,3832]
]
export function college(x:number,z:number){
 return (x< -17606&&x> -19730&&z> -7372&&z< -5722)||
  (x< -7096&&x> -9372&&z> -2463&&z< -791)
}
function greener(c:Pen,sites:Area[],a:Atlas,b:Bounds,local:boolean){
 const boxes=gardenDistricts.filter(([x,z,u,v])=>b.left<u&&b.right>x&&b.top<v&&b.bottom>z)
 if(!boxes.length)return
 c.save()
 c.beginPath()
 for(const [x,z,u,v] of boxes)c.roundRect(x,z,u-x,v-z,58)
 c.clip();c.beginPath()
 for(const area of sites)if(area.kind===0&&near(b,area))footprint(c,area)
 c.clip('evenodd')
 c.fillStyle='#ff9400'
 c.fillRect(b.left,b.top,b.right-b.left,b.bottom-b.top)
 if(local){
  const near=featureSet(a,b,true,true)
  c.strokeStyle=c.fillStyle='#ff2000';c.lineJoin=c.lineCap='round'
  c.lineWidth=6.21
  for(const t of near.towers){
   if(t.base>5)continue
   c.beginPath();footprint(c,t)
   c.stroke();c.fill('evenodd')
  }
  for(const s of near.ways){
   if(s.flags&32||s.kind>=9)continue
   c.beginPath();poly(c,s.points,false)
   c.lineWidth=s.width+(s.kind<=5?4.79:1.268);c.stroke()
  }
  c.beginPath();c.arc(-3427,3246,27.62,0,Math.PI*2);c.fill()
  c.beginPath();c.moveTo(-3427,3246);c.lineTo(-3338,3352);c.lineWidth=38;c.stroke()
 }
 c.restore()
}
export function coverMap(c:Pen,a:Atlas,b:Bounds,local=true){
 c.save();const sx=transform(c,b)
 c.fillStyle='#000'
 c.fillRect(b.left,b.top,b.right-b.left,b.bottom-b.top)
 const nearby=local?featureSet(a,b,false,false):null
 const sites=nearby?nearby.areas:a.areas
 for(const group of [0,2,3,5,7,9,10,4,1,8]){
  if(group===2)greener(c,sites,a,b,local)
  c.fillStyle=cover[group]
  for(const area of sites)if(area.kind===group&&near(b,area)&&!boardwalkFootprint(area)){
   c.beginPath();footprint(c,area);c.fill('evenodd')
  }
 }
 if(local&&near(b,riady)){
  c.beginPath();poly(c,riady.points)
  for(const p of riady.holes)poly(c,p)
  c.fillStyle='#ff2000';c.fill('evenodd')
  c.save();c.translate(graduation.x,graduation.z);c.rotate(graduation.yaw)
  c.beginPath();c.roundRect(-6.862,-2.086,13.724,3.155,.918);c.fill();c.restore()
 }
 if(local&&b.left< -18763&&b.right> -18806&&b.top< -6271&&b.bottom> -6308){
  c.fillStyle='#ff2000'
  c.beginPath()
  c.roundRect(-18797,-6306,20,31,3.3);c.fill()
 }
 // Keep the lawn and underlying terrain masks clear of the waterfront steps.
 if(local&&b.left<300&&b.right>273&&b.top< -67&&b.bottom> -101){
  c.fillStyle='#000'
  c.beginPath();c.moveTo(279.44,-99.83);c.lineTo(295,-105.91)
  c.lineTo(302,-94);c.lineTo(297,-68);c.lineTo(285.37,-68);c.fill()
 }
 if(!local){
  c.lineJoin=c.lineCap='round'
  for(let id=5;id>=0;id--){
   c.lineWidth=Math.max(.56/sx,[13,10,8,7,6,4][id])
   c.strokeStyle='#ff00ff'
   let n=0
   c.beginPath()
   for(const s of a.streets){
    if(s.kind!==id||s.flags&32)continue
    poly(c,s.points,false)
    if(++n===450){c.stroke();c.beginPath();n=0}
   }
   c.stroke()
  }
 }
 if(local&&a.cuts.length){
  c.globalCompositeOperation='destination-out'
  c.lineJoin=c.lineCap='round'
  for(const {x,z,tx,tz,w} of a.cuts){
   if(Math.max(x,tx)<b.left-w||Math.min(x,tx)>b.right+w||Math.max(z,tz)<b.top-w||Math.min(z,tz)>b.bottom+w)continue
   c.lineWidth=w+.27
   c.beginPath();c.moveTo(x,z);c.lineTo(tx,tz);c.stroke()
  }
 }
 c.restore()
}
export function roadLabel(name:string){
 return name.replace('Expressway','Expy').replace(' Road',' Rd').replace(' Avenue',' Ave').replace(' Street',' St').replace(' Boulevard',' Blvd')
}
export function drawChart(c:Pen,a:Atlas,b:Bounds,options:{names?:boolean;grid?:boolean;elevation?:boolean;dev?:boolean}={}){
 c.save()
 const s=transform(c,b),w=c.canvas.width,h=c.canvas.height,detail=s>.28
 const local=s>.13?featureSet(a,b,true,detail):null
 const areas=local?local.areas:a.areas,ways=local?local.ways:a.streets
 c.lineJoin=c.lineCap='round'
 const h2=h/s,w2=w/s
 c.fillStyle=sea;c.fillRect(b.left,b.top,w2,h2)
 if(s<.25){
  for(const [k,v] of [[10,'#0b1e2c'],[5,'#0e2534'],[2,'#104052']] as const){
   c.strokeStyle=v;c.lineWidth=k/s;c.beginPath()
   for(const area of areas)if(!area.kind)footprint(c,area)
   c.stroke()
  }
 }
 for(const k of [0,2,3,5,7,9,10,4,1,6,8]){
  c.fillStyle=chartColors[k]||earth
  for(const area of areas)if(area.kind===k&&near(b,area)){
   if(s<.25&&(area.right-area.left)*s<1.1)continue
   c.beginPath();footprint(c,area);c.fill('evenodd')
   if(k<2){
    c.strokeStyle=k===0?'#257186':'#164457';c.lineWidth=.82/s;c.stroke()
   }
  }
 }
 if(local&&detail){
  if(b.left< -3180&&b.right> -3540&&b.top<3280&&b.bottom>2999){
   c.fillStyle=earth;c.beginPath();c.arc(mast.x,mast.z,mast.r,0,Math.PI*2);c.fill()
   c.fillRect(mast.x-8.3,mast.z+13.2,16.6,29.3)
   c.fillStyle='#387691';c.beginPath();c.arc(mast.x,mast.z,13.9,0,Math.PI*2);c.fill()
   c.fillStyle='#456776'
   for(const t of [...ridges,...wings]){
    c.beginPath();poly(c,t.plan);c.fill()
    c.strokeStyle='#5b968d';c.lineWidth=2.52;c.stroke()
   }
   c.lineWidth=4.7;c.strokeStyle='#59788a'
   c.beginPath();poly(c,promenadeLine,false);c.stroke()
   c.beginPath();c.moveTo(-3373,3140);c.lineTo(-3409,3145);c.lineTo(-3441,3158);c.lineTo(-3462,3169);c.stroke()
  }
  if(b.left<eastGate.x+15&&b.right>eastGate.x-158&&b.top<4455&&b.bottom>4061){
   c.fillStyle='#354d5f';c.fillRect(eastGate.x-7.9,4061,15.8,388)
   c.fillStyle='#d3be84';c.fillRect(eastGate.x-8.6,4061,.72,388);c.fillRect(eastGate.x+7.88,4061,.72,388)
   c.strokeStyle='#91a5ad';c.lineWidth=.7/s
   for(const row of containers){
    const {x,z}=berthPoint(row)
    c.fillStyle=row.levels>3?'#69849a':'#465f72'
    c.fillRect(x-row.w/2,z-row.d/2,row.w,row.d)
    c.strokeRect(x-row.w/2,z-row.d/2,row.w,row.d)
   }
  }
  for(const block of local.towers){
   if(block.id===165365230||shopLots.has(block.id))continue
   c.fillStyle=block.h>120?'#55748a':block.h>50?'#476579':block.h>25?'#3c5566':'#324958'
   c.beginPath();footprint(c,block);c.fill('evenodd')
   if(s>1){c.strokeStyle='#7990a2';c.lineWidth=.38/s;c.stroke()}
  }
 }
 const paths:Street[][]=Array.from({length:13},()=>[])
 for(const seg of ways){
  if(s<.03&&seg.kind>=3||s<.07&&seg.kind>=4||s<.132&&seg.kind===5||s<.3&&seg.kind>=6&&seg.kind<=8)continue
  if(!near(b,seg))continue
  paths[(seg.flags&32)?12:seg.kind].push(seg)
 }
 for(const k of [10,11,12,8,7,6,5,4,3,2,1,0,9]){
  const colors=['#edb667','#78a7ba','#658699','#546e7e','#445f6d','#3b525f','#537080','#536b76','#50705c','#4296a0','#688693','#485b62','#415465']
  const thin=[1.62,1.05,.85,.76,.63,.55,.65,.5,.5,.76,1.6,.8,.8][k]
  const nominal=[12,10,8,7,5,4,3.5,1.8,2,4,45,18,8][k]
  if(k===9||k===12)c.setLineDash(k===9?[3.1/s,2.6/s]:[6/s,4/s])
  for(const casing of k<=3&&s>.051&&k<4?[true,false]:[false]){
   c.strokeStyle=casing?deep:k===0&&s>.32?'#c19763':colors[k]
   c.beginPath();let n=0,prev=-1
   for(const street of paths[k]){
    const width=(casing?1.72/s:0)+Math.max(thin/s,(s>.22?Math.round(street.width):nominal)*.93)
    if(n>=300||prev!==width){
     if(n)c.stroke()
     c.beginPath();c.lineWidth=width;prev=width;n=0
    }
    poly(c,street.points,false);n++
   }
   if(n)c.stroke()
  }
  if(k===9||k===12)c.setLineDash([])
 }
 c.restore()
 if(options.grid){
  c.save()
  c.beginPath();const step=s>.4?50:s>.095?250:s>.04?1000:2000
  const n=step*s
  for(let x=(-b.left*s)%n;x<w;x+=n){c.moveTo(x,0);c.lineTo(x,h)}
  for(let y=(-b.top*s)%n;y<h;y+=n){c.moveTo(0,y);c.lineTo(w,y)}
  c.strokeStyle='rgba(187,224,247,.054)';c.lineWidth=1;c.stroke();c.restore()
 }
 if(options.names&&s>.08){
  const drawn=new Set<string>(),occupied:{x:number,y:number}[]=[]
  for(const k of [0,1,2,3,4,5,6,9]){
   for(const r of paths[k]){
    if(!r.name||drawn.has(r.name)||k>=4&&s<.31)continue
    const a=r.points,n=a.length-2,dx=a[n]-a[0],dz=a[n+1]-a[1],x=((a[0]+a[n])*.5-b.left)*s,y=((a[1]+a[n+1])*.5-b.top)*s
    if(x<46||x>w-46||y<12||y>h-12||Math.hypot(dx,dz)*s<65||occupied.some(o=>Math.abs(o.x-x)<114&&Math.abs(o.y-y)<47))continue
    occupied.push({x,y});drawn.add(r.name)
    c.save();c.translate(x,y);c.rotate(dx<0?Math.atan2(-dz,-dx):Math.atan2(dz,dx))
    c.font='600 11px Arial';c.textAlign='center'
    c.lineWidth=3.1;c.strokeStyle='rgba(4,16,29,.82)'
    c.fillStyle=k<2?'#e4e7db':'#b4c9d3'
    const title=roadLabel(r.name)
    c.strokeText(title,0,-3);c.fillText(title,0,-3);c.restore()
   }
  }
 }
 if(options.dev){
  c.save();c.lineWidth=.85;c.font='11px Arial'
  const step=s>3?10:s>1?25:s>.4?100:s>.1?250:1000
  for(let x=Math.floor(b.left/step)*step;x<b.right;x+=step){
   const px=(x-b.left)*s
   c.strokeStyle='rgba(240,220,100,.3)';c.beginPath();c.moveTo(px,0);c.lineTo(px,h);c.stroke()
   c.fillStyle='#e5e573';c.fillText(''+x,px+1,18);c.fillText(''+x,px+1,h-12)
  }
  for(let z=Math.floor(b.top/step)*step;z<b.bottom;z+=step){
   const py=(z-b.top)*s
   c.strokeStyle='rgba(240,220,100,.3)';c.beginPath();c.moveTo(0,py);c.lineTo(w,py);c.stroke()
   c.fillStyle='#fbebe4';c.fillText(''+z,6,py-1);c.fillText(''+z,w-50,py-1)
  }
  c.restore()
 }
}
export const districts:[number,number,string,string][]=[
 [-22750,2400,'大士港','TUAS'],[-16550,2400,'裕廊岛','JURONG ISLAND'],[-8728,-1974,'新加坡国立大学','NUS · KENT RIDGE'],
 [-7020,-7390,'武吉知马','BUKIT TIMAH'],[-18844,-6510,'南洋理工大学','NTU'],[-13340,-4830,'裕廊东','JURONG EAST'],
 [-9950,-12530,'武吉班让','BUKIT PANJANG'],[-7270,-16741,'兀兰','WOODLANDS'],[-2420,-14980,'义顺','YISHUN'],
 [6500,-11910,'榜鹅','PUNGGOL'],[14600,-8590,'樟宜','CHANGI'],[9100,-5940,'淡滨尼','TAMPINES'],
 [7670,-2690,'勿洛','BEDOK'],[11750,-12850,'乌敏岛','PULAU UBIN'],[21830,-12020,'德光岛','PULAU TEKONG'],
 [-2570,-3330,'乌节','ORCHARD'],[1340,1080,'滨海湾','MARINA BAY'],[-3347,4230,'圣淘沙','SENTOSA'],
 [1980,-6500,'实龙岗','SERANGOON'],[-12780,-11860,'蔡厝港','CHOA CHU KANG']
]
export function islandNames(c:Pen,b:Bounds,large=true,w=c.canvas.width,h=c.canvas.height){
 const sc=w/(b.right-b.left)
 const taken:{x:number,z:number}[]=[]
 c.save()
 c.textAlign='center'
 for(const [u,v,zh,en] of districts){
  const x=(u-b.left)*sc,z=(v-b.top)*sc+(zh==='圣淘沙'?38:zh==='滨海湾'?27:zh==='南洋理工大学'||zh==='樟宜'?-24:zh==='新加坡国立大学'?-16:0)
  if(x<41||z<31||x>w-40||z>h-29)continue
  if(taken.some(p=>Math.abs(p.x-x)<104&&Math.abs(p.z-z)<41))continue
  taken.push({x,z})
  const bright=zh==='滨海湾'||zh==='圣淘沙'
  c.fillStyle=bright?'#ffe3a7':'#d2e8e6'
  c.strokeStyle='#0b1923';c.lineWidth=3;c.lineJoin='round'
  c.font=(bright?'bold ':'600 ')+(large?'15':'13')+'px "Microsoft YaHei",sans-serif'
  c.strokeText(zh,x,z);c.fillText(zh,x,z)
  c.font='600 9px Arial'
  c.fillStyle=bright?'#ffd393':'#8fb7c4'
  c.strokeText(en,x,z+13);c.fillText(en,x,z+13)
 }
 c.restore()
}
export function sourceText(c:Pen){
 c.save()
 c.textAlign='right';c.font='12px Arial'
 c.fillStyle='#bad4dd'
 c.fillText('© OpenStreetMap contributors   ·   ODbL 1.0   ·   openstreetmap.org/copyright',c.canvas.width-18,c.canvas.height-14)
 c.restore()
}
