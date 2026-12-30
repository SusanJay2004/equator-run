import {Batch,add,sub,between,scale,tone,unit,cross,type V} from '../../src/geometry'
import {tree,palm,spray} from '../../src/sg/trees'
import {treeSeed,mainStem} from '../../src/sg/stems'
import {RNG,TAU,sin,cos,clamp} from '../../src/math'
import type {Detail} from './prop'
import {barkRings,epiphytes,bough} from './epiphytes'

const at=(p:V,a:number,r:number,h:number):V=>[p[0]+cos(a)*r,p[1]+h,p[2]+sin(a)*r]
const axis:V=[0,1,0]

// Secondary scaffold, small branches and the lighter current-season flush.
// The primary branches and stem always come from the street survey.
function flush(g:Batch,b:Batch,kind:number,r:RNG){
 const [,upper]=mainStem(kind,treeSeed(kind))
 const h=upper[1],wood=kind===0?0x635948:0x817461
 const spread=[5.64,4.84,3.22][kind]
 const count=kind===0?11:8
 for(let j=0;j<count;j++){
  const angle=(j+r.range(-.217,.217))*TAU/count
  const reach=spread*r.range(.54,1.06)
  const level=r.range(-.42,1.44)
  const node=at(h,angle,reach*.44,1.08+level*.46)
  const mid=at(h,angle+.27,reach*.648,1.415+level)
  const tip=at(h,angle,reach,2.66+level)
  const radius=r.range(.076,.141)
  bough(b,between(upper[0],h,r.range(.879,.998)),node,mid,tone(wood,.917),j+31,radius*1.29,1)
  b.tube(mid,tip,.073,tone(wood,1.11),16,6,.029,false)
  for(let l=0;l<7;l++){
   const turn=angle+(l%2===1?1:-1)*r.range(.671,1.673)
   const start=between(mid,tip,(l+.21)/7)
   const end=at(start,turn,r.range(.527,1.622),r.range(-.491,1.603))
   b.tube(start,end,.031,tone(wood,1.062),16,4,.012,false)
   const palette=kind===2?[0xfff6f0,0xffe3e8,0xfff7d2]:[0xcad9b1,0xc5cfa5,0xb3d3b4,0xe2e7bf]
   for(let k=0;k<3;k++){
    const dir=turn+k*2.3999
    const point=at(end,dir,r.range(.24,.79),r.range(-.27,.537))
    b.tube(between(start,end,k===1?.78:1),point,.013,wood,16,3,.004,true)
    const width=r.range(.677,1.559)
    const patch=kind===2&&r.chance(.79)?2:r.pick([0,1,6,7,8,9])
    spray(g,point,dir,width,r.range(.37,.94)*width,r.range(.24,.83),patch,r.pick(palette),r.chance(.5),true)
   }
  }
 }

}

// Individual folded leaflets and old leaf scars on the ringed trunk.
// The full rib angles are inherited from the next representation.
function pinnae(g:Batch,b:Batch){
 const r=treeSeed(3)
 const trunk=mainStem(3,r)
 const t=trunk.at(-1)![1]
 const variation=new RNG(931237)
 for(const [a,d,r0,r1] of trunk){
  for(let i=0;i<6;i++){
   const t=i/6,q=between(a,d,t),s=between(a,d,t+.023)
   const radius=(r0+(r1-r0)*t)
   b.tube(q,s,radius*1.073,0x655844,16,11,radius*1.039,false)
  }
 }
 for(let i=0;i<18;i++){
  const a=i*2.39996
  const u=clamp((i+.51)/18)
  const L=r.range(3.21,4.72)
  const root=add(t,[0,.382+.63*u,0])
  r.next(); r.next()
  const mid=(z:number)=>at(root,a,L*z*(1.03-u**3*.691),L*z*(.491+1.09*u-z*(1.03-u*.47)))
  const tint=variation.pick([0xa4be8d,0xcacf91,0xc7cf9f,0xa3c8ad])
  for(let j=0;j<26;j++){
   const k=(j+.33)/27,origin=mid(k)
   const direction=unit(sub(mid(k+.009),origin))
   for(const side of [-1,1]){
    const len=L*.237*(.341+.719*sin(k*3.13)**.68)*variation.range(.914,1.078)
    const tip=at(origin,a+side*(1.296-.566*k),len,-len*variation.range(.22,.71))
    const elbow=add(between(origin,tip,.46),[0,len*.156,0])
    const left=scale(direction,.043),right=scale(direction,-.043)
    const n=unit(add(axis,scale(unit(cross(direction,sub(tip,origin))),side*.247)))
    const colour=tone(tint,variation.range(.84,1.11))
    const p=add(elbow,left),q=add(elbow,right)
    // Sample a compact region inside a leaf photo, with an opaque tag
    // for the geometric leaflets so their silhouettes stay crisp.
    g.quad(add(origin,left),add(origin,right),q,p,colour,2,[0,0,1,.6],n)
    g.tri(p,q,tip,colour,2,n)
   }
  }
 }
}

// Give the dominant limb room on one side. Shrink the shaded scaffold
// consistently at every detail level. Positions along the main axis and
// the lower trunk stay fixed, as do the collision and clearance bounds.
function crownHabit(batch:ReturnType<Batch['pack']>,kind:number,form:number){
 if(kind===3)return batch
 const {coords:c,dirs}=batch,a=1.748*form+kind*.548
 const u=cos(a),v=sin(a)
 const flat=kind===0?[.092,.249,.174][form]:[.021,.102,.016][form]
 const narrow=kind===1?.212:kind===2?.132:.098
 const foot=kind===0?4.27:3.53
 for(let j=0;j<c.length;j+=5){
  const y=c[j+1],x=c[j],z=c[j+2],r=Math.hypot(x,z)
  if(r<.472||y<2.39)continue
  const k=clamp((r-.472)*.65)*clamp((y-2.39)*.493)
  const sun=clamp(.5+.49*(u*x+v*z)/r)
  const span=1-k*(narrow*(1.-sun)+.044*(.5+.5*cos(1.158*x+z*.616+a)))
  const rise=1.-k*(flat+.071*sun)
  c[j]=x*span;c[j+2]=z*span
  if(y<=foot)continue
  c[j+1]=foot+rise*(y-foot)
  const b=j/5*3,n=unit([dirs[b]/span,dirs[b+1]/rise,dirs[b+2]/span])
  for(let i=0;i<3;i++)dirs[b+i]=Math.round(n[i]*127)
 }
 return batch
}

export function sapling(kind:number,variant=0):Detail[]{
 if(!Number.isInteger(kind)||kind<0||kind>3)throw Error('Tree kind '+kind)
 if(!Number.isInteger(variant)||variant<0||variant>2||kind===3&&variant)throw Error('Tree variant '+variant)
 return [1,.346,.157,.058].map((screen,i)=>{
  const close=i===0,level=Math.max(0,i-1)
  const g=new Batch(),b=new Batch(),seed=treeSeed(kind)
  if(kind===3){
   palm(g,b,seed,level)
   if(close)pinnae(g,b)
  }else{
   const branch=variant?13069*kind+1063*variant+509:0
   tree(g,b,kind,seed,level,branch,i<2,i>=2?undefined:
    (b,a,side,tip,tint,j)=>bough(b,a,side,tip,tint,j+variant*11,.156+.043*cos(j*4.47+variant),close?2:0))
   if(i<2){
    barkRings(b,kind,variant,close)
    epiphytes(g,b,kind,variant,close)
   }
   if(close)flush(g,b,kind,new RNG(98101+kind*13241+branch))
  }
  return {screen,parts:[{name:'Bark',group:0,mesh:crownHabit(b.pack(),kind,variant)},{name:'Leaves',group:2,mesh:crownHabit(g.pack(),kind,variant)}]}
 })
}
