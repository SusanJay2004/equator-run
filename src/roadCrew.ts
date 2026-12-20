import {Batch,S,V} from './geometry'
import {tailor,rope,sides} from './seams'
import {jerseys} from './peloton'
import {cos,sin,TAU} from './math'

const white=0xfff0d7,carbon=0x192332,ink=0x111727,dark=0x161d31,hair=0x291e25
export const skin=(id:number)=>[0xe2a175,0xbc7449,0xe6a066,0xa76548,0xf7b881,0xd48e69][id%6]
function bib(b:Batch,s:string){
 // Screen-printed number panel, with reflective corner tacks.
 b.box(0,.247,.104,.208,.132,.007,white,S.cloth)
 for(const j of sides){
  b.box(j*.095,.297,.11,.009,.009,.004,0x93877a,S.chrome)
  b.box(j*.095,.193,.11,.009,.009,.004,0x93877a,S.chrome)
 }
 const nums=[63,6,91,79,102,109,125,7,127,111]
 for(let k=0;k<2;k++){
  const code=nums[Number(s[k])]
  const x=k===0?-.034:.034
  for(const [i,f,g] of [[1,0,1],[2,1,.5],[4,1,-.5],[8,0,-1],[16,-1,-.5],[32,-1,.5],[64,0,0]]){
   if(code&i)b.box(x+.023*f,.249+.043*g,.11,f?.012:.054,f?.049:.011,.003,carbon,S.cloth)
  }
 }
}
export function jersey(b:Batch,id:number,kit:number,fine:boolean){
 const q=jerseys[kit],panel=q.panel,n=fine?22:9
 const w=id===1||id===3||id===4?1.135:1
 tailor(b,[[-.062,.132,.104],[.009,.159,.12],[.065,.157,.119],[.115,.138,.096],[.159,.135*w,.091,.01]],ink,S.cloth,n,true)
 tailor(b,[[.118,.142*w,.101],[.167,.134*w,.096,.004],[.293,.143*w,.103,.002],[.373,.166*w,.117,-.013],[.446,.178*w,.097],[.486,.118,.067],[.5,.072,.062]],q.top,S.cloth,n,true)
 tailor(b,[[.106,.15*w,.113],[.131,.146*w,.106],[.151,.14*w,.103]],panel,S.cloth,n)
 tailor(b,[[.333,.16*w,.114,-.01],[.386,.173*w,.118,-.011],[.405,.178*w,.112,-.007]],panel,S.cloth,n)
 tailor(b,[[.396,.177*w,.116,-.008],[.408,.179*w,.113,-.007]],white,S.cloth,n)
 tailor(b,[[.456,.134*w,.084],[.481,.103,.077],[.506,.071,.065]],panel,S.cloth,n)
 b.tube([0,.46,0],[0,.596,-.066],.062,skin(id),S.skin,n,.051)
 if(fine){
  rope(b,[[0,.138,-.103],[0,.289,-.103],[0,.38,-.133],[0,.452,-.096],[0,.489,-.076]],.004,ink,S.rubber)
  for(const s of sides){
   rope(b,[[s*.134,.139,-.026],[s*.136,.271,-.036],[s*.145,.342,-.048],[s*.173,.434,-.031]],.004,white,S.cloth)
   b.box(s*.091,.158,.089,.05,.072,.014,panel,S.cloth)
  }
  b.oval(-.076,.381,-.113,.025,.026,.011,q.frame,S.silk,12,4)
  b.beam([-.09,.369,-.127],[-.069,.394,-.127],.005,white)
 }
 bib(b,q.bib)
}
export function helmet(b:Batch,id:number,kit:number,fine:boolean){
 const q=jerseys[kit],c=skin(id),n=fine?26:10
 if(!fine){
  b.oval(0,.096,0,.099,.115,.104,c,S.skin,n)
  b.oval(0,.068,-.097,.017,.024,.021,c,S.skin,6,4)
  b.box(0,.037,-.092,.04,.005,.007,0x90343a,S.skin)
 }
 b.oval(0,.118,.047,.111,.121,.074,hair,S.cloth,n)
 b.oval(0,.18,.008,.126,.082,.156,ink,S.paint,n)
 b.oval(0,.204,.016,.127,.073,.156,q.frame,S.paint,n)
 for(const j of sides){
  b.oval(j*.096,.077,-.002,.016,.034,.024,c,S.skin,7)
  b.oval(j*.043,.113,-.092,.055,.036,.026,0x0d273e,S.chrome,fine?18:7)
  b.beam([.091*j,.122,-.088],[.105*j,.112,.006],.01,q.panel,S.paint)
  b.beam([0,.132,-.112],[.085*j,.132,-.102],.009,q.panel,S.paint)
  b.beam([j*.105,.163,-.047],[j*.078,.026,-.026],.011,carbon,S.rubber)
  b.beam([j*.097,.144,.068],[j*.078,.026,-.026],.01,carbon,S.rubber)
  b.beam([j*.078,.026,-.026],[0,-.012,-.044],.011,carbon,S.rubber)
  if(fine){
   b.oval(j*.044,.12,-.116,.029,.004,.002,0x75ebe9,S.chrome)
   b.box(j*.103,.119,-.039,.004,.005,.035,white,S.chrome)
   b.oval(j*.103,.18,-.046,.018,.019,.042,ink,S.chrome,10)
   b.oval(j*.077,.2,.12,.022,.017,.031,ink,S.grate,10)
   b.oval(j*.103,.074,-.007,.012,.02,.019,0x9f5541,S.skin)
  }
 }
 b.box(0,.119,-.112,.036,.016,.014,q.panel,S.paint)
 // Fluted longitudinal helmet ribs, with dark ventilation slots.
 for(let i=-2;i<=2;i++){
  const x=i*.036,y=.264-i*i*.0053,d=.108-i*i*.005
  b.oval(x,y,.016,.013,.014,d,ink,S.rubber,n,5)
  if(fine){
   const path:V[]=[]
   for(let k=0;k<=12;k++){
    const a=TAU*(k/12-.5)*.425
    path.push([x+.013,.204+.077*cos(a)-i*i*.004,.016+.152*sin(a)*(1-i*i*.027)])
   }
   rope(b,path,.006,i===0?white:q.frame,S.chrome,6)
  }
 }
 b.box(0,.178,.162,.039,.017,.007,0xff4931,S.rear)
}
export function fabric(b:Batch,piece:number,id:number,kit:number,fine:boolean){
 const q=jerseys[kit],c=skin(id),n=fine?14:7
 // The bones are scaled along their local y axes by the IK solution.
 const wrap=(lo:number,hi:number,r:number,end:number,tint:number,s=S.cloth as number)=>{
  b.cyl(0,(lo+hi)*.5,0,r,hi-lo,tint,s,n,end)
 }
 if(piece===0){
  b.oval(0,.062,0,.083,.191,.083,ink,S.cloth,n)
  wrap(.025,.488,.085,.076,ink)
  wrap(.482,.693,.077,.067,dark)
  wrap(.645,.713,.072,.066,q.top)
  wrap(.701,.736,.068,.066,white)
  wrap(.715,.998,.066,.051,c,S.skin)
  b.oval(0,.992,0,.054,.119,.054,c,S.skin,n)
 }else if(piece===1){
  wrap(0,.286,.048,.055,c,S.skin)
  wrap(.284,.697,.055,.035,c,S.skin)
  wrap(.621,.984,.039,.034,white)
  wrap(.603,.651,.04,.04,q.top)
  wrap(.659,.679,.04,.039,ink)
 }else if(piece===2){
  b.oval(0,.049,0,.066,.206,.065,q.top,S.cloth,n)
  wrap(.018,.464,.064,.055,q.top)
  wrap(.441,.539,.055,.052,q.panel)
  wrap(.523,.599,.054,.051,white)
  wrap(.58,1,.05,.04,c,S.skin)
  b.oval(0,1,0,.042,.119,.042,c,S.skin,n)
 }else{
  wrap(0,.32,.041,.047,c,S.skin)
  wrap(.31,.893,.047,.028,c,S.skin)
  wrap(.85,.947,.036,.032,carbon,S.rubber)
  wrap(.935,1,.031,.034,q.panel)
 }
}
export function shoe(b:Batch,kit:number,fine:boolean){
 const n=fine?14:7
 b.oval(0,.028,.035,.054,.027,.126,ink,S.rubber,n)
 b.oval(0,.049,.033,.055,.041,.124,white,S.paint,n)
 b.oval(0,.078,.099,.048,.052,.064,white,S.cloth,n)
 b.box(0,.066,.154,.057,.039,.018,jerseys[kit].frame,S.chrome)
 b.box(0,.006,0,.077,.016,.061,ink,S.chrome)
 if(fine){
  for(let i=0;i<3;i++)b.oval(0,.083+i*.008,i*.019,.045,.008,.007,i===2?jerseys[kit].panel:carbon,S.cloth,8,4)
  for(const j of sides)b.beam([j*.049,.044,.089],[j*.05,.045,-.006],.009,jerseys[kit].frame,S.paint)
 }
}
export function mitt(b:Batch,id:number,kit:number,fine:boolean,j:number){
 b.oval(0,.011,0,.041,.037,.052,jerseys[kit].panel,S.cloth,fine?14:7)
 b.oval(0,.046,0,.021,.008,.026,jerseys[kit].top,S.cloth,8,4)
 b.oval(-j*.032,0,.004,.015,.021,.033,ink,S.cloth,7)
 if(fine){
  for(let i=0;i<4;i++){
   const z=-.036+i*.019
   b.tube([j*.028,.006,z],[j*.028,-.025,z-.009],.01,skin(id),S.skin,7)
   b.tube([j*.028,-.025,z-.009],[j*.007,-.032,z-.018],.009,skin(id),S.skin,7)
  }
 }
}
