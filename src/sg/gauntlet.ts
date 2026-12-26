import * as T from 'three'
import {Batch,type V} from '../geometry'
import {sin,cos,lerp,TAU} from '../math'
import {K} from './lacquer'
import {curve,graphite,slate,skin,tube} from './kiteForm'
import {pistolBias,supportBias,supportPoint} from './gesture'

// A closed glove needs the last two knuckles of each finger. The shared
// steering and walking hand only articulates the metacarpals. These two
// fittings use the same wrist centres, with separate folds for each digit.
const black=0x121825,hide=0x232937,ridge=0x32394a,thread=0x606b76
const frame=new T.Vector3()
const mm=(x:number,y:number,z:number):V=>[x*.001,y*.001,z*.001]

function finger(b:Batch,p:V[],width:number,thumb=false){
 const rows=p.map(v=>mm(...v))
 const r=width*.001
 // Flexion creases and padded caps on the first and intermediate joints.
 tube(b,rows,r,hide,K.leather,4,10)
 for(let j=0;j<rows.length;j++){
  const q=rows[j],tip=j===rows.length-1
  b.oval(...q,r*1.017,r*(tip?.953:1.008),r*1.032,tip?graphite:hide,K.leather,10,6)
 }
 if(!thumb){
  const a=curve(rows,.316)
  b.oval(...a,r*1.09,r*1.004,r*1.084,ridge,K.carbon,10,6)
 }
}

export function gauntlet(right:boolean,grip:boolean,material:T.Material){
 const b=new Batch(),s=right?1:-1
 const support=grip&&!right
 const q=right?pistolBias:support?supportBias:left
 const centre=support?supportPoint:zero
 const wrist=frame.set(s*.026,.089,.005).applyQuaternion(q).add(centre)
 const x=wrist.x*1000*s,y=wrist.y*1000,z=wrist.z*1000
 const a=support?39:grip?32:22,lo=support?-14:grip?-6:0
 // Smooth sections from the wrist strap to the knuckles.
 const palm:V[]=[[x,y,z+11],[x,y,z],[x*.456+a*.544,y*.4+lo*.6,z-19],[a,lo,38],[a+1,lo,19],[a,lo,5],[a-1,lo,-8],[a,lo,-13]]
 const shape:V[]=[[26,25,0],[29,29,0],[28,34,0],[22,41,0],[19,43,0],[17,41,0],[12,29,0],[1,1,0]]
 const cross=(u:number,t:number,r=0):V=>{
  const p=curve(palm,t),h=curve(shape,t)
  return mm(s*(p[0]+cos(u)*(h[0]+r)),p[1]+sin(u)*(h[1]+r),p[2])
 }
 skin(b,26,23,(u,t)=>cross(u*TAU,t),hide,K.leather,right)
 // Heel of the hand, thumb pad and a knitted elastic insert.
 b.oval(s*(a-12)*.001,(lo+6)*.001,.043,.025,.029,.021,hide,K.leather,14,10)
 if(!grip)b.oval(s*.002,0,.012,.024,.037,.027,hide,K.leather,16,10)
 b.oval(...wrist.toArray(),.026,.028,.028,black,K.rubber,13,8)
 for(let i=0;i<3;i++)skin(b,22,3,(u,t)=>cross(u*TAU,.045+i*.033+t*.023,1.11),i===1?slate:black,K.rubber,right)
 const arch=(u:number,t:number,d=0)=>cross(lerp(-1.086,1.065,u),lerp(.326,.728,t),d+2.31+sin(t*Math.PI)*2.6)
 skin(b,16,9,(u,v)=>arch(u,v),black,K.leather,right)
 for(let i=0;i<4;i++){
  const k=i*.23+.052
  skin(b,6,7,(u,v)=>arch(k+u*.206,.12+v*.816,1.148+Math.pow(sin(u*Math.PI)*sin(v*Math.PI),.57)*3.6),i===1?ridge:slate,K.carbon,right)
  tube(b,[arch(k+.05,.461,4.72),arch(k+.151,.462,4.72)],.00085,i===1?thread:graphite,K.leather,3,5)
 }
 tube(b,Array.from({length:13},(_,j)=>arch(j/12,.031,1.08)),.00074,thread,K.leather,2,6)
 for(let j=0;j<4;j++){
  const h=(support?3:grip?13:27)-18.9*j
  const r=9.8-.61*Math.max(0,j-1)
  if(grip&&right&&!j){
   finger(b,[[31,12,14],[32,13,-8],[25,12,-38],[10,11,-48],[-6,12,-47]],9.1)
  }else if(support){
   const gap=j===0?8:0
   finger(b,[[-38,h,13],[-40,h,-9],[-32,h,-34-gap],[-14,h,-44-gap],[7,h,-43-gap],[24,h,-35-gap]],r)
  }else if(grip){
   const v=j*2.76
   finger(b,[[32,h,13],[33,h,-5],[26,h,-23+v],[6,h,-33+v],[-15,h,-30+v],[-28,h,-18+v]],r)
  }else{
   const t=Math.abs(j-1)*4
   finger(b,[[s*23,h,14],[s*23,h,-2],[s*15,h,-23+t],[s*-7,h,-28+t],[s*-20,h,-17+t],[s*-14,h,7]],r)
  }
 }
 if(support)finger(b,[[-38,11,56],[-47,19,34],[-48,19,11],[-47,19,-18],[-45,18,-41]],10.53,true)
 else if(grip)finger(b,[[16,14,62],[-8,19,48],[-26,18,30],[-28,16,7],[-27,13,-9]],11.45,true)
 else finger(b,[[s*6,16,54],[-s*16,26,29],[-s*31,26,2],[-s*33,9,-16],[-s*25,-6,-19]],11.93,true)
 // Bake the wrist-space transform into the mesh, keeping its joint and
 // shadow attached during actor swaps, held movement and vehicle entry.
 const geo=b.geometry(true)
 geo.translate(-centre.x,-centre.y,-centre.z)
 geo.applyQuaternion(q.clone().invert())
 geo.translate(-s*.026,-.089,-.005)
 return new T.Mesh(geo,material)
}
const left=new T.Quaternion().setFromEuler(new T.Euler(1.554,0,-.103,'YXZ'))
const zero=new T.Vector3()
