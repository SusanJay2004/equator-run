import {Batch,V} from './geometry'
import {TAU,cos,sin} from './math'
import {material as M,Variant,sides,skin,hair,shell,lining,belt,gold,pearl,black,print,petal,rope,tailor} from './seams'

// These six featured people have their own cuts at conversation distance.
// Their geometry remains in the same instanced crowd renderer as pedestrians.
export const guestLook=(i:number):Variant=>({
 design:24+i,player:true,level:2,fight:false,
 femme:[true,false,true,false,true,false][i],
 style:[3,10,1,0,3,0][i],top:[1,2,0,2,1,0][i]
})
export function personal(body:Batch,b:Batch,i:number){
 if(i===0||i===3){
  // Fine laughter lines at the corners of the eyes and soft folds beside the nose.
  for(const s of sides){
   const shade=i===3?0x994a2d:0xbd6b43
   b.tube([s*.053,.097,-.085],[s*.066,.103,-.071],.00094,shade,M.cheek,6,.00026)
   b.tube([s*.054,.095,-.084],[s*.068,.097,-.068],.00082,shade,M.cheek,6,.00025)
   b.tube([s*.021,.069,-.093],[s*.031,.053,-.088],.00121,shade,M.cheek,6,.00061)
   b.tube([s*.031,.053,-.088],[s*.034,.041,-.084],.00061,shade,M.cheek,6,.00026)
  }
 }
 if(i===0){
  for(const s of sides){
   body.tri([s*.013,.478,-.095],[s*.127,.43,-.089],[s*.071,.399,-.124],lining,M.textile)
   b.oval(s*.091,.073,-.02,.005,.006,.005,gold,M.metal,10,6)
  }
  b.oval(0,.235,.093,.069,.06,.066,hair,M.hair,18,11)
  b.tube([.017,.21,.096],[.086,.277,.114],.0053,gold,M.metal,7,.0038)
 }else if(i===1){
  tailor(b,[[-.016,.017,.036,-.051],[-.005,.046,.059,-.034],[.013,.061,.087,-.011],[.029,.069,.089,-.005]],hair,M.hair,24)
  for(const s of sides){
   const z=(x:number,y:number,z:number):V=>[x*s,y,z]
   rope(b,[z(.014,.025,-.094),z(.041,.032,-.081),z(.063,.046,-.055),z(.072,.059,-.038),z(.081,.085,-.031)],.012,hair,M.hair,9,.51)
   b.tube(z(.003,.055,-.096),z(.028,.05,-.089),.0061,hair,M.hair,8,.0056)
   b.tube(z(.028,.05,-.089),z(.036,.039,-.086),.0056,hair,M.hair,8,.003)
  }
  for(let j=0;j<24;j++){
   const q=TAU*j/24,x=.083*sin(q),z=.092*cos(q)
   b.oval(x,.203+.024*sin(j*17),z,.025,.031,.026,hair,M.hair,10,6)
  }
  body.box(-.101,.292,-.11,.105,.092,.013,shell,M.thread)
  for(let f=0;f<3;f++){
   const x=-.102+(f-1)*.027,y=.341+(f%2)*.019
   body.beam([-.112,.333,-.109],[x,y,-.125],.007,0x4e7036,M.textile)
   for(let j=0;j<9;j++)petal(body,x,y,-.134,.019,TAU*j/9,f===1?pearl:0xff8414)
   body.oval(x,y,-.139,.006,.006,.006,0xffbc15,M.thread,8,4)
  }
 }else if(i===2){
  b.beam([.087,.148,-.065],[.097,.168,-.017],.009,0xff6755,M.metal)
  b.beam([.087,.159,-.058],[.103,.176,-.024],.009,0xff9755,M.metal)
  for(const s of sides){
   const x=.136*s
   body.tube([x,.412,-.096],[x*.64,.436,-.071],.058,black,M.rubber,14)
   body.tube([x,.412,-.096],[x*1.13,.404,-.11],.044,print,M.metal,14)
   body.tube([x*1.12,.406,-.111],[x*1.21,.401,-.12],.039,belt,M.rubber,14)
   body.beam([x,.429,-.103],[x*.73,.524,.031],.031,belt,M.rubber)
  }
 }else if(i===3){
  for(const s of sides){
   const a=.04*s
   const line:V[]=[[-.031,.113,0],[-.026,.121,0],[.023,.121,.006],[.031,.115,.009],[.028,.093,.008],[.022,.087,.005],[-.021,.087,0],[-.029,.092,0],[-.031,.113,0]]
   rope(b,line.map(([x,y,z])=>[a+x*s,y,z-.108]),.0023,0x382d24,M.metal,7)
   b.beam([s*.067,.114,-.099],[s*.09,.097,.008],.0047,0x372d25,M.metal)
   body.beam([s*.129,.46,-.07],[s*.062,.196,-.142],.031,belt,M.textile,.014)
   body.beam([s*.132,.46,-.078],[s*.063,.196,-.154],.006,gold,M.textile)
  }
  b.beam([-.011,.109,-.108],[.011,.109,-.108],.004,0x382d24,M.metal)
  body.box(0,.185,-.143,.164,.086,.064,black,M.rubber)
  body.tube([.021,.187,-.16],[.021,.187,-.209],.035,0x737a85,M.metal,12)
  body.tube([.021,.187,-.21],[.021,.187,-.215],.027,0x193441,M.glass,12)
 }else if(i===4){
  body.tri([-.089,.47,-.086],[.092,.47,-.086],[0,.341,-.132],lining,M.textile)
  for(const s of sides)body.beam([.093*s,.471,-.087],[0,.338,-.132],.018,print,M.thread)
  body.box(.103,.274,-.103,.084,.057,.01,pearl,M.thread)
  body.box(.103,.285,-.109,.069,.012,.005,0x62618f,M.thread)
  for(const s of sides)b.oval(.093*s,.064,-.018,.006,.006,.006,0xc7dbec,M.metal,8,5)
 }else if(i===5){
  for(const s of sides)b.tube([s*.002,.055,-.096],[s*.029,.052,-.09],.00411,hair,M.hair,8,.001)
  body.beam([-.153,.454,-.089],[.167,.071,-.128],.057,0x402026,M.textile,.018)
  for(let n=0;n<3;n++)body.beam([-.163+n*.011,.454,-.104],[.154+n*.011,.071,-.142],.008,n===1?0xd45331:gold,M.thread)
 }
}
