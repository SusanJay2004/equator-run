import {Batch,S} from './geometry'
import {GROUND,SMALL,FINE} from './render'
import {koonZ,Precinct} from './katong'
import {alleyX} from './eastLots'
import {plaqueUV} from './eastIndex'
import {waterfrontPark} from './eastCoastPark'
import {easternParks} from './easternParks'
import {pavementGardens} from './eastGardens'
import {cityEstate,install,works} from './estates'
import {buildArcade} from './eastArcade'
import {peonyHouse} from './peonyHouse'
import {nightMarket} from './malamHall'
import {coralClub} from './coralClub'
import {openPavilion} from './lodge'
import {racketCourts} from './racketCourts'
import {pandanWorkshop} from './pandanWorkshop'
import {pearlStage} from './pearlStage'
import {cinema} from './rivoliHall'
import {town} from './townPlan'
import {porcelainRow} from './porcelainRow'
import type {StreetBuilder} from './roads'
import type {World} from './world'

const kerb=0xb1ada0,white=0xfff9db,amber=0xffc227,metal=0x454a48
function tarmac(b:Batch,x:number,z:number,w:number,d:number,yaw=0){
 b.tile(x,.023,z,w,d,0x414852,S.road,yaw,[10-w*.5,0,10+w*.5,d])
}
function koon(sc:StreetBuilder,p:Precinct,b:Batch){
 const fine=new Batch(),fixtures=new Batch(),mark=new Batch()
 const mid=alleyX,zone=koonZ
 tarmac(b,mid,zone,9.06,p.w,Math.PI*.5)
 for(const i of [-1,1]){
  const l=i<0?p.l:mid+3.41,r=i<0?mid-3.41:p.r
  const x=(l+r)*.5,w=r-l
  const z0=i<0?p.t:zone+4.53,z1=i<0?zone-4.53:p.b
  const h=z1-z0,z=(z0+z1)*.5
  tarmac(b,mid,z,6.82,h)
  for(const j of [-1,1]){
   const curb=zone+j*4.66,drain=curb+j*.385
   b.box(x,.029,zone+j*(4.53+h*.5),w,.218,h,0xccc5b4,S.concrete,0,false)
   b.box(x,.092,curb,w,.164,.269,kerb,S.curb)
   b.box(mid+j*3.54,.091,z,.27,.16,h,kerb,S.curb)
   mark.tile(x,.044,zone+j*4.197,w-.54,.104,amber,S.mark)
   mark.tile(x,.044,zone+j*3.973,w-.54,.104,amber,S.mark)
   mark.tile(mid+j*3.08,.044,z,.11,h-.72,amber,S.mark)
   // A narrow channel with cast iron grates and gaps beneath the kerb.
   mark.tile(x,.149,drain,w,.473,0x484c47,S.grate,Math.PI*.5,[0,0,1.6,w*1.68])
   mark.tile(x,.152,drain+j*.212,w,.043,metal)
   for(let t=l+.321;t<r;t+=1.326)mark.tile(t,.156,drain,.039,.464,0x62685f)
   for(let t=l+1.731;t<r;t+=5.16){
    fine.panel(t,.099,curb-j*.14,.519,.088,j<0?Math.PI:0,0x161923,0)
    fine.tile(t-.851,.18,curb,.029,.271,0x514a41)
   }
   for(const u of [l+.42,r-.42]){
    fixtures.cyl(u,.759,curb+j*.842,.074,1.242,metal,0,8)
    fixtures.cyl(u,1.214,curb+j*.842,.077,.094,white,S.mark,8)
   }
  }
  for(let t=l+3;t<r-1.3;t+=5.8)mark.tile(t,.043,zone,2.11,.116,white,S.mark)
  for(const x0 of [l+1.18,r-1.18]){
   const s=x0<x?1:-1
   mark.tile(x0,.047,zone-s*2.02,.32,3.884,white,S.mark)
  }
  mark.tile(mid+i*1.534,.041,zone+i*5.582,2.91,.28,white,S.mark)
  for(const t of [l+14.12,r-9.145]){
   mark.tile(t,.044,zone-i*2.772,.923,.855,0x514f46,S.grate)
   for(const s of [-1,1])mark.tile(t+s*.452,.046,zone-i*2.772,.044,.875,0x8f8877)
  }
  const sx=x+39.897*i,sz=zone-i*5.94
  fixtures.cyl(sx,1.643,sz,.069,3.08,metal,0,9)
  fixtures.box(sx,2.877,sz,2.359,.632,.119,0x455852)
  for(const f of [-1,1])fixtures.panel(sx,2.877,sz+.063*f,2.332,.625,f<0?0:Math.PI,0xb50000,S.streetSign,plaqueUV(12))
  for(let k=0;k<3;k++){
   const sx=l+10.68+28.95*k,sz=zone-i*5.936
   fixtures.cyl(sx,3.951,sz,.112,7.731,0x4b585c,0,9,.071)
   fixtures.cyl(sx,.583,sz,.179,.889,metal,0,9,.148)
   fixtures.tube([sx,7.129,sz],[sx,8.104,sz+i*1.637],.057,metal,0,7)
   fixtures.tube([sx,8.104,sz+i*1.637],[sx,8.164,sz+i*3.02],.052,metal,0,7)
   fixtures.box(sx,8.162,sz+i*2.843,.416,.126,1.36,0x414b4c)
   fixtures.box(sx,8.072,sz+i*2.843,.369,.069,1.237,0xffdfa7,S.lamp)
   sc.glow({x:sx,z:sz+i*2.36},13.72,0xffd595,.762)
  }
 }
 sc.attach(mark,GROUND,378,p.x,p.z)
 sc.attach(fixtures,SMALL,367,p.x,p.z)
 sc.attach(fine,FINE,194,p.x,p.z)
 porcelainRow(sc)
 pavementGardens(sc)
}
export function buildEasternQuarter(world:World,p:Precinct,sc:StreetBuilder){
 const b=new Batch()
 if(p.n===9)koon(sc,p,b)
 else b.box(p.x,.031,p.z,p.w,.214,p.d,0xc8c2ad,S.concrete,0,false)
 const plan=town[p.n],t=works()
 cityEstate(plan,sc,t)
 easternParks(t,sc,p.n)
 if(p.n===5)pearlStage(t,sc)
 if(p.n===8)cinema(t,sc)
 if(p.n===10)peonyHouse(sc,t)
 if(p.n===4)nightMarket(sc,t)
 if(p.n===15)coralClub(t,sc)
 if(p.n===16||p.n===19)openPavilion(t,p.n,sc)
 if(p.n===12)pandanWorkshop(t,sc)
 if(p.n===2||p.n===10||p.n===19)racketCourts(t,p.n,sc)
 if(p.n>=16)waterfrontPark(p.n,sc)
 for(const s of plan.strips)buildArcade(sc,t,s)
 for(const f of plan.squares)b.tile(f.x,.163,f.z,f.w,f.d,f.park?0x65924d:0x766f64,f.park?S.grass:S.cobbles)
 install(t,sc,p.x,p.z)
 sc.attach(b,GROUND,1080,p.x,p.z)
}
