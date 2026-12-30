import {add,sub,scale,cross,unit,tone,between,type V,Batch} from '../../src/geometry'
import {treeSeed,mainStem} from '../../src/sg/stems'
import {RNG,TAU,sin,cos} from '../../src/math'

const outward=(a:number):V=>[cos(a),0,sin(a)]
const up:V=[0,1,0]
const raised=(p:V,x:number,y:number,z:number):V=>[p[0]+x,p[1]+y,p[2]+z]

// Keep all three pivot centres on the surveyed collider. UVs follow a
// full circumference instead of repeating the same photograph per face.
export function barkRings(b:Batch,kind:number,variation:number,high:boolean){
 const [[bottom,base,r0,r1],[,fork,r2,r3]]=mainStem(kind,treeSeed(kind))
 const levels=high?[0,.109,.147,.194,.234,.288,.36,.473,.617,.792,.905,1,1.133,1.386,1.65,1.786,1.907,2]:[0,.155,.203,.321,.551,1,1.613,2]
 const n=high?44:21,seed=variation*2.311+kind*3.132
 // A continuous buttressed foot. Deep ridges flare into the soil at
 // uneven angles and taper back into the load-bearing stem above it.
 const r=new RNG(1207+461*kind+183*variation)
 const roots=Array.from({length:kind===0?5+variation:4+variation},(_,i)=>({
  phase:i*2.39996+r.range(-.29,.298)+seed,
  drift:r.range(-.72,.62),thick:r.range(.126,.238),
  power:(kind===0?.478:.308)*r.range(.746,1.037),span:r.range(.48,.859)
 }))
 const ring=(u:number,t:number)=>{
  const a=-u*TAU
  const p=t<1?between(bottom,base,t):between(base,fork,t-1)
  const radius=t<1?r0+(r1-r0)*t:r2+(r3-r2)*(t-1)
  let flare=0
  if(t>0&&t<1){
   for(const root of roots){
    const bend=a-root.phase-root.drift*t+.043*sin(seed+t*9.13)
    const lobe=Math.exp((cos(bend)-1)/(root.thick**2))
    const rise=Math.max(0,1-(t-.144)/root.span)
    flare=Math.max(flare,lobe*root.power*rise*rise)
   }
   flare*=Math.min(1,t/.11)
  }
  const ridge=.0087*sin(5*a+t*1.169+seed)+.005*cos(9*a-t*2.718)+.003*sin(13*a+t*5.+seed)
  return add(p,scale(outward(a),radius+flare+ridge))
 }
 const point=(u:number,t:number)=>{
  const across=sub(ring(u+.004,t),ring(u-.004,t))
  const rise=sub(ring(u,t+.007),ring(u,t-.007))
  return {p:ring(u,t),n:unit(cross(across,rise))}
 }
 const rows=levels.map(t=>Array.from({length:n+1},(_,i)=>point(i/n,t)))
 const bark=kind===0?0x6b6052:kind===1?0x77705c:0x807968
 for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
  const a=rows[j-1][i],d=rows[j][i],c=rows[j][i+1],e=rows[j-1][i+1]
  b.quad(a.p,e.p,c.p,d.p,tone(bark,.911+.07*variation),234,[i/n,a.p[1]*.79,(i+1)/n,c.p[1]*.79],[a.n,e.n,c.n,d.n])
 }
}

function nest(g:Batch,root:V,heading:number,size:number,r:RNG,close:boolean){
 // Strap-like fronds grow in a rosette. Each side has a folded normal
 // and ripples independently of the rising midrib.
 const num=close?17:9,steps=close?8:4
 for(let i=0;i<num;i++){
  const a=heading+i*2.39996+r.range(-.144,.144)
  const dir=outward(a),left=outward(a-TAU*.25)
  const age=(i+.176)/num
  const w=r.range(.038,.092)*size,h=r.range(.603,1.012)*size
  const length=h*(.201+.93*age)
  const light=r.pick([0x60852b,0x6f9f35,0x527b34,0x9bab36,0x325f24,0x3d7834,0x427a21])
  const curl=r.range(-.293,.261)
  const blade=(t:number,s:number)=>{
   const band=.006+w*(.647+.353*sin(t*TAU*.63))*Math.min(1,(1-t)*4.18+.006)
   const edge=s*band*(1.+.132*sin(t*18.+i))
   const turn=length*(t*t*.71+t*.29)
   const y=h*(1.67*t-(.826+.944*age)*t*t)+Math.abs(edge)*(.288+.149*cos(27.*t+s+i))
   return raised(root,dir[0]*turn+left[0]*(edge+curl*turn*t),y,dir[2]*turn+left[2]*(edge+curl*turn*t))
  }
  for(let j=0;j<steps;j++){
   const a=j/steps,b=(j+1)/steps
   const leftP=blade(a,-1),right=blade(a,1),u=blade(b,-1),v=blade(b,1)
   const tint=tone(light,.57+.53*b)
   if(close){
    const q=blade(a,0),h=blade(b,0)
    g.quad(leftP,q,h,u,tint,3,[0,a,.5,b])
    g.quad(q,right,v,h,tone(tint,.934),3,[.5,a,1,b])
   }else g.quad(leftP,right,v,u,tint,3,[0,a,1,b])
  }
 }
}
function orchid(g:Batch,b:Batch,start:V,heading:number,r:RNG){
 const dir=outward(heading),lateral=outward(heading+1.571)
 let p=start
 for(let j=0;j<8;j++){
  const q=add(add(p,scale(dir,.051)),scale(up,.083-j*.017))
  b.tube(p,q,.0048,0x738b33,16,4,.004,false)
  p=q
  if(j<=1)continue
  const n=unit(add(add(dir,scale(lateral,j%2?-.803:.774)),scale(up,r.range(.266,.76))))
  const x=unit(cross(n,up)),y=unit(cross(x,n))
  const hub=add(p,scale(n,.028))
  for(let k=0;k<5;k++){
   const a=k*TAU/5+.25
   const axis=add(scale(y,cos(a)),scale(x,sin(a)))
   const side=add(scale(x,cos(a)),scale(y,-sin(a)))
   const tip=add(add(hub,scale(axis,r.range(.034,.056))),scale(n,.018))
   const mid=between(hub,tip,.608)
   const d=scale(side,.0173)
   g.quad(hub,sub(mid,d),tip,add(mid,d),k===2?0xffdc7a:0xfff6f1,4,undefined,n)
  }
 }
}

export function epiphytes(g:Batch,b:Batch,kind:number,variant:number,high:boolean){
 const r=new RNG(50441+17*kind+variant*293)
 const [, [from,to,a,z]]=mainStem(kind,treeSeed(kind))
 const count=kind===0?3:1
 for(let i=0;i<count;i++){
  const angle=variant*.889+kind*2.316+i*2.119+.618
  const t=i===0?.516:i===1?.857:.972
  const root=add(between(from,to,t),scale(outward(angle),a+(z-a)*t-.018))
  const size=(.469+kind*.041+variant*.067)*(i===1?1.34:1.04)
  mantle(b,root,angle,high,77*kind+variant*7+i)
  nest(g,root,angle,size,r,high)
  if(kind===0&&(i===0||variant===2&&i===2)||kind===1&&variant!==1){
   trailingFern(g,b,root,angle,78*kind+17*variant+i,high,kind===0?1.061:.792)
  }
  if(kind===0&&i===0&&high){
   orchid(g,b,root,angle+.208,r);orchid(g,b,root,angle-.487,r)
  }
 }
}

// Non-uniform sweeps follow the same forks as the mid-distance rig.
// Move the transverse axis along the curve to avoid corkscrewing normals
// at a near-vertical tangent.
export function bough(b:Batch,a:V,side:V,tip:V,tint:number,id:number,width=.184,detail=2){
 const count=detail===2?14:detail===1?7:4,n=detail===2?12:detail===1?8:6
 const base=add(a,scale(up,-Math.abs(sin(id*7.212))*.369))
 const dir=unit(sub(tip,base)),across=unit(cross(dir,up))
 const seed=id*1.761+side[0]*.731+side[2]*.39
 const p=(t:number)=>{
  const q=between(base,tip,t)
  // Quadratic displacement in the plane of the fork plus a short,
  // irregular sideways sweep. The endpoints stay on the old joints.
  const offset=scale(sub(side,between(base,tip,.5)),4*t*(1-t))
  const arch=.183*sin(6.282*t+seed)*sin(3.142*t)
  const lift=.157*cos(9.425*t+.51*seed)*sin(3.142*t)
  return add(add(add(q,offset),scale(across,arch)),scale(up,lift))
 }
 let left=across,prev:{pos:V,n:V}[]=[],last=base,v=0
 const phase=.3*sin(seed)
 for(let j=0;j<=count;j++){
  const t=j/count,centre=p(t)
  const forward=unit(sub(p(t+.002),p(t-.002)))
  const right=unit(cross(forward,left))
  left=unit(cross(right,forward))
  const along=Math.hypot(...sub(centre,last))
  const next=v+along*.568
  const thick=width*(1.03-.783*t+.137*Math.exp(-t*19)+.063*sin(seed+18*t))
  const cuts:{pos:V,n:V}[]=[]
  for(let i=0;i<=n;i++){
   const angle=TAU*i/n
   const radial=add(scale(left,cos(angle)),scale(right,sin(angle)))
   const bulge=1+.099*sin(3*angle+t*3.38+seed)+.038*sin(6*angle+8*t)
   const normal=unit(add(radial,scale(forward,.038)))
   cuts.push({pos:add(centre,scale(radial,thick*bulge)),n:normal})
  }
  if(j>0)for(let i=0;i<n;i++){
   const a=prev[i],c=prev[i+1],d=cuts[i+1],q=cuts[i]
   b.quad(a.pos,c.pos,d.pos,q.pos,tone(tint,.879+.18*t),236,[phase+i/n,v,phase+(i+1)/n,next],[a.n,c.n,d.n,q.n])
  }
  prev=cuts;last=centre;v=next
 }
}

function mantle(b:Batch,root:V,angle:number,high:boolean,seed:number){
 const r=new RNG(402352+seed*947)
 const d=outward(angle),side=outward(angle+TAU*.25)
 const addLocal=(x:number,y:number,z:number)=>add(add(add(root,scale(d,x)),scale(up,y)),scale(side,z))
 // A ragged mantle of rhizomes and old frond bases. Thin aerial roots
 // follow the curve of the bark and taper away below it.
 for(let i=0;i<(high?27:12);i++){
  const u=i*2.39996
  const h=r.range(.076,.293)
  const v=r.range(.046,.129)
  const x0=cos(u)*r.range(.014,.074),z0=sin(u)*v*.68
  const start=addLocal(.014+x0,.029,z0)
  const mid=addLocal(v*.644+cos(u)*.041,-h*.33,sin(u)*v)
  const end=addLocal(.004-.041*Math.abs(sin(u)),-h,sin(u)*.089)
  const cut=r.range(.009,.033)
  const hue=r.pick([0x73654a,0x564837,0x6b7043,0x434820,0x644f34,0x5e6532])
  b.tube(start,mid,cut,hue,235,high?5:4,cut*.736,false)
  b.tube(mid,end,cut*.736,tone(hue,.887),235,4,.0023,false)
  if(high&&i%3===0){
   const q=addLocal(.011,-h-.107,sin(u)*.078)
   b.tube(mid,q,.0038,0xb19873,235,4,.0013,false)
  }
 }
}

// A trailing fern at a damp fork. The narrow pinnae share the midrib
// tangent. Alternate sizes, age and droop keep both edges irregular.
export function trailingFern(g:Batch,b:Batch,root:V,angle:number,key:number,high:boolean,size:number){
 const r=new RNG(14263+key*3341)
 const count=high?9:5
 for(let i=0;i<count;i++){
  const a=angle+r.range(-1.086,1.086),d=outward(a),side=outward(a+TAU*.25)
  const x0=r.range(-.084,.124),sag=r.range(.68,1.457)*size
  const bow=r.range(.233,.527)*size
  const bend=r.range(-.33,.48)*size,wave=r.range(.067,.149)
  const point=(v:number)=>{
   const y=v*((.216+.19*size)-sag*v)-.135*v
   const turn=bow*(v*1.864-v*v)
   const drift=x0+v*bend+.187*v*wave*sin(v*11.+key)
   return add(add(add(root,scale(d,turn)),scale(side,drift)),scale(up,y))
  }
  const shade=r.pick([0x527d33,0x688b3d,0x335731,0x658245,0x4e7633,0x80a44c,0x917e39])
  if(high)for(let j=0;j<4;j++)b.tube(point(j/4),point((j+1)/4),.0064-j*.0011,0x56642a,235,3,.0054-j*.0011,false)
  const links=high?13:7
  for(let j=0;j<links;j++)for(const s of [-1,1]){
   const v=(j+1.03+.167*s)/(links+1.7)
   const q=point(v),next=point(v+.039)
   const w=(.182+.811*Math.sin(Math.PI*Math.pow(v,.764)))*size*r.range(.096,.153)
   const dir=unit(sub(next,q))
   const offset=add(scale(side,s*w),add(scale(dir,.58*w),scale(d,.028*sin(v*7.+a))))
   const tip=add(q,add(offset,scale(up,-.313*w)))
   const mid=add(between(q,tip,.554),scale(d,.021*size))
   const rim=scale(dir,high?.0172:.034)
   const normal=unit(add(d,scale(up,.244+.29*sin(18*v))))
   g.quad(q,sub(mid,rim),tip,add(mid,rim),tone(shade,.62+.44*v),3,[0,0,1,1],normal)
  }
 }
}
