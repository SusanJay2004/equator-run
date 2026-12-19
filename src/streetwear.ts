import {Batch} from './geometry'
import {Variant,belt,gold,hair,lining,material as M,piping,shoe,shell,sides,skin,tailor,trouser} from './seams'

// Street and skyline silhouettes keep the coat hem, hair length, bags and
// identifying colours. Narrow details appear only at talking distance.
export function streetwear(q:Variant){
 const {femme,style,top,level,design}=q
 const mid=level>0
 const head=new Batch(),body=new Batch()
 const n=mid?8:5,m=mid?6:4
 const jaw=femme?.05:.058
 if(mid){
  tailor(head,[[0,jaw,.064,-.021],[.074,.084,.094,-.005],[.168,.09,.102],[.226,.052,.065]],skin,M.face,8,true)
  for(const s of sides){
   head.box(s*.039,.104,-.09,.021,.009,.023,0x372024,M.iris)
   head.beam([s*.017,.123,-.099],[s*.061,.127,-.08],.005,hair,M.brow)
  }
  head.box(0,.044,-.096,.036,.004,.009,0x974838,M.cheek)
 }else head.oval(0,.093,-.004,.091,.129,.099,skin,M.face,6,4)
 const scarf=style===9
 const long=scarf||femme&&[1,2,7,8].includes(style)
 head.oval(0,.165,.018,style===10?.133:.118,.102,.122,scarf?lining:style===5||style===4?shell:hair,M.hair,n,mid?4:3)
 if(long){
  const base=scarf||style===7?-.075:.004
  head.tube([0,base,.071],[0,.177,.06],.112,scarf?lining:hair,M.hair,n,.106)
  if(mid)for(const s of sides)head.tube([s*.086,base,0],[s*.084,.175,.003],.026,scarf?lining:hair,M.hair,6,.034)
 }
 if(style===6)head.cyl(0,.186,0,.181,.038,0xdab37d,M.textile,n,.163)
 if(style===4||style===5)head.box(0,.159,-.104,.181,.022,.137,shell,M.rubber)
 if(style===3||style===2){
  head.oval(0,.221,.111,.059,.067,.063,hair,M.hair,n,3)
  if(style===3)head.tube([0,.229,.136],[.018,-.038,.205],.047,hair,M.hair,n,.023)
 }
 if(mid&&[4,9].includes(design))head.box(0,.112,-.09,.133,.029,.017,belt,M.glass)
 if(style===8)for(const s of sides)head.tube([s*.086,.091,-.005],[s*.141,.091,-.005],.052,belt,M.rubber,n,.039)
 const hem=top===5?-.255:top===7?-.047:.049
 const w=femme?.185:.205
 if(mid)tailor(body,[[hem,top===5?.194:.158,.119],[.169,.142,.115],[.407,w,.122],[.479,.088,.083]],shell,M.textile,8,true)
 else body.tube([0,hem,0],[0,.468,0],.148,shell,M.textile,n,.181)
 body.cyl(0,.501,0,.061,.124,skin,M.face,m)
 if(hem>0)body.tube([0,-.065,0],[0,.092,0],.14,trouser,M.textile,n,.158)
 if(mid){
  body.cyl(0,.473,0,.091,.041,top===6||top===1?lining:shell,M.textile,8)
  if(top===2||top===7){
   body.tri([0,.24,-.129],[.107,.451,-.093],[-.107,.451,-.093],lining,M.textile)
   body.box(0,.36,-.121,.02,.141,.016,piping,M.textile)
  }else if(top===3)body.oval(0,.41,.124,.175,.132,.104,shell,M.textile,7,4)
  else body.box(.073,.328,-.096,.064,.037,.034,top===1?lining:piping,M.thread)
  if(top===0||top===6){
   body.box(0,.293,-.118,.018,.392,.021,belt,M.rubber)
   body.box(0,.405,-.129,.015,.027,.018,gold,M.metal)
  }
 }
 const pack=[1,2,6,8,11,12,15].includes(design)
 if(pack){
  body.box(0,.258,.151,.258,.346,.17,design%3===2?trouser:lining,M.textile)
  if(mid){
   body.box(0,.208,.233,.197,.123,.049,belt,M.textile)
   for(const s of sides)body.beam([s*.121,.459,-.076],[s*.125,.17,-.1],.028,belt,M.textile)
  }
 }else if(design%3===1)body.box(.134,.148,.097,.135,.145,.088,trouser,M.textile)
 const legs=sides.map(()=>{
  const a=new Batch(),b=new Batch(),foot=new Batch()
  a.tube([0,.014,0],[0,-.409,0],.091,trouser,M.textile,m,.061,false)
  b.tube([0,.009,0],[0,-.366,0],.065,top===4&&design===6?skin:trouser,M.textile,m,.049,false)
  if(mid){
   foot.oval(0,-.065,-.049,.068,.054,.136,shoe,M.rubber,n,4)
   b.cyl(0,-.311,0,.059,.027,trouser,M.textile,m)
  }else foot.box(0,-.058,-.046,.117,.103,.232,shoe,M.rubber)
  return [a,b,foot]
 })
 const arms=sides.map(()=>{
  const a=new Batch(),b=new Batch(),bare=top===1||top===2||top===4
  a.tube([0,.049,0],[0,-.288,0],femme?.073:.083,top===4?skin:top===0?lining:shell,top===4?M.face:M.textile,m,.056)
  b.tube([0,.006,0],[0,-.282,0],.058,bare?skin:shell,bare?M.face:M.textile,m,.039,false)
  if(mid){
   a.oval(0,.003,0,.079,.076,.076,top===4?skin:top===0?lining:shell,M.textile,n,4)
   if(bare)a.cyl(0,-.207,0,.062,.134,skin,M.face,m)
   b.oval(0,-.292,0,.035,.075,.045,skin,M.face,m,4)
  }else b.box(0,-.297,0,.061,.109,.07,skin,M.face)
  return [a,b]
 })
 return {body,head,legs,arms}
}
