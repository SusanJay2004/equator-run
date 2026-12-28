import {Batch,V,unit,add} from '../geometry'
import {sin,cos,lerp,TAU} from '../math'
import {projector} from './carDetails'
import {G} from './bodies'
import {sky,daylight,amber,alloy,red,black} from './coach'
import {pipe,sculpt} from './loft'

type P=[number,number]
type Line=P[]
type Panel={lens:Line,fill:Line,turn:Line,start:number,base:number,top:number}
type Surface=(u:number,v:number,out?:number)=>V
const shade=0x131925,smoke=0x310c13,ice=0xc6eeff

// x travels from the centre to one fender, y follows the bumper section.
// The same control points are used by the near, road and horizon meshes.
function optics(model:number,f:boolean):Panel{
 const edge:Line=[[.804,.571],[.921,.593]]
 switch(model){
 case 1:return {
  lens:f?[[.335,.769],[.655,.769],[.898,.741],[.884,.488],[.814,.481]]:[[.547,.771],[.881,.791],[.891,.488],[.718,.457]],
  fill:f?[[.569,.661],[.782,.656]]:[[.542,.678],[.796,.665],[.793,.561]],
  turn:[[.522,.556],[.749,.557]],start:.433,base:.424,top:.813}
 case 2:return {
  lens:f?[[.502,.621],[.627,.643],[.899,.782]]:[[.428,.716],[.669,.746],[.89,.764]],
  fill:f?[[.706,.592],[.846,.662]]:[[.536,.586],[.863,.626]],
  turn:[[.781,.522],[.922,.577]],start:.386,base:.482,top:.819}
 case 4:return {
  lens:[[.421,.671],[.915,.671]],fill:[[.714,.671],[.838,.671]],
  turn:[[.681,.438],[.843,.443]],start:.429,base:.491,top:.864}
 case 5:return {
  lens:f?[[.299,.749],[.597,.728],[.869,.793],[.929,.668]]:[[.496,.689],[.514,.763],[.884,.771],[.873,.601],[.747,.567]],
  fill:f?[[.635,.639],[.792,.671],[.863,.668]]:[[.535,.669],[.779,.679]],
  turn:[[.646,.528],[.849,.52]],start:.421,base:.464,top:.816}
 case 6:return {
  lens:f?[[.419,.753],[.635,.752],[.901,.715],[.821,.625]]:[[.36,.738],[.755,.738],[.894,.705],[.799,.66]],
  fill:f?[[.493,.655],[.716,.659]]:[[.429,.626],[.671,.626]],
  turn:[[.763,.563],[.924,.548]],start:.314,base:.514,top:.79}
 case 7:return {
  lens:f?[[.487,.71],[.88,.703],[.873,.535]]:[[.806,.352],[.82,.756],[.906,.775]],
  fill:f?[[.521,.624],[.757,.624]]:[[.895,.538],[.889,.709]],
  turn:f?[[.611,.495],[.787,.494]]:[[.888,.339],[.893,.475]],start:f?.458:.737,base:f?.437:.26,top:.809}
 case 15:return {
  lens:f?[[.071,.767],[.537,.737],[.902,.767]]:[[0,.758],[.478,.761],[.907,.746]],
  fill:f?[[.498,.68],[.76,.674],[.885,.691]]:[[.217,.649],[.677,.65],[.86,.678]],
  turn:[[.636,.572],[.869,.598]],start:f?.437:0,base:.52,top:.801}
 case 16:return {
  lens:f?[[.341,.719],[.861,.758],[.878,.684],[.721,.673],[.721,.399]]:[[.388,.766],[.66,.616],[.866,.731],[.916,.72]],
  fill:f?[[.767,.562],[.861,.559]]:[[.657,.615],[.657,.427],[.806,.512]],
  turn:f?[[.785,.482],[.87,.479]]:[[.799,.597],[.909,.654]],start:.407,base:.368,top:.81}
 case 17:return {
  lens:f?[[.401,.66],[.572,.68],[.911,.819],[.831,.592]]:[[0,.767],[.702,.772],[.918,.743],[.683,.582],[.544,.581]],
  fill:f?[[.615,.621],[.726,.663],[.798,.709]]:[[.413,.671],[.659,.671],[.771,.709]],
  turn:[[.627,.517],[.821,.516]],start:f?.451:0,base:.455,top:.841}
 default:return {
  lens:f?[[.413,.674],[.534,.731],[.757,.767],[.904,.731]]:[[0,.72],[.364,.71],[.632,.777],[.884,.758],[.908,.695]],
  fill:f?[[.554,.641],[.742,.683],[.857,.679]]:[[.458,.631],[.748,.684],[.851,.67]],
  turn:edge,start:f?.435:0,base:.534,top:.812}
 }
}

function sample(p:Line,count:number):Line{
 const pts=[p[0]]
 for(let j=1;j<p.length;j++){
  const [a,b]=p[j-1],[x,y]=p[j]
  const steps=Math.max(1,Math.ceil(count*Math.hypot(x-a,y-b)))
  for(let i=1;i<=steps;i++)pts.push([lerp(a,x,i/steps),lerp(b,y,i/steps)])
 }
 return pts
}

export function lights(b:Batch,id:number,lod:number,front:boolean,surface:Surface){
 const mask=optics(id,front),near=lod===0,medium=lod<2,dir=front?-1:1
 const main=front?(id===4?0xffe0a5:id===5?0x9ceaff:daylight):red
 const light=front?G.head:G.tail,stop=front?G.head:G.brake
 const dark=front?shade:smoke
 for(const side of [-1,1]){
  const point=([u,v]:P,extra:number)=>surface(u*side,v,extra)
  const flat=(p:Line,r:number,ink:number,mat:number,depth:number,count:number)=>{
   const points=sample(p,count).map(v=>point(v,depth))
   const edge=(i:number,k:number):V=>{
    const a=points[Math.max(i-1,0)],z=points[Math.min(i+1,points.length-1)]
    const t=k*r/Math.max(.001,Math.hypot(z[0]-a[0],z[1]-a[1]))
    return add(points[i],[(a[1]-z[1])*t,(z[0]-a[0])*t,0])
   }
   const n=unit([side*.184,.074,dir])
   for(let j=1;j<points.length;j++){
    b.quad(edge(j-1,-1),edge(j,-1),edge(j,1),edge(j-1,1),ink,mat,[(j-1)/(points.length-1),0,j/(points.length-1),1],n)
   }
  }
  const bar=(p:Line,r:number,ink:number,mat:number,outline=true)=>{
   if(outline&&medium)flat(p,r+(near?.011:.009),dark,G.dark,.043,near?19:9)
   flat(p,r,ink,mat,.054,near?18:medium?12:6)
   if(near&&mat!==G.turn)flat(p,r*.238,front?daylight:0xff5525,mat,.0557,19)
  }
  if(id===4){
   // Paired recessed projectors with continuous brass rims.
   for(const offset of [.551,.793]){
    const rad=offset<.6?.094:.085
    const pts=(k:number):Line=>Array.from({length:k+1},(_,i)=>[
     offset+rad*cos(TAU*i/k),.67+rad*1.54*sin(TAU*i/k)
    ])
    const hoop=pts(near?26:medium?14:8)
    if(medium){
     const c=point([offset,.67],.018)
     b.oval(...c,.107,.106,.047,shade,G.dark,near?16:9,near?9:5)
     flat(hoop,.026,0xaea992,G.silver,.049,14)
    }
    if(near){
     const axis=unit([side*(offset<.6?.173:.365),.072,dir])
     projector(b,point([offset,.67],.069),axis,rad*.793,front,stop)
    }
    flat(hoop,near?.011:.017,main,light,.071,12)
    const small=hoop.map(([u,v]):P=>[offset+(u-offset)*.393,.67+(v-.67)*.412])
    flat(small,.019,front?0xffecc7:0xfb220c,stop,.076,12)
   }
  }else{
   if(medium){
    const {start,base,top}=mask
    const end=id===7?.938:.934
    const plate=(t:number,v:number,out=0)=>{
     const flare=sin(t*3.14159)
     const feather=id===7?.021:id===16?.061:id===6?.126:.094
     const ell=sin(v*3.14159)
     const lip=.011*(1-ell)**2
     const x=lerp(start+(1-v)*feather+lip,end-.028*ell-.008*(1-v),t)
     const lower=base+(1-t)*(id===16?.138:.037)+.032*t*t-.023*flare
     const y=lerp(lower,top+.016*flare-.017*t,v)
     return surface(side*x,y,.012+.019*ell+.005*flare+out)
    }
    sculpt(b,plate,near?19:9,near?6:3,dark,near?254:G.dark,side>0===front)
    if(near){
     // Roll the reflector into a closed bezel, tucked into the paint.
     for(const k of [0,1]){
      const lip=(t:number,r:number)=>plate(t,k,-.022*r)
      sculpt(b,lip,15,1,shade,G.dark,(k===1)===(side>0===front))
      pipe(b,u=>plate(u,k,.001),15,.0041,id===15?alloy:shade,id===15?G.silver:G.dark,4)
      sculpt(b,(t,v)=>plate(k,v,-.047*t),2,7,shade,G.dark,(k===1)===(side>0===front))
      pipe(b,v=>plate(k,v),7,.0051,front?0x586a80:0x7e1c14,212,4)
     }
     // Individual projector lenses follow the curvature of the body.
     const [a,h]=mask.fill[0],[u,v]=mask.fill[1]
     const count=id===7||id===16?2:id===17?5:3
     const radius=Math.min(.035,Math.max(.017,.379*Math.hypot(u-a,v-h)/count))
     for(let j=0;j<count;j++){
      const f=(j+.5)/count
      const pos:P=[lerp(a,u,f),lerp(h,v,f)]
      projector(b,point(pos,.058),unit([side*(.121+.337*pos[0]),.037,dir]),radius,front,stop)
     }
     for(let j=0;j<7;j++){
      const t=.15+j*.104
      const foot=plate(t,.204,.002)
      const tip=plate(t+.028,.306,.0017)
      b.beam(foot,tip,.0031,front?0x576c81:0x721014,G.emblem)
     }
    }
   }
   if(id===2){
    const a=sample(mask.lens,15)
    const end=a.length-1
    for(let j=0;j<end;j++){
     const [x,y]=a[j],[z,h]=a[j+1]
     bar([[x,y],[lerp(x,z,.79),lerp(y,h,.79)]],.022+j*.002,main,light,false)
    }
   }else bar(mask.lens,id===17?.011:id===7?.022:.0155,main,light)
   if(id===5||id===6||id===16||id===17){
    const [x,y]=mask.fill[0],[z,h]=mask.fill[mask.fill.length-1]
    const n=id===17?6:3
    for(let i=0;i<n;i++){
     const p=(t:number):P=>[lerp(x,z,t),lerp(y,h,t)]
     bar([p((i+.02)/n),p((i+.845)/n)],id===17?.017:.022,front?ice:0xcb120d,stop,false)
    }
   }else bar(mask.fill,front?.019:.012,front?ice:0xce170c,stop)
  }
  bar(mask.turn,.012,amber,G.turn,false)
  if(id===6){
   const f=side>0
   bar([[.363,.506],[.521,.506]],.017,f?0x006afe:0xff1c29,f?G.blue:G.red)
  }
 }
 if(front&&[2,5,14,16].includes(id)){
  flatBrow(b,surface,id===5?.309:.445,id===16?.719:.744,medium)
 }
}

function flatBrow(b:Batch,p:Surface,span:number,v:number,medium:boolean){
 const path=(u:number)=>p((2*u-1)*span,v-.018*sin(Math.PI*u),.038)
 if(medium)pipe(b,path,11,.013,black,G.dark,4)
 pipe(b,t=>add(path(t),[0,0,-.011]),medium?11:5,.006,sky,G.head,3)
}
