import {Batch} from './geometry'
import {cos,sin} from './math'
import {black,hair,lining,material as M,pearl,piping,rope,shell,sides,skin,tailor,trouser,Variant,white} from './seams'
import {face} from './portrait'

// Zip-back club suits, lane colour on the cap, shoulder and both cuffs.
export function aquaKit(q:Variant){
 const body=new Batch(),head=new Batch()
 const n=q.level===2?18:10,w=q.femme?1:1.115
 const cloth=M.rubber
 tailor(body,[[-.063,.134,.109],[.023,.16,.123,.002],[.087,.161,.119],[.155,.142*w,.109],
  [.274,.151*w,.111],[.384,.17*w,.122,-.011],[.435,.181*w,.102],[.471,.14,.083],[.508,.075,.068]],trouser,cloth,n,true)
 tailor(body,[[.485,.062,.061],[.526,.062,.059],[.581,.057,.046]],skin,M.face,n)
 tailor(body,[[.397,.18*w,.124,-.008],[.434,.185*w,.109],[.471,.142,.088],[.51,.078,.068]],shell,M.textile,n,true)
 tailor(body,[[.491,.091,.074],[.522,.07,.067]],lining,cloth,n)
 tailor(body,[[.12,.153*w,.118],[.141,.15*w,.116],[.149,.147*w,.113]],lining,M.thread,n)
 for(const s of sides){
  rope(body,[[s*.11,.072,.089],[s*.101,.165,.091],[s*.14,.313,.067],[s*.12,.39,.084],[s*.159,.43,.065]],.014,shell,M.thread,6)
  rope(body,[[s*.127,.128,-.074],[s*.079,.261,-.105],[s*.158,.374,-.087],[s*.162,.427,-.07]],.011,piping,M.thread,6)
  body.beam([0,.237,.118],[s*.084,.29,.098],.024,shell,M.textile)
  body.beam([0,.301,.116],[s*.084,.355,.103],.022,lining,M.thread)
 }
 body.box(0,.447,.104,.015,.11,.009,black,M.rubber)
 body.box(0,.418,.113,.018,.036,.006,white,M.metal)
 face(head,q)
 tailor(head,[[.127,.096,.115,.011],[.161,.104,.124,.007],[.2,.093,.114,.01],[.229,.069,.087,.011],[.249,.023,.026,.011]],shell,cloth,n,true)
 head.oval(0,.107,.067,.098,.082,.067,shell,cloth,14,8)
 for(const s of sides){
  head.oval(s*.091,.104,.014,.017,.04,.033,shell,M.rubber,10,6)
  head.oval(s*.098,.168,.019,.008,.023,.03,lining,M.thread,7,5)
  head.oval(s*.038,.107,-.097,.045,.029,.016,black,M.rubber,10,6)
  head.oval(s*.038,.108,-.104,.039,.024,.012,piping,M.glass,10,6)
  head.oval(s*.034,.116,-.116,.015,.004,.003,pearl,M.glow,6,4)
  rope(head,[[s*.071,.113,-.097],[s*.093,.127,-.053],[s*.104,.142,.021],[s*.087,.163,.092]],.008,hair,M.rubber,6)
 }
 head.box(0,.109,-.111,.025,.012,.009,black,M.rubber)
 for(let j=0;j<9;j++){
  const at=(k:number):[number,number,number]=>[0,.151+.101*sin(.1+k*.31),.011-.125*cos(.1+k*.31)]
  head.beam(at(j),at(j+1),.019,lining,M.thread)
 }
 const legs=sides.map(i=>{
  const a=new Batch(),b=new Batch(),c=new Batch()
  tailor(a,[[-.398,.055,.061],[-.346,.061,.068],[-.216,.074,.078],[-.123,.086,.092],[.014,.078,.083]],trouser,cloth,12,true)
  a.cyl(0,-.293,0,.069,.034,shell,cloth,10,.074)
  a.cyl(0,-.34,0,.066,.014,lining,cloth,10,.067)
  b.oval(0,0,0,.059,.065,.062,trouser,cloth,10,5)
  tailor(b,[[-.35,.034,.043],[-.294,.038,.048],[-.15,.052,.059,.007],[-.094,.054,.061,.012],[-.026,.049,.06]],trouser,cloth,10,true)
  b.cyl(0,-.308,0,.047,.037,shell,M.rubber,9,.045)
  c.oval(0,-.043,-.042,.047,.051,.094,skin,M.face,10,5)
  c.oval(i*.001,-.073,-.13,.053,.026,.053,skin,M.face,9,5)
  return [a,b,c]
 })
 const arms=sides.map(i=>{
  const a=new Batch(),b=new Batch()
  a.oval(0,0,0,.072,.07,.079,shell,M.textile,10,6)
  tailor(a,[[-.28,.038,.041],[-.18,.051,.057],[-.113,.061,.062],[-.026,.066,.073]],trouser,cloth,11,true)
  a.cyl(0,-.062,0,.069,.058,shell,M.textile,10,.073)
  a.cyl(0,-.104,0,.065,.029,lining,M.thread,10,.069)
  b.oval(0,0,0,.042,.044,.045,trouser,cloth,8,5)
  tailor(b,[[-.247,.03,.032],[-.17,.033,.037],[-.088,.046,.049],[-.016,.04,.041]],trouser,cloth,10,true)
  b.cyl(0,-.217,0,.034,.03,shell,M.rubber,8,.036)
  b.oval(0,-.289,0,.033,.065,.044,skin,M.face,9,5)
  for(let j=-1;j<=2;j++)b.oval(i*.004,-.358+Math.abs(j-1)*.004,(j-.5)*.019,.014,.054,.012,skin,M.face,6,4)
  b.oval(-i*.02,-.286,-.044,.019,.046,.014,skin,M.face,7,4)
  return [a,b]
 })
 return {body,head,legs,arms}
}
