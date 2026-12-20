import {Batch} from './geometry'
import {TAU} from './math'
import {Variant,material as M,petal,gold,lining,belt,white,shell,skin,piping,black,pearl,sides,tailor,rope,print,trouser,shoe} from './seams'

function neck(b:Batch,q:Variant,n:number){
 const {top,level,femme}=q
 b.cyl(0,.49,0,femme?.055:.061,.159,skin,M.face,n,femme?.046:.052)
 if(top===2||top===7){
  const coat=top===7||q.design>=24?lining:skin
  b.quad([-.079,.476,-.087],[.079,.476,-.087],[.057,.393,-.128],[-.057,.393,-.128],coat,M.textile)
  b.tri([-.057,.393,-.128],[.057,.393,-.128],[0,top===7?.253:.348,-.139],coat,M.textile)
  if(!level)return
  for(const s of sides){
   b.quad([0,.415,-.124],[.065*s,.497,-.063],[s*.113,.448,-.096],[s*.053,.367,-.135],lining,M.textile)
   if(top===7){
    b.quad([.076*s,.484,-.085],[.153*s,.432,-.09],[.116*s,.394,-.113],[.062*s,.376,-.134],print,M.thread)
    b.quad([.142*s,.397,-.115],[.066*s,.29,-.135],[.026*s,.31,-.141],[.061*s,.41,-.125],print,M.thread)
    b.quad([.066*s,.29,-.135],[.006*s,.173,-.128],[0,.243,-.137],[.026*s,.31,-.141],print,M.thread)
    b.beam([.066*s,.288,-.136],[.138*s,.393,-.117],.003,piping,M.textile)
    b.beam([.006*s,.174,-.129],[.067*s,.289,-.136],.003,piping,M.textile)
    b.box(s*.076,.116,-.104,.091,.014,.012,belt,M.thread)
    for(let j=0;j<2;j++)b.oval(.026*s,.096+j*.067,-.119,.008,.008,.007,gold,M.metal,7,4)
   }
  }
  b.cyl(0,.479,0,.083,.036,lining,M.textile,n,.064)
  if(!femme&&top===7){
   b.box(0,.323,-.137,.029,.162,.012,piping,M.textile)
   b.tube([0,.423,-.119],[0,.392,-.134],.021,piping,M.textile,6,.014)
  }
 }else{
  const high=top===0||top===6||top===3
  b.cyl(0,.477,0,.105,high?.078:.036,top===1?lining:shell,M.thread,n,.083)
  if(level&&high)b.cyl(0,.506,0,.089,.011,piping,M.thread,n,.086)
 }
 if(top===3){
  b.oval(0,.411,.112,.19,.125,.106,shell,M.textile,n,6)
  if(level){
   b.oval(0,.494,.114,.136,.069,.079,lining,M.textile,n,6)
   for(const s of sides){
    b.beam([s*.066,.467,-.09],[s*.05,.312,-.137],.008,white,M.rubber)
    b.box(s*.05,.31,-.138,.012,.032,.008,gold,M.metal)
   }
  }
 }
}
function emblem(b:Batch,q:Variant){
 const {top}=q
 if(top===0){
  b.oval(0,.326,.128,.097,.097,.009,lining,M.thread,22,6)
  b.oval(0,.326,.137,.082,.082,.006,piping,M.thread,20,6)
  for(let k=0;k<4;k++)b.box(0,.321-k*.021,.144,.166-k*.017,.009,.003,shell,M.thread)
  for(const s of sides){
   b.beam([s*.122,.381,.099],[s*.094,.45,.084],.012,piping,M.thread)
   b.beam([s*.105,.445,.085],[s*.025,.451,.092],.012,piping,M.thread)
   b.beam([s*.026,.187,.133],[s*.094,.19,.105],.008,lining,M.thread)
  }
  for(let k=-2;k<=2;k++)b.box(k*.016,.422,.117,.007,.016,.008,pearl,M.thread)
  b.beam([-.124,.465,.093],[.034,.131,.139],.024,belt,M.textile,.011)
  b.beam([.034,.133,.139],[.154,.127,.071],.021,belt,M.textile)
  b.box(.081,.143,.138,.143,.079,.054,belt,M.rubber)
  b.box(.069,.156,.166,.108,.009,.007,piping,M.thread)
  b.box(.11,.144,.168,.021,.029,.009,gold,M.metal)
 }else if(top===4){
  for(let i=0;i<2;i++){
   const x=i?.044:-.044
   b.box(x,.367,.124,.023,.106,.012,lining,M.thread)
   b.box(x,.334,.131,.049,.015,.009,piping,M.thread)
   b.box(x-.014,.406,.123,.028,.017,.01,lining,M.thread)
  }
  for(const s of sides)b.beam([s*.154,.429,.075],[s*.103,.237,.111],.024,print,M.thread)
 }
 if(top===2||top===6){
  for(const side of sides)for(let j=0;j<(top===6?2:6);j++){
   const x=side*(.044+.036*(j%2)),y=.132+(j%3)*.063+.068*(j>2?1:0)
   const z=x*side>.05?-.109:-.122
   for(let i=0;i<5;i++)petal(b,x,y,z,.021,i*TAU/5,j%2?print:piping)
   b.cyl(x,y,z-.001,.0032,.007,gold,M.metal,6)
  }
 }
}
function shirt(b:Batch,q:Variant,n:number){
 const {femme,player,level,top}=q,coat=top===7||top===5
 const waist=femme?.129:.151,shoulder=femme?.182:.205
 const scale=top===3?.02:0
 tailor(b,[[-.08,.111,.072,.015],[-.052,.162,.101,.008],[.014,.169,.118,.007],[.083,.157,.112]],trouser,M.textile,n,true)
 if(level){
  tailor(b,[
   [coat?-.092:top===2||top===6?-.055:.046,coat?.194:top===2||top===6?.18:.171,coat?.151:.133,0,0,.826],
   [.091,.15+scale,.115,0,0,.91],[.145,waist+scale,.107+scale],
   [.219,waist+.01+scale,.115+scale],[.311,waist+.023+scale,.122+scale,-.006],
   [.397,shoulder+scale,.116,-.003],[.435,shoulder+scale,.102],
   [.473,.123,.088],[.484,.056,.064]
  ],shell,M.textile,n,true)
 }else{
  b.cyl(0,.237,0,.151,.389,shell,M.textile,n,.181)
  b.oval(0,.423,0,.208,.077,.129,shell,M.textile,n,4)
 }
 neck(b,q,n)
 if(top===5)b.cyl(0,-.068,0,.195,.361,shell,M.textile,n,.166)
 if(top===3||top===0){
  b.cyl(0,.062,0,.166,.065,belt,M.textile,n,.171)
  b.cyl(0,.083,0,.171,.012,piping,M.thread,n)
 }
 if(!level)return
 if(top===0||top===3||top===6){
  const z=top===3?-.019:0
  rope(b,[[0,.089,-.133+z],[0,.19,-.118+z],[0,.307,-.137+z],[0,.393,-.128+z],[0,.478,-.106+z]],.006,belt,M.rubber)
  if(top!==6)b.box(0,.389,-.141+z,.014,.04,.015,gold,M.metal)
  for(const s of sides){
   b.beam([.062*s,.174,-.107+z],[s*.119,.231,-.08+z],.012,belt,M.textile)
   b.beam([s*.128,.45,-.065],[s*.166,.412,-.046],.012,piping,M.thread)
  }
 }
 if(top===2||top===5||top===6)for(let i=0;i<4;i++){
  const y=.124+i*.053
  b.oval(0,y,-.112-(i===3?.011:0),.007,.007,.007,gold,M.metal,6,4)
  if(top===6)b.tube([-.032,y,-.119],[.032,y,-.119],.005,piping,M.thread,5)
 }
 if(top===1||top===4){
  b.box(-.069,.356,-.115,.073,.036,.008,lining,M.thread)
  b.box(-.067,.356,-.12,.045,.014,.008,print,M.thread)
 }
 if(player||level===2)emblem(b,q)
}
function satchel(b:Batch,q:Variant,n:number){
 if(q.player||q.fight)return
 const pack=q.design===1||q.design===2||q.design===6||q.design===8||q.design===11||q.design===12||q.design===15
 if(pack){
  const c=q.design%3===2?trouser:lining
  b.box(0,.26,.159,.255,.298,.147,c,M.textile)
  b.oval(0,.388,.162,.13,.083,.071,c,M.textile,n,4)
  if(!q.level)return
  b.box(0,.198,.231,.213,.135,.064,belt,M.textile)
  b.box(0,.215,.265,.155,.007,.006,piping,M.thread)
  b.box(0,.339,.241,.068,.035,.012,piping,M.thread)
  for(const s of sides){
   b.beam([s*.127,.421,.145],[s*.127,.462,-.076],.039,belt,M.rubber)
   b.beam([s*.127,.46,-.074],[s*.115,.262,-.106],.036,belt,M.rubber)
   b.beam([s*.115,.263,-.106],[s*.156,.151,.021],.032,belt,M.rubber)
   b.box(.134*s,.206,.178,.021,.095,.093,belt,M.textile)
  }
 }else if(q.design%3===1){
  b.box(.132,.127,.093,.15,.126,.097,trouser,M.textile)
  b.beam([-.144,.454,.063],[.121,.14,.111],.032,trouser,M.textile,.02)
  b.beam([-.144,.454,-.09],[.121,.14,-.087],.032,trouser,M.textile,.017)
 }
}
function arm(q:Variant,s:number,n:number){
 const {top,femme,player,level}=q
 const short=top===1||top===2||top===4
 const upper=top===4?skin:top===0?lining:shell
 const c=short?skin:shell,w=femme?.059:.072
 const a=new Batch(),b=new Batch()
 tailor(a,[[-.117,w+.003,.069],[-.041,w+.01,.084],[.008,w+.008,.081,0,-.006*s],[.041,w-.004,.063,0,-.019*s],[.057,w-.018,.038,0,-.037*s],[.068,.022,.01,0,-.048*s]],upper,top===4?M.face:M.textile,n,true)
 if(short){
  a.tube([0,-.069,0],[0,-.276,0],w+.002,skin,M.face,n,.043)
  if(top!==4){
   a.cyl(0,-.088,0,w+.009,.105,shell,M.textile,n,w+.012)
   if(level)a.cyl(0,-.128,0,w+.011,.016,piping,M.thread,n,w+.011)
  }
 }else{
  a.tube([0,-.072,0],[0,-.282,0],w+.006,upper,M.textile,n,w-.006)
  if(level){
   a.cyl(0,-.217,0,w-.002,.053,upper,M.textile,n,w+.003)
   a.cyl(0,-.139,0,w+.005,.014,piping,M.thread,n)
   if(top===0){
    a.cyl(0,-.161,0,w+.004,.021,shell,M.thread,n)
    a.box(s*(w-.001),-.066,-.004,.009,.05,.072,shell,M.thread)
    a.box(s*(w+.005),-.068,-.004,.006,.018,.048,piping,M.thread)
   }
  }
 }
 b.tube([0,.014,0],[0,-.233,0],w-(short?.016:.004),c,short?M.face:M.textile,n,w-(short?.033:.019))
 b.oval(0,-.002,0,w-(short?.014:.003),w-.006,w-(short?.014:.004),c,short?M.face:M.textile,n,5)
 if(level){
  b.cyl(0,-.219,0,w-.011,.042,q.player||!short?belt:c,short&&!q.player?M.face:M.textile,n)
  if(!short||q.player)b.cyl(0,-.206,0,w-.01,.012,piping,M.thread,n)
  if(s===-1&&q.player)b.box(-.054,-.212,.005,.021,.047,.061,black,M.glass)
 }
 const gloves=q.player&&top===0||q.fight
 const glove=gloves?belt:skin
 if(q.fight){
  b.oval(0,-.286,-.009,.071,.088,.074,shell,M.rubber,n,6)
  b.oval(-.048*s,-.27,-.044,.042,.053,.046,lining,M.rubber,n,4)
 }else{
  b.oval(0,-.281,0,.032,.077,.046,glove,gloves?M.rubber:M.face,n,level?6:3)
  if(level)b.tube([0,-.26,-.028],[-.033*s,-.317,-.044],.017,glove,gloves?M.rubber:M.face,7,.01)
  if(player)for(let i=0;i<4;i++){
   const z=-.027+i*.019
   b.tube([0,-.305,z],[-.012*s,-.367+.003*i,z+.002],.012,skin,M.face,6,.009)
   b.tube([-.012*s,-.367+.003*i,z+.002],[-.022*s,-.376+.004*i,z+.007],.009,skin,M.face,6,.007)
  }
 }
 return [a,b]
}
function legs(q:Variant,s:number,n:number){
 const {femme,player,level,top}=q
 const a=new Batch(),b=new Batch()
 const loose=top===2||top===7,short=top===4&&q.design===6&&!player
 const radius=femme?.081:.089
 if(level){
  tailor(a,[
   [-.406,.059,.063,.003],[-.359,.061,.062,-.004],[-.321,.062,.07,.006],[-.232,.071,.083,.004],
   [-.124,radius,.093,.011],[-.032,radius+.008,.111,.008],[.021,radius,.099,.003]
  ],trouser,M.textile,n,true)
  if(top===0||top===4||top===3){
   a.beam([s*.092,-.062,.009],[s*.066,-.344,.002],.01,print,M.thread,.012)
   if(top===0){
    a.box(s*.079,-.173,.016,.033,.123,.116,trouser,M.welt)
    a.box(s*.091,-.121,.017,.029,.034,.129,belt,M.thread)
    a.box(s*.11,-.126,.017,.006,.009,.064,piping,M.thread)
   }
  }
 }else a.tube([0,.019,0],[0,-.414,.001],radius,trouser,M.textile,n,.062)
 const c=short?skin:trouser,r=loose?.067:.047
 b.oval(0,-.004,0,.064,.058,.063,c,short?M.face:M.textile,n,4)
 b.tube([0,.023,0],[0,-.131,.016],.064,c,short?M.face:M.textile,n,.068)
 b.tube([0,-.124,.016],[0,-.369,0],.068,c,short?M.face:M.textile,n,r)
 if(level){
  b.cyl(0,-.32,0,r+.008,.054,short?white:c,M.textile,n,r+.004)
  if(top===4||top===0)b.cyl(0,-.336,0,r+.008,.012,piping,M.thread,n)
 }
 // Shoes have their own ankle transforms, so a planted sole can stay flat
 // while the knee is extending and the next stride is swinging forward.
 const foot=new Batch()
 if(level){
  tailor(foot,[
   [-.103,.061,.136,-.059,0,.752],[-.072,.066,.14,-.057,0,.724],[-.052,.063,.132,-.056,0,.844],
   [-.019,.057,.073,-.017],[.027,.054,.059,0]
  ],shoe,M.rubber,n,true)
  tailor(foot,[[-.117,.062,.14,-.061,0,.73],[-.094,.065,.14,-.059,0,.731]],top===7?black:pearl,M.rubber,n,true)
  foot.box(0,-.061,.077,.071,.027,.014,piping,M.rubber)
  if(player){
   for(let j=0;j<4;j++)foot.tube([-.043,-.021-j*.008,-.079-.019*j],[.043,-.021-j*.008,-.079-.019*j],.004,white,M.thread,5)
   foot.beam([s*.061,-.042,.011],[s*.061,-.079,-.111],.016,shell,M.thread)
   foot.beam([s*.061,-.078,-.112],[s*.064,-.047,-.075],.015,piping,M.thread)
  }
 }else foot.oval(0,-.074,-.06,.062,.059,.128,shoe,M.rubber,6,3)
 return [a,b,foot]
}
export function tailoring(q:Variant){
 const n=q.level===0?5:q.level===1?6:q.player?14:9
 const body=new Batch()
 shirt(body,q,n)
 satchel(body,q,n)
 return {body,legs:sides.map(s=>legs(q,s,n)),arms:sides.map(s=>arm(q,s,n))}
}
