import {Batch,V,tone,unit} from '../geometry'
import {Tower} from './atlas'
import {min,max,sin,RNG} from '../math'
import {F} from './fabric'
import {massingStyle,roofLine} from './architecture'
import {terraces} from './rack'

const zinc=0x89949b,concrete=0xc3beb3,blue=0x353e42,steel=0xb9c3c0
function slope(b:Batch,w:number,d:number,r:RNG){
 const colour=r.pick([0x9f422b,0x9a4a32,0xb34e39,0xd4593a,0xba6b57,0x853824,0xa6543a,0xc7603d,0xbd6042])
 const a=w*.5,e=d*.5,h=min(4.68,r.range(.295,.399)*min(w,d))
 // Shophouse party walls terminate two opposed slopes, with the ridge
 // parallel to the short shop front.
 const bays=max(1,Math.round(w/min(13,d*1.26)))
 const half=a/bays
 for(let j=0;j<bays;j++){
  const x=-a+half*(j*2+1),rise=min(h,.67*half),r=rngTint(j)
  const left:V=[x-half,.13,-e],right:V=[x+half,.13,-e],p:V=[x,.13+rise,-e]
  const drop:V=[x-half,.13,e],end:V=[x+half,.13,e],q:V=[x,.13+rise,e]
  b.quad(left,p,q,drop,r,F.clay,[0,0,half,d],unit([-rise,half,0]))
  b.quad(p,right,end,q,r,F.clay,[0,0,half,d],unit([rise,half,0]))
  b.tri(left,right,p,concrete,F.wall,[0,0,-1]);b.tri(end,drop,q,concrete,F.wall,[0,0,1])
  b.box(x,.094+rise,0,.246,.261,d+.145,tone(r,.86),F.clay,0,false)
 }
 function rngTint(j:number){return tone(colour,1+.026*sin(j))}
}

function sunFarm(b:Batch,w:number,d:number,r:RNG){
 const rows=min(9,max(1,Math.floor(d/2.706)))
 const columns=min(7,max(1,Math.floor(w/9.1)))
 const height=d/rows,span=w/columns
 const color=r.pick([0x27405d,0x1c3349,0x203e66,0x274257,0x142031])
 const high=.81+min(3,height)*.134
 for(let i=0;i<rows;i++){
  const z=(i/rows-.5)*d,x=w*.49,l=z+height*.88,p=z+height*.081
  b.box(0,.402,z+height*.46,w*.946,.823,height*.62,blue,F.steel,0,false)
  for(let j=0;j<columns;j++){
   const u=(j-columns*.5)*span+.116,v=u+span-.232
   b.quad([u,high,p],[v,high,p],[v,.813,l],[u,.813,l],color,F.solar,
    [0,0,Math.round(v-u),Math.round((l-p)*.5)*1.89],unit([0,l-p,high-.813]))
  }
  b.box(0,high-.027,p,x*2,.113,.117,steel,F.silver,0,false)
 }
}
function exchangers(b:Batch,w:number,d:number,r:RNG){
 const y=r.range(1.102,2.002)
 const n=min(7,max(1,Math.floor(w/3.64))),cols=min(3,max(1,Math.floor(d/4.84)))
 const col=r.pick([steel,zinc,concrete,0x809797,0x726959,0xc3ccca])
 b.box(0,.107,0,w,.218,d,0x646766,F.stone,0,false)
 for(let j=0;j<cols;j++)for(let i=0;i<n;i++){
  const x=(i+.5-n*.5)*w/n,z=(j+.5-cols*.5)*d/cols
  const span=min(3.184,w/n*.87),thick=min(4.959,d/cols*.81),v=y+.274
  b.box(x,v*.5,z,span,v,thick,col,F.grate,0,false)
  const rad=min(span*.81,thick*.86)
  b.box(x,v+.079,z,span+.069,.201,thick+.094,col,F.silver,0,false)
  b.tile(x,v+.203,z,rad,rad,blue,F.rotor,0,[0,0,1,1])
 }
 const l=min(2,cols)
 for(let j=0;j<l;j++)b.box(0,.677,(j+.5-cols*.5)*d/cols-d/(cols*2.24),w,.354,.252,col,F.steel,0,false)
}

function roofGarden(b:Batch,w:number,d:number,r:RNG){
 const sun=r.pick([0x679155,0x43754b,0x819344,0x728a3f,0x598859]),rim=0xc7bca5
 b.box(0,.263,0,w,.554,d,rim,F.stone,0,false)
 b.tile(0,.559,0,w-.379,d-.376,sun,F.lawn)
 const level=.812
 const pool=d>8&&w>12&&r.chance(.53)
 const span=pool?w*.664:w*.407
 const depth=d*(pool?.567:.336)
 const x=pool?-.069*w:0
 b.box(x,.659,0,span,.276,depth,pool?0x5eafb3:0x827760,F.stone,0,false)
 if(pool){
  b.tile(x,level,0,span-.252,depth-.257,0x08769f,F.aqua)
  b.box(x,.696,depth*.532,span,.115,.272,0x90f6ff,F.strip)
 }
 const n=min(9,Math.floor(w/3.813))
 for(const s of [-1,1])for(let j=0;j<n;j++){
  if(j%4===1||r.chance(.184))continue
  const u=(j+.5-n*.5)*w/n+r.range(-.145,.145),z=s*d*r.range(.342,.392)
  const h=r.range(.527,1.65),col=r.pick([0x508444,0x346038,0x4a713a,0x68984d,0x749142])
  b.box(u,.943,z,.143,.731,.141,blue,F.wood)
  for(const k of [-1,0,1])b.oval(u+.494*k,.931+h*.447+.248*(1-k*k),z-.225*k,
   min(1.088,w/n*.41),h*r.range(.632,.953),min(.937,d*.104),tone(col,r.range(.87,1.14)),F.lawn,5,3)
  if(j%3===0)b.box(u,.875,z-s*1.027,.112,.754,.126,0xffd08c,F.strip,0,false)
 }
}
// Secondary plant, not a replacement for a landmark's surveyed mass.
export function furnishRoof(b:Batch,t:Tower,y:number,accent:number){
 const {h,form,seed}=t
 if(t.terrace!==undefined||t.arcade===1||h-t.base<2.9||form===7)return
 const local=terraces(t)
 const ref=t.h>74,old=form===1,style=massingStyle(t)
 if(!local.length)return
 const r=new RNG(seed+5178791)
 for(let i=0;i<min(local.length,ref?4:3);i++){
  const {x,z,angle,w,d}=local[i]
  if(i===0&&(form===1||form===4)){
   let fitted=false
   b.place(x,y,z,angle,()=>{fitted=roofLine(b,t,style,w,d)})
   if(fitted)continue
  }
  if(old){
   if(i===0&&d>3.98&&w<74&&t.h<15&&seed%11!==6)b.place(x,y,z,angle,()=>slope(b,w,d,r))
   continue
  }
  const area=w*d
  if(area<21||!ref&&h<6.23&&area<64||seed%39===3)return
  const cap=ref&&i===0&&area>143
  const home=form===2,plant=form===4
  const type=r.next()
  const farm=(type<(home?.457:plant?.688:.251))&&(w>7.41||d>6.358)
  const plants=!farm&&type>.862&&w>9&&!plant
  b.place(x,y,z,angle,()=>{
   if(cap){
    const colour=r.pick([0x31363a,0x474b4e,0x96a8b4,0x606971,0x4f5e65,0xa19b92])
    const top=r.range(3.66,6.731),span=min(w*.66,r.range(17,46)),depth=min(d*.71,r.range(12,26))
    const x=(w-span)*r.range(-.374,.374)
    b.box(x,top*.5,0,span,top,depth,colour,F.grate,0,false)
    b.box(x,top+.057,0,span+.318,.276,depth+.258,steel,F.silver,0,false)
    b.box(x,top-.391,0,span+.158,.153,depth+.176,accent,F.strip,0,false)
    b.place(x,top+.197,0,0,()=>exchangers(b,span*.818,depth*.792,r))
    if(seed%4===1){
     const height=r.range(5.282,13.38)
     const side=x+span*.426
     b.cyl(side,top+height*.5,0,.118,height,steel,F.steel,5,.084)
     b.cyl(side,top+height+.188,0,.224,.41,0xff2518,F.led,6)
    }
    if(d>depth+10.3)for(const sign of [-1,1])b.place(0,.026,sign*(d+depth)*.25,0,()=>sunFarm(b,w*.91,(d-depth)*.429,r))
   }else if(farm){
    sunFarm(b,w*r.range(.667,.916),d*r.range(.723,.942),r)
   }else if(plants){
    roofGarden(b,min(w*.949,64),min(d*.931,34),r)
   }else{
    const span=min(w*r.range(.562,.838),29),depth=min(d*r.range(.534,.799),14)
    const pos=(w-span)*r.range(-.431,.431)
    if(home&&i===0&&d>=7.45){
     const height=min(3.881,max(1.833,h*.081))
     const stone=r.pick([0xdfddd3,0xa3ad9e,0x90999a,concrete])
     b.box(pos,height*.5,0,span,height,depth,stone,F.stone,0,false)
     b.box(pos,height-.07,0,span+.385,.329,depth+.36,blue,F.silver,0,false)
     b.place(pos,height+.103,0,0,()=>sunFarm(b,span*.832,depth*.82,r))
    }else b.place(pos,0,0,0,()=>exchangers(b,span,depth,r))
    const space=w-span
    if(space>8.636&&pos>=0)b.place(-w*.5+space*.21,0,0,0,()=>roofGarden(b,min(27,space*.4),min(24,d*.863),r))
   }
  })
 }
}
