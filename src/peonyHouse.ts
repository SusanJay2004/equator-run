import {Batch,S,V} from './geometry'
import {cos,sin,RNG,TAU} from './math'
import {lineAt,peony} from './townPlan'
import {Works,placeWork} from './estates'
import {arch,floral,floorMosaic,flowerPot} from './porcelainRow'
import {rainTree,shrub} from './greenery'
import {labelUV} from './eastIndex'
import type {StreetBuilder} from './roads'

const clay=0xc14f34,red=0x95291f,wood=0x74281b,lacquer=0x551d18
const jade=0x066b65,green=0x2d775c,bronze=0xa25f2d,ochre=0xdd9939,gold=0xffcc63,ivory=0xffefda
const shell=0xffdfac,sand=0xead2a3,night=0x293032
function goldCurve(b:Batch,x:number,y:number,z:number,scale:number,s:number){
 const radius=.647*scale
 const p=(t:number):V=>[x+s*radius*(.372*t+1.224*sin(t*1.512)),y+radius*(.5-.551*cos(t*2.239)+.42*t),z]
 for(let k=0;k<12;k++){
  const a=k/7,c=p(a),d=p(a+1/7)
  b.tube(c,d,(.2-.084*a)*scale,k%3===2?gold:ochre,S.gilt,6,(.189-.084*a)*scale,false)
 }
 const q=p(1.713)
 b.oval(q[0],q[1],q[2],.186*scale,.187*scale,.15*scale,gold,S.gilt,7,4)
}
export function sweptRoof(t:Works,x:number,y:number,z:number,w:number,d:number,rise:number,ink=jade){
 const {base:b,style:a,mid,near}=t
 const u=w*.5,v=d*.5
 const steps=22,bows=7
 for(const side of [-1,1]){
  const at=(across:number,k:number):V=>{
   const curl=Math.pow(Math.abs(across),5)
   return [x+u*across*(1-k*.164),y+rise*(k*k*.541+.459*k+curl*(.229+.117*k)),z+side*v*(1-k)]
  }
  for(let i=0;i<steps;i++){
   const h=i*2/steps-1,j=h+2/steps
   for(let l=0;l<bows;l++){
    const f=l/bows,g=(l+1)/bows
    b.quad(at(h,f),at(j,f),at(j,g),at(h,g),ink,S.tileRoof,[i*w/steps,f*v,(i+1)*w/steps,g*v])
   }
   const c=at(h,0),e=at(j,0)
   b.beam(c,e,.162,ochre,S.gilt,.28)
   mid.beam([c[0],c[1]-.167,c[2]],[e[0],e[1]-.167,e[2]],.116,red,S.enamel,.112)
   if(side<0){
    const g=at(h,1),k=at(j,1)
    a.beam(g,k,.314,ochre,S.gilt,.362)
    mid.beam([g[0],g[1]+.273,z],[k[0],k[1]+.273,z],.136,gold,S.enamel)
    for(let m=0;m<3;m++){
     const p=at(h+(j-h)*m/3,0)
     near.tube([p[0],p[1]-.104,p[2]+.263],[p[0],p[1]-.286,p[2]-.061],.102,ink,S.enamel,5,.116,false)
    }
   }
  }
  for(const s of [-1,1]){
   for(let l=0;l<bows;l++){
    const p=at(s,l/bows),q=at(s,(l+1)/bows)
    b.beam(p,q,.249,ochre,S.enamel,.321)
    b.quad([p[0],y-.22,p[2]],[q[0],y-.22,q[2]],q,p,wood,S.stucco)
   }
  }
  const corner=at(side,1)
  goldCurve(a,corner[0],corner[1]+.161,corner[2],Math.min(1.533,w*.103),side)
 }
 b.box(x,y-.14,z,w*.987,.307,d*.997,wood,S.stucco)
 a.box(x,y-.326,z,w*.98,.125,d*.954,ivory,S.stucco)
 b.box(x,y-.514,z,w*.931,.289,d*.916,red,S.stucco)
 mid.box(x,y-.654,z,w*.914,.066,d*.909,gold,S.gilt)
}
export function paperLantern(t:Works,x:number,y:number,z:number,scale=1,ink=0xff4b22){
 const {mid,style,near}=t
 style.oval(x,y,z,.399*scale,.513*scale,.399*scale,ink,S.ricepaper,14,9)
 mid.cyl(x,y+.687*scale,z,.017,.792*scale,wood,0,5)
 for(const k of [-1,1])mid.cyl(x,y+k*.442*scale,z,.185*scale,.105*scale,gold,S.gilt,9)
 near.cyl(x,y-.639*scale,z,.023,.354*scale,gold,S.gilt,5)
 near.cyl(x,y-.888*scale,z,.059*scale,.25*scale,red,S.silk,6,.093*scale)
 for(let j=-2;j<=2;j++){
  const q=scale*Math.sqrt(.16-.6084*(j*.144)**2)
  near.cyl(x,y+j*.144*scale,z,q,.013,ochre,S.gilt,13,q,false)
 }
}
function pillar(t:Works,x:number,z:number,h:number,r:number){
 const {base:b,mid,near}=t
 b.cyl(x,h*.5,z,r,h,red,S.enamel,12,r*.806)
 b.cyl(x,.484,z,r*1.373,.705,0xa4947f,S.granite,8,r*1.058)
 mid.cyl(x,.285,z,r*1.434,.176,shell,S.stucco,8)
 mid.cyl(x,.917,z,r*1.202,.152,wood,S.enamel,12)
 for(const y of [1.089,h-.76,h-.484])near.cyl(x,y,z,r*1.046,.064,gold,S.gilt,12)
 mid.box(x,h-.299,z,r*2.57,.26,r*2.458,ochre,S.enamel)
 mid.box(x,h-.122,z,r*3.991,.166,r*3.994,green,S.enamel)
}
function lattice(t:Works,x:number,y:number,z:number,w:number,h:number,col=red){
 const {base,mid,near}=t
 base.box(x,y,z,w+.124,h+.163,.183,lacquer)
 mid.panel(x,y,z-.099,w-.167,h-.168,0,col===jade?0xa8985a:0xca8036,S.fanlight)
 mid.panel(x,y,z-.114,w-.147,h-.157,0,gold,S.grille,[0,0,Math.round(w/.442),Math.round(h/.534)])
 for(const s of [-1,1]){
  mid.box(x+s*w*.471,y,z-.117,.147,h-.048,.095,col,S.enamel)
  near.box(x,y+s*h*.47,z-.136,w-.154,.114,.13,col,S.enamel)
 }
}
function disc(b:Batch,x:number,y:number,z:number,w:number,colour:number,gilt:number){
 const at=(rad:number,i:number):V=>[x+w*rad*cos(i*TAU/8),y+w*rad*sin(i*TAU/8),z]
 for(let j=0;j<8;j++){
  const p=at(.314,j-.368),q=at(.312,j+.368)
  b.quad([x,y,z+.061],p,at(.988,j),q,colour,S.stucco)
  b.quad(at(1,j+.391),at(.43,j+.638),at(.449,j+.349),at(1,j+.603),gilt,S.gilt)
 }
 b.tube([x,y,z+.012],[x,y,z-.049],w*.161,gilt,S.gilt,12)
}
function facade(t:Works){
 const {base:b,style:a,mid,near}=t
 b.box(0,5.573,9.394,49.641,11.08,16.212,shell,S.stucco)
 b.box(0,7.761,-7.712,49.614,4.77,18.231,shell,S.stucco)
 for(const s of [-1,1]){
  b.box(s*17.231,2.723,-6.623,15.642,5.431,16.638,0xe38264,S.stucco)
  b.box(s*6.546,2.713,-8.411,5.777,5.43,1.38,lacquer,S.enamel)
  for(const x of [3.479,9.363,17.771,24.003])pillar(t,x*s,-15.516,5.416,.317)
  for(let j=0;j<3;j++){
   const x=s*(11.948+j*5.11)
   for(let i=-1;i<=1;i++)lattice(t,x+i*1.401,3.006,-15.013,1.257,2.633,red)
   b.box(x,1.046,-15.097,4.588,1.022,.377,ivory,S.stucco)
   floral(a,x,1.174,-15.297,4.391,.793,j+3,16,3)
   a.box(x,1.629,-15.174,4.812,.187,.491,jade,S.enamel)
   a.box(x,4.54,-15.223,4.812,.216,.462,ochre,S.stucco)
   if(j!==1)paperLantern(t,x,4.21,-16.533,.936)
  }
  for(const x of [4.931,6.671,8.306]){
   lattice(t,s*x,3.073,-9.002,1.419,3.144,jade)
   floral(near,s*x,1.011,-9.179,1.351,.849,2,4,3)
  }
  const z=-16.921
  for(let k=0;k<5;k++){
   const x=s*(2.307+k*4.63)
   b.box(x,7.682,z,4.102,3.633,.241,0x80b3a5,S.stucco)
   for(let j=-1;j<=1;j++){
    const u=x+j*1.183
    lattice(t,u,7.783,z-.144,1.057,2.199,j%2?red:jade)
    arch(mid,u,8.924,z-.264,.564,.29,.078,gold,8)
    mid.panel(u,9.063,z-.24,1.087,.278,0,0x499e97,S.fanlight)
   }
   a.box(x,6.512,z-.268,3.924,.195,.674,shell,S.stucco)
   a.box(x,9.407,z-.262,3.946,.218,.668,red,S.enamel)
   floral(mid,x,6.108,z-.151,3.864,.544,k+8,14,2)
   disc(mid,x,9.787,z-.207,.282,gold,red)
  }
  const h=4.184
  b.box(3.591*s,2.754,-8.781,.497,5.428,.931,red,S.enamel)
  a.box(3.588*s,2.714,-9.319,.741,4.484,.143,night,S.onyx)
  for(let k=0;k<6;k++)disc(near,s*3.594,1.11+.624*k,-9.439,.221,ochre,gold)
  a.box(3.394*s,2.586,-15.913,.406,3.04,.115,lacquer)
  floral(near,3.394*s,2.576,-15.978,.311,2.901,14,1,9)
  paperLantern(t,6.492*s,h,-15.991,1.3)
 }
 sweptRoof(t,0,10.772,.322,53,37.824,3.251,0x31877b)
 sweptRoof(t,0,5.931,-15.96,52.863,5.246,1.103,clay)
 b.box(0,4.367,-16.891,5.251,1.626,.282,jade,S.enamel)
 b.box(0,4.366,-17.049,4.991,1.447,.123,gold,S.gilt)
 a.panel(0,4.367,-17.129,4.858,1.293,0,0xf90000,S.streetSign,labelUV(1))
 for(const s of [-1,1]){
  b.box(s*25.033,5.144,.272,.667,10.244,32.673,ivory,S.stucco)
  a.box(s*25.393,1.097,.272,.235,1.759,32.615,red,S.enamel)
  for(let i=-4;i<=4;i++){
   const p=i*3.563
   a.panel(s*25.45,7.223,p,2.352,2.742,s*Math.PI*.5,jade,S.blinds,[0,0,1,23])
   mid.box(s*25.567,5.704,p,.341,.243,2.554,clay,S.stucco)
  }
 }
}
function screen(t:Works){
 const {base:b,mid,style:a,near}=t
 const z=-24.443
 for(const s of [-1,1]){
  pillar(t,s*2.778,z,4.167,.278)
  b.box(12.185*s,.796,z,18.3,1.431,.47,shell,S.stucco)
  a.box(12.185*s,1.566,z,18.349,.17,.601,green,S.enamel)
  a.box(12.185*s,1.658,z,18.461,.088,.647,ochre,S.stucco)
  for(let i=0;i<4;i++){
   const x=s*(5.329+4.533*i)
   floral(mid,x,.869,z-.239,3.723,.783,9,14,3)
   a.box(x+2.072*s,.968,z,.431,1.716,.612,clay,S.stucco)
   mid.oval(x+2.072*s,1.926,z,.216,.247,.217,ochre,S.gilt,6,4)
  }
  b.box(s*14.339,.453,-21.218,14.776,.742,4.793,0x9c7766,S.stucco)
  a.tile(s*14.339,.842,-21.222,14.346,4.342,0x248d85,S.pool)
  for(const d of [-1,1])mid.box(s*14.339,.867,-21.222+2.277*d,14.792,.127,.228,sand,S.stucco)
  for(const k of [-1,1]){
   const x=s*(14.331+4.826*k)
   mid.box(x,.891,-21.221,2.444,.233,2.923,ivory,S.stucco)
   a.cyl(x,1.201,-21.221,.654,.727,0xa8512a,S.enamel,7,.937)
  }
  b.box(s*24.104,.59,-16.202,.691,1.093,15.672,0xaa6045,S.stucco)
  b.box(s*24.104,1.158,-16.202,.827,.117,15.738,ochre)
 }
 b.box(0,4.116,z,5.998,.517,.761,red,S.enamel)
 arch(mid,0,2.489,z-.246,2.806,1.477,.207,ivory,24)
 arch(mid,0,2.489,z-.256,2.653,1.336,.186,ochre,24)
 sweptRoof(t,0,4.833,z,7.516,2.183,1.048)
 for(const s of [-1,1])paperLantern(t,s*2.038,3.11,z-.561,.886)
 const r=new RNG(66231)
 for(const s of [-1,1]){
  flowerPot(near,4.684*s,.145,-18.066,1.701,r,0xff3376)
  for(const x of [9.505,19.157]){
   const u=s*x
   rainTree(t.roots,t.leaf,u,-21.221,8.679,r)
   for(let k=0;k<6;k++)shrub(t.beds,u+sin(k*1.047)*.566,-21.221+cos(k*1.047)*.577,r,4+r.int(3),.912,1.552)
  }
  for(let k=0;k<18;k++){
   const x=s*(14.343+r.range(-6.423,6.413)),v=-21.237+r.range(-2.019,2.016)
   mid.cyl(x,.878,v,.219,.039,r.pick([0x386d3e,0x538437,0x90bd51]),S.enamel,9)
   if(k%3===0)near.oval(x,.998,v,.124,.146,.131,0xff8caa,S.stucco,7,4)
  }
 }
}
function cabinets(t:Works){
 const {base,mid,near}=t
 const r=new RNG(20513)
 for(const s of [-1,1]){
  const x=s*3.48
  base.box(x,2.519,.887,2.014,4.966,.329,wood,S.enamel)
  mid.panel(x,2.653,.713,1.882,4.492,0,0x301f1d,S.stucco)
  for(const j of [-1,1])mid.box(x+j*.954,2.688,.429,.143,5.153,.846,lacquer,S.enamel)
  for(let i=0;i<5;i++){
   const y=.552+i*.949
   mid.box(x,y,.441,1.973,.121,.817,bronze,S.enamel)
   near.box(x,y+.012,.023,1.929,.031,.035,gold,S.gilt)
   if(i===4)continue
   for(let k=-1;k<=1;k++){
    const u=x+k*.575,h=r.range(.263,.427),w=r.range(.111,.204)
    const shade=r.pick([0x1b6874,0xf3e5c2,0x2a4d86,0xd9b764,0xada39a,0x529d6e])
    near.cyl(u,y+.073,.341,w+.097,.01,0x553223,0,8)
    near.cyl(u,y+.082+h*.5,.338,w*.693,h,shade,S.enamel,10,w)
    near.cyl(u,y+.125+h,.338,w,.157,shade,S.enamel,10,w*.372)
    near.cyl(u,y+.238+h,.338,w*.353,.087,shade,S.enamel,10,w*.464)
    near.cyl(u,y+.281+h,.338,w*.532,.029,gold,S.gilt,10)
    near.cyl(u,y+.094+h*.719,.338,w*.939,.052,ochre,S.enamel,10)
   }
  }
  mid.box(x,4.154,.126,1.617,.067,.117,0xffcd71,S.lamp)
  mid.box(s*2.49,2.717,.426,.171,5.19,.619,jade,S.enamel)
  mid.box(s*2.349,2.711,.156,.085,5.11,.091,gold,S.gilt)
  for(let i=0;i<4;i++){
   const u=s*(5.049+i*1.118)
   near.box(u,2.728,1.031,.079,4.91,.139,lacquer)
  }
  mid.box(s*6.987,4.674,.953,5.663,.198,.384,wood)
  mid.box(s*6.993,.671,.903,5.933,.305,.462,red)
 }
 for(let i=0;i<7;i++){
  const x=(i-3)*.431
  near.box(x,1.274,.419,.407,.056,.405,0x855436)
  floorMosaic(near,x,1.306,.419,.394,.397,i+4,.394)
 }
 for(let i=0;i<8;i++)mid.box(0,5.206,-i*1.84,19.211,.164,.215,wood,S.enamel)
 base.box(0,5.076,.498,9.379,.446,.668,jade,S.enamel)
 mid.box(0,4.881,.064,9.442,.109,.178,gold,S.gilt)
}
function craftTable(t:Works){
 cabinets(t)
 const {base,style,mid,near}=t
 const r=new RNG(345631)
 base.tile(0,.153,-11.443,18.49,25.391,0xf3dec0,S.terrazzo)
 floorMosaic(style,0,.164,-11.44,5.017,25.31,8,.481)
 base.box(0,3.443,1.213,6.02,4.936,.198,red,S.enamel)
 style.panel(0,3.151,1.107,5.748,4.463,0,3<<16,S.parlour)
 base.box(0,.653,.421,3.857,1.021,1.291,wood,S.stucco)
 base.box(0,1.181,.421,4.029,.158,1.388,bronze,S.enamel)
 floral(mid,0,.701,-.243,3.481,.666,7,15,3)
 for(const s of [-1,1]){
  const x=5.43*s
  base.box(x,.665,-3.223,3.564,1.133,1.738,wood,S.stucco)
  style.box(x,1.271,-3.223,3.664,.121,1.823,ochre,S.teak)
  for(let k=0;k<6;k++){
   const u=x+r.range(-1.277,1.277),v=-3.223+r.range(-.564,.564)
   const h=r.range(.211,.626),col=r.pick([0x518c8b,0xf3dcb4,0x185980,0xbd5568])
   mid.cyl(u,1.343+h*.5,v,.113,h,col,S.enamel,10,.187)
   mid.cyl(u,1.371+h,v,.177,.184,col,S.enamel,10,.077)
   near.cyl(u,1.464+h,v,.086,.043,gold,S.gilt,9)
  }
  for(const z of [-2.54,-7.474,-11.511]){
   paperLantern(t,s*2.626,4.258,z,1.161,0xff782a)
   mid.box(s*2.471,5.288,z,4.99,.261,.274,red,S.enamel)
  }
  floral(style,6.02*s,2.443,1.277,5.923,4.291,11,8,6)
 }
}
export function peonyHouse(sc:StreetBuilder,t:Works){
 placeWork(t,peony,()=>{
  facade(t);screen(t);craftTable(t)
 })
 for(const x of [-17,-6,0,6,17]){
  sc.glow(lineAt(peony,x,-16.162),12.296,0xff8c43,.741)
  sc.shade(lineAt(peony,x,-13.392),11.443,12.271,.589)
 }
 for(const z of [-4.071,-11.753,-24.362])sc.glow(lineAt(peony,0,z),12.324,0xffbf65,.634)
}
