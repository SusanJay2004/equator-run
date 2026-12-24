import {Batch,S,V,add,between,sub,unpack} from './geometry'
import {abs,clamp,cos,lerp,max,min,sin,smooth,TAU} from './math'
import {auto} from './autoglass'
import {alloy,black,body,coal,grid,ice,line3,panel,red,ribbon,sample,shale,sides,smoke,Spec,warm} from './steel'
import {portrait} from './portrait'
import {collection} from './wardrobe'

export function glazing(b:Batch,g:Batch,m:Spec){
 const {gt,sport,tall,mid,suv,hatch,classic,taxi,van}=m
 const {roof,crown,front,postA,postC,rear,waist}=m
 const point=(f:number,u:number):V=>[crown*f,roof-.064*f*f+.027*sin(Math.PI*u),lerp(postA,postC,u)+(.087-.161*u)*f*f]
 const frame=(f:number,z:number):V=>[f*waist,m.skin(f*waist,z)+.018,z]
 const screen=(which:number,u:number,f:number):V=>{
  const z=which===0?front:rear
  const a=frame(f,z+(which?-.105:.103)*f*f)
  const q=between(a,point(f,which),u)
  return add(q,[0,.012*sin(u*Math.PI),.028*(which?1:-1)*sin(u*Math.PI)*(1.2-f*f)])
 }
 // Compound curvature of the roof, windscreens and each horizontal belt rail.
 grid(b,sample(9,u=>sample(18,t=>point(2*t-1,u))),body,S.paint)
 if(!van&&!classic){
  const panel=sample(8,u=>sample(15,t=>add(point((2*t-1)*.891,.066+.868*u),[0,.006,0])))
  grid(b,panel,coal,auto.trim)
 }
 for(let i=0;i<2;i++){
  const rearCargo=i===1&&van
  const c=sample(8,u=>sample(20,t=>screen(i,u,2*t-1)))
  grid(rearCargo?b:g,c,rearCargo?body:0x3d5967,rearCargo?S.paint:auto.glass)
  for(const line of [c[0],c[8]])line3(b,line,.039,black,auto.deep,6)
  for(const s of sides){
   const post=sample(10,u=>screen(i,u,s))
   line3(b,post,i?.103:.061,body,S.paint,9)
   line3(b,post.map(a=>add(a,[-s*.027,0,0])),.039,black,auto.satin,6)
   if(!i){
    const root=screen(i,.079,s*.14)
    b.tube(root,add(root,[s*.21,-.024,0]),.008,black,auto.deep,6)
    line3(b,sample(7,t=>add(screen(0,.086+.036*t,s*(.068+.738*t)),[0,.007,-.015])),.016,coal,S.rubber,6)
   }
  }
 }
 for(const s of sides){
  const bottom=(z:number)=>frame(s,z)
  const corners=(f:number)=>{
   if(f<.21)return screen(0,f/.21,s)
   if(f>.78)return screen(1,(1-f)/.22,s)
   return point(s,(f-.21)/.57)
  }
  const glass=(t:number):V[]=>{
   const top=corners(t),z=top[2]
   const low=bottom(z)
   return sample(5,f=>add(between(low,top,f),[s*.014*sin(f*Math.PI),0,0]))
  }
  const edges=[0,.049,.125,.21,.29,.43,.63,.78,.86,.93,1]
  const sideGlass=edges.map(glass)
  grid(g,sideGlass,0x243443,auto.glass)
  const line=sample(18,f=>bottom(lerp(front+.103,rear-.105,f)))
  line3(b,line,.037,classic||suv?alloy:coal,classic||suv?S.chrome:auto.satin)
  line3(b,sample(15,t=>point(s,t)),.031,body,S.paint)
  const pillar=(z:number,thick:number,c:number)=>{
   const f=clamp((z-postA)/(postC-postA))
   const q=point(s,f),a=bottom(z+.021)
   b.beam(a,q,thick,c,c===body?S.paint:auto.deep)
  }
  pillar(van?-.485:taxi||suv?.137:sport?.397:.267,van?.128:.058,black)
  if(van){
   const z=postC+.085
   grid(b,sample(8,t=>{
    const q=lerp(-.468,postC-.07,t)
    return [add(bottom(q),[s*.03,-.01,0]),[s*(crown+.039),roof-.062,q] as V]
   }),body,S.paint)
   for(const v of [1.27,1.59,1.91]){
    b.box(s*.878,v,z-.264,.081,.047,.122,alloy,auto.satin)
   }
   b.beam(add(bottom(-.448),[s*.04,0,0]),[s*(crown+.04),roof-.066,-.457],.019,coal)
   b.beam(add(bottom(1.94),[s*.043,0,0]),[s*(crown+.043),roof-.066,1.93],.019,coal)
   const wx=s*(crown+.052)
   for(const h of [1.33,1.98])b.box(wx,h,.753,.017,.029,2.34,coal,auto.satin)
   for(const h of [1.38,1.93])b.box(wx,h,.753,.016,.023,2.34,warm,auto.reflector)
   b.box(wx,1.653,.748,.03,.48,1.945,coal,auto.trim)
   b.label(wx+s*.019,1.655,.748,1.879,.431,s*Math.PI*.5,25,false)
   b.box(s*.932,1.071,-.27,.069,.043,.19,coal,S.rubber)
   for(let i=0;i<3;i++)b.beam([wx,1.307,1.71+i*.091],[wx,1.136,1.59+i*.091],.043,shale,auto.satin)
   b.box(s*.841,1.636,2.295,.056,.982,.079,coal,auto.trim)
   b.box(s*.149,1.356,2.408,.16,.054,.065,shale,auto.satin)
  }else if(taxi){
   const x=m.side(0)+.004
   b.box(s*x,.631,-.304,.021,.246,.657,coal,auto.trim)
   b.label(s*(x+.015),.631,-.304,.623,.201,s*Math.PI*.5,35,false)
   for(const o of [-1,1]){
    const row=sample(18,f=>{
     const k=lerp(-.826,.814,f),r=m.row(k,s)
     return add(between(r[2],r[3],o===1?.898:.996),[s*.01,0,0])
    })
    ribbon(b,row,.022,o===1?ice:warm,auto.reflector,.022)
   }
  }
  if(hatch||suv)pillar(postC-.378,.068,black)
  // Sculpted sail panel between side glass and the backlight.
  const c=point(s,1)
  grid(b,sample(11,t=>{
   const q=screen(1,1-t,s),a=bottom(lerp(postC-.112,rear-.156,t))
   const spine=add(between(a,q,.55),[s*(sport?.079:.061),.013,0])
   return [add(a,[s*.034,.002,0]),spine,add(q,[s*.027,.013,0])]
  }),body,S.paint)
  if(suv||van){
   const a=point(s*.842,.168),q=point(s*.842,.92)
   b.beam(a,add(a,[0,.142,0]),.06,coal)
   b.beam(q,add(q,[0,.142,0]),.06,coal)
   b.beam(add(a,[0,.146,0]),add(q,[0,.146,0]),.059,alloy,auto.satin)
  }
  const z=front+(van?.319:.389)
  const mirror=bottom(z),e=add(mirror,[s*.31,(van?.305:.137),-.015])
  b.beam(mirror,add(e,[-s*.034,0,0]),.054,black,S.rubber)
  b.oval(...e,tall?.134:.142,tall?.113:.069,.113,body,S.paint,16,9)
  b.oval(...add(e,[s*.004,.013,.062]),.126,tall?.102:.062,.047,black,auto.trim,13,7)
  b.oval(...add(e,[s*.004,.013,.079]),.111,tall?.086:.048,.037,0x9dc4d6,S.chrome,12,7)
  b.beam(add(e,[-s*.06,-.014,-.109]),add(e,[s*.09,-.009,-.092]),.021,warm,auto.indicator,.014)
  if(!van){
   const key=[s*(waist+.028),m.skin(waist,front)+.076,front+.146] as V
   b.tri(key,[s*(waist+.022),key[1]-.062,key[2]+.29],[s*(waist-.011),key[1]+.062,key[2]+.15],coal,S.rubber)
  }
 }
 if(gt||mid){
  const start=gt?.27:.13,end=gt?.716:.696
  for(const t of [start,(start+end)/2,end]){
   const at=(i:number)=>add(screen(1,t,i),[0,.042,.059])
   const a=sample(13,f=>at((2*f-1)*.973))
   ribbon(b,a,.067,coal,auto.carbon,.019)
  }
 }
 if(van){
  b.beam([0,m.tail+.032,rear+.017],[0,roof-.035,postC+.022],.029,black,auto.satin)
  b.box(0,roof-.131,postC+.056,.546,.057,.093,red,S.brake)
  for(let i=-1;i<=1;i++){
   const z=.215+i*.994
   for(const s of sides)b.box(s*.679,roof+.062,z,.089,.158,.082,black,S.rubber)
   b.box(0,roof+.162,z,1.682,.076,.131,alloy,auto.satin)
  }
 }
}
export const pilotSeat=(m:Spec):V=>[.391,m.van?1.487:m.suv?1.375:m.roof-.381,m.van?-.895:m.mid?.193:.087]
export function seats(b:Batch,m:Spec,helm=b){
 const {belt,postC,van,roof,mid,front,tall}=m
 const [x,y,z]=pilotSeat(m)
 const dashY=belt+(van?.194:.078),seatY=y-.021,seatBase=seatY-.46
 const cabin=0x17222d,edge=0x414856,hide=0x293445
 if(m.taxi){
  b.box(0,.259,.15,1.719,.055,2.681,cabin,S.rubber)
  b.box(0,.607,front+.049,1.701,.801,.051,hide,S.rubber)
  b.box(0,.612,m.rear-.021,1.69,.807,.061,hide,S.rubber)
  b.box(0,1.458,.226,1.454,.012,1.122,0x484858,S.cloth)
  b.box(0,1.449,.218,.181,.024,.123,cabin,S.rubber)
  b.box(0,1.434,.218,.132,.009,.091,0xffdea6,S.lamp)
  for(const s of sides){
   const x=.858*s
   b.box(x,.657,.82,.058,.727,1.411,hide,S.rubber)
   b.box(x,.923,.814,.076,.119,1.383,edge,S.rubber)
   b.box(x-.019*s,.911,.793,.061,.014,1.35,0xf8b55b,S.led)
   b.box(x-.043*s,.806,.373,.052,.044,.241,alloy,S.chrome)
   b.box(x-.032*s,.731,.696,.121,.076,.566,cabin,S.rubber)
   if(s>0)b.box(x,.665,-.407,.075,.684,.966,hide,S.rubber)
   b.box(x,.602,-.967,.054,.761,.211,hide,S.rubber)
   b.beam([x,.91,.139],[.735*s,1.427,.131],.062,cabin,S.rubber,.091)
  }
  panel(b,[0,.489,.117],.217,.247,.862,.079,cabin,S.rubber)
  panel(b,[0,.616,.205],.224,.076,.459,.036,edge,S.rubber)
 }
 panel(b,[0,dashY-.119,front+(van?.411:.334)],1.49,.247,.298,.056,cabin,S.rubber)
 b.box(0,dashY+.014,front+.379,1.512,.023,.034,alloy,S.chrome)
 panel(b,[0,dashY-.018,front+.49],.294,.156,.051,.018,black,S.rubber)
 b.box(0,dashY-.018,front+.52,.269,.141,.01,0x24687d,S.eye)
 b.box(0,roof-.122,front+.559,.213,.069,.057,coal,S.rubber)
 b.box(0,roof-.063,front+.562,.036,.124,.029,coal,S.rubber)
 for(const s of sides){
  const q=s*x
  panel(b,[q,seatY-.152,z+.169],.498,.623,.166,.072,cabin,S.rubber)
  panel(b,[q,seatBase,z+.017],.512,.148,.582,.058,edge,S.rubber)
  b.box(q,seatBase-.23,z+.05,.466,.481,.425,coal)
  b.oval(q,seatY+.188,z+.165,.149,.115,.098,hide,S.rubber,13,7)
  b.box(q,seatY+.119,z+.144,.165,.11,.055,black)
  for(const i of sides){
   b.oval(q+i*.202,seatY-.137,z+.082,.064,.31,.12,edge,S.rubber,9,6)
   b.beam([q+i*.194,seatY-.193,z-.034],[q+i*.176,seatY+.113,z+.037],.01,warm)
  }
 }
 if(!van&&!mid){
  panel(b,[0,belt-.037,postC+.177],1.472,.297,.161,.07,cabin,S.rubber)
  for(const s of sides)b.oval(s*.438,belt+.118,postC+.174,.169,.099,.089,hide,S.rubber,10,5)
 }
 const wheelY=y-.027,wz=z-.344
 b.beam([x,belt-.039,front+.298],[x,wheelY,wz],.076,coal,S.rubber)
 if(van){
  b.box(0,1.319,-.441,1.72,1.493,.092,cabin,S.rubber)
  for(const s of sides)b.box(.535*s,1.999,-1.327,.576,.117,.288,shale,S.rubber)
 }
 helm.ring([x,wheelY,wz],.183,.029,black,S.rubber,28,true)
 helm.tube([x,wheelY,wz-.179],[x,wheelY,wz+.029],.062,coal,S.rubber,10)
 for(const s of sides)helm.beam([x,wheelY,wz],[x+s*.18,wheelY,wz],.038,smoke,S.chrome)
 helm.beam([x,wheelY,wz],[x,wheelY-.18,wz],.044,smoke,S.chrome)
}
// Body materials for the seated driver use the same colour swatches and
// haircut as the street outfit. The head is filmed from outside the glass.
export function driverHead(kit:number){
 const q=collection[kit]
 const packet=portrait({level:1,femme:true,top:q.top,style:q.hair,player:true,fight:false,design:kit}).pack()
 for(let i=0;i<packet.tags.length;i+=4){
  const a=packet.tags
  if(!a[i]&&a[i+1]===1&&a[i+2]<10){
   const color=q.swatch[a[i+2]]
   a[i]=(color>>16)&255;a[i+1]=(color>>8)&255;a[i+2]=color&255
  }
  a[i+3]=a[i+3]===1?S.skin:a[i+3]===4?S.chrome:a[i+3]===9?S.window:S.cloth
 }
 return unpack(packet)
}
export function seated(kit:number){
 const b=new Batch(),q=collection[kit].swatch
 b.oval(0,-.141,.008,.2,.213,.111,q[0],S.cloth,12,7)
 b.cyl(0,.024,0,.062,.116,q[7],S.skin,10)
 b.beam([.184,.007,-.051],[-.068,-.256,-.104],.033,black,S.rubber)
 for(const s of sides){
  const shoulder:V=[s*.157,-.047,0],elbow:V=[s*.208,-.152,-.151],wrist:V=[s*.177,.023,-.337]
  b.tube(shoulder,elbow,.067,q[0],S.cloth,10,.061)
  b.oval(...elbow,.062,.067,.063,q[0],S.cloth)
  b.tube(elbow,wrist,.061,q[0],S.cloth,10,.04)
  b.oval(...wrist,.039,.061,.047,q[7],S.skin,9,6)
 }
 return b.geometry(true)
}
