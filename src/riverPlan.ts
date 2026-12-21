import {abs,at,clamp,smooth,type P,type Pose} from './math'

// The river bends below the streets beyond the two lock gates. The
// historic footbridges are street-level routes with an arched deck.
export const reed={x:-89.5,z:-200}
export const riverBlock=(p:P)=>p.x===-87.5&&p.z===-200
export const basin={west:-106,east:-73,north:-256,south:-144}
export const quayTop=.2175,deckSpan=24.08,riverLevel=-1.73
export const pierZ=-193
export const riverMark=128
export const pierHalf=3.97
export const bridges=[
 {z:-223,wide:3.273,lift:2.437,color:0xe54d30,title:'朱桥'},
 {z:-164,wide:3.912,lift:2.21,color:0x267f7b,title:'青桥'}
]
export const insideQuay=(p:P,extra=0)=>abs(p.x+87.5)<=77.44+extra&&abs(p.z+200)<=79.945+extra
export const byReed=(p:P)=>abs(p.x+87.5)<75&&abs(p.z+200)<77.74
export const overReed=(x:number,z:number)=>x>basin.west&&x<basin.east&&z>basin.north&&z<basin.south
export const onReedBridge=(x:number,z:number,r=0)=>abs(x-reed.x)<deckSpan+r&&bridges.some(b=>abs(z-b.z)<=b.wide+r)
export const onReedPier=(x:number,z:number,r=0)=>abs(z-pierZ)<pierHalf+r&&x> -110.43-r&&x< -102.826+r
export const reedWater=(x:number,z:number)=>overReed(x,z)&&!onReedBridge(x,z)&&!onReedPier(x,z)
export function bridgeY(i:number,x:number){
 const u=clamp((x-reed.x)/deckSpan,-1,1)
 return quayTop+bridges[i].lift*(1-u*u)**2
}
export function jettyY(x:number){
 return quayTop-smooth(-110.42,-105.382,x)*.967
}
export function riverFloor(p:P){
 if(onReedPier(p.x,p.z))return jettyY(p.x)
 if(abs(p.x-reed.x)<deckSpan)for(const [i,b] of bridges.entries())
  if(abs(p.z-b.z)<=b.wide+.07)return bridgeY(i,p.x)
 return quayTop
}
export const stairsQuay={x:-126.41,y:quayTop,z:-267.533,yaw:2.341}
export const ticketDesk={x:-108.94,z:pierZ,y:jettyY(-108.94),yaw:1.571}
export const riverClub={x:-119.814,z:-184.14,y:quayTop,yaw:-1.571}
export const glassHall={x:-89.5,z:-260.74,y:quayTop,yaw:0}
export const southView={x:-100.429,z:-139.57,y:quayTop,yaw:.2736}
export const riverCab={x:-40.386,y:quayTop,z:-134.611,yaw:.003}
export const photoWindow={x:-32.423,y:1.617,z:-251.198}
export const starPhoto={x:-36.486,y:quayTop,z:photoWindow.z,yaw:Math.PI*.5}
export const riverGates:Pose[]=[stairsQuay,southView,ticketDesk,riverClub,riverCab,starPhoto]
export const riverTitles=['克拉码头','潮门 · 水阶','南风河艇','不眠仓库','云灯街','星海照相']
export type Godown={
 x:number;z:number;w:number;d:number;h:number;bay:number;zone:number;place:number;face:number;
 front:number;sign:string;trade:string;tone:number;side:number
}
type Shop=[string,string,number]
const west:Shop[]=[
 ['金桔糖水','GOLDEN LIME',0xffae53],['船匠铺','RIVER WORKS',0xd77e71],['安南咖啡','AN NAM KOPI',0x8ccbd2],
 ['晴雨书房','THE ALMANAC',0xf0ad50],['水手裁缝','OLD SAILOR',0x83b8a3],
 ['花港茶室','PORT TEA',0xf9ac88],['回音电器','ECHO RADIO',0x80b9d6],['千层饼家','KUEH LAPIS',0xf4d284]
]
const east:Shop[]=[
 ['日出唱片','SUN UP',0xad463c],['河口冰室','MELT',0xeac784],['夜鸟','NIGHTJAR',0x187073],
 ['水巷饭庄','RED GINGER',0xc6583e],['芭蕉船','PLANTAIN',0x79b399],['云吞面','AH BEE',0xd29b5c],['蓝鹊画廊','BLUE MAGPIE',0x40678e],
 ['南洋影记','KAMERA',0xa94843],['桥畔锅庄','HOT POT',0xe79e63],['茶与酒','TEA & TONIC',0x388581]
]
const inner:Shop[]=[
 ['开花电台','BLOOM',0x376f73],['星海照相','STAR PHOTO',0xdf995d],['一七茶寮','TEA 17',0xa45540],
 ['老街五金','HARDWARE',0x417794],['梅山腊味','PLUM HILL',0xb44232],['雨棚下','DRY SEASON',0xa1956d],['青叶','TWO LEAVES',0x397064],
 ['香料码头','SPICE CO.',0xca6c4e],['烟火工场','NEON LAB',0x147b85],['闪光灯','FLASH',0xb8424c]
]
export const godowns:Godown[]=[]
const run=(zone:number,x:number,w:number,z0:number,z1:number,start:number,n:number)=>{
 const data=[west,east,inner][zone],step=(z1-z0)/n
 for(let i=0;i<n;i++){
  const place=start+i,[sign,trade,tone]=data[place],side=zone===1?-1:1
  const h=(zone===0?[11.45,11.45,11.45,14.84,14.84,11.264,11.264,11.264]:
   zone===1?[12.25,12.25,12.25,11.83,11.83,11.83,11.83,10.92,10.92,10.92]:
    [14.48,14.48,14.48,11.672,11.672,11.672,11.672,13.849,13.849,13.849])[place]
  godowns.push({x,z:z0+step*(i+.5),w,d:step-.024,h,place,zone,side,face:side*Math.PI*.5,
   bay:godowns.length,front:x+side*w*.5,sign,trade,tone})
 }
}
run(0,-134.572,26.744,-260.3,-230.3,0,3)
run(0,-134.572,26.744,-216.2,-200.2,3,2)
run(0,-134.572,26.744,-156.4,-128.2,5,3)
for(const zone of [1,2]){
 const x=zone===1?-55.488:-24.72,w=zone===1?15.1:14.621
 run(zone,x,w,-266.2,-230.61,0,3)
 run(zone,x,w,-215.6,-171.87,3,4)
 run(zone,x,w,-156.25,-127.23,7,3)
}
export const tavern={x:-134.6,z:-184.14,w:26.74,d:27.58}
export const mansion={x:reed.x,z:-267.351,w:40.423,d:13.116}
export const deskSpot={x:-109.785,z:-200.465}
export const tables:P[]=[]
for(const z of [-247.323,-236.698,-208.44,-152.33])tables.push(at(-113.884,z))
for(const z of [-249.356,-239.012,-208.23,-199.219,-183.742,-175.38,-149.252])tables.push(at(-68.162,z))
export const umbrellas=[-252.432,-235.36,-217.13,-198.078,-179.064,-160.395,-141.823]
export const tents=umbrellas.map((z,i)=>({x:i%2?-45.172:-34.76,z}))
export const boatPoles=[-253.7,-239.4,-229,-216.8,-206.11,-180.21,-169.96,-157.16,-148.81]
export const planters=[
 [-118.011,-260.692],[-118.189,-230.811],[-118.243,-212.532],[-118.016,-201.336],
 [-118.042,-174.828],[-118.91,-154.009],[-118.496,-129.228],[-112.559,-256.072],[-113.273,-143.037],
 [-67.31,-255.823],[-67.211,-233.447],[-67.583,-213.876],[-67.006,-174.173],[-67.146,-154.071],
 [-45.871,-245.688],[-34.42,-238.679],[-45.893,-213.951],[-35.149,-207.042],[-45.722,-173.417],
 [-34.432,-169.481],[-45.660,-151.622],[-34.995,-133.519]
]
export const terrace=[-247.94,-209.92,-194.423,-178.51,-149.821]

// The nightclub's coordinate origin is at the centre of the former
// warehouse. U heads south along the quay and D heads inland, due west.
export const inHouse=(p:P,r=0)=>abs(p.x-tavern.x)<=tavern.w*.5+r&&abs(p.z-tavern.z)<=tavern.d*.5+r
export const atHouse=(u:number,d:number)=>at(tavern.x-d,tavern.z+u)
export const clubFacing=Math.PI*.5
export const deckHost={...atHouse(.037,8.641),yaw:clubFacing,y:1.072}
export const clubNeedle={...atHouse(-9.313,-9.271),yaw:clubFacing,y:quayTop}
export const clubFloor=(p:P)=>abs(p.z-tavern.z)<6.757&&abs(p.x-tavern.x)<6.231
export const clubDance={...atHouse(-.21,-2.519),yaw:-clubFacing,y:quayTop}
export const clubBar={...atHouse(7.983,2.73),yaw:Math.PI,y:quayTop}
export const clubCorner={...atHouse(-6.886,-1.736),yaw:.068,y:quayTop}
export const clubDeck={...atHouse(0,5.919),yaw:-clubFacing,y:quayTop}
export const tablePods=[-6.668,-1.197,4.274]
export const boothU=-10.781
export const anchorSeats=[[-10.38,8.895],[10.38,8.895],[10.911,-8.845]]
function houseFurniture(add:Solid){
 const vol=(u:number,d:number,w:number,len:number,h:number,clearance?:number)=>add(tavern.x-d,tavern.z+u,len,w,h,clearance)
 vol(0,10.151,15.12,5.425,1.062)
 vol(0,7.656,5.995,1.442,2.237)
 for(const s of [-1,1]){
  vol(s*6.237,7.382,1.962,1.623,4.182)
  vol(s*4.732,-12.384,.798,.786,5.981)
  vol(s*3.383,-14.98,.487,.458,1.466)
 }
 vol(9.911,1.394,1.327,11.576,1.468)
 vol(12.31,1.477,1.214,10.427,4.263)
 for(const d of tablePods){
  vol(boothU,d,1.511,3.761,1.502)
  vol(boothU+2.37,d,1.526,2.182,1.083)
 }
 vol(-9.313,-10.702,7.641,1.195,1.284)
 for(const [u,d] of anchorSeats)vol(u,d,2.631,2.743,1.412)
}

type Solid=(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void
export function riverSolids(add:Solid){
 houseFurniture(add)
 add(photoWindow.x+.19,photoWindow.z,.471,3.958,3.06)
 for(const q of godowns){
  add(q.x,q.z,q.w,q.d,q.h+2.12)
  const turn=q.zone===1?1:-1
  add(q.front-1.158*turn,q.z,2.35,q.d,q.h,4.117)
  if(q.zone===0)for(const s of [-1,1])add(q.front+2.206,q.z+s*(q.d*.5-.284),.394,.371,4.22)
 }
 add(mansion.x,mansion.z,mansion.w,mansion.d,14.977)
 for(const x of [-16.91,-12.352,12.352,16.91])add(reed.x+x,-259.8,.544,.519,5.383)
 add(tavern.x,tavern.z,tavern.w,tavern.d,15.711,6.37)
 add(tavern.x-tavern.w*.5+.36,tavern.z,.737,tavern.d,7.16)
 for(const k of [-1,1]){
  add(tavern.x,tavern.z+k*(tavern.d*.5-.32),tavern.w,.662,7.9)
  const dz=tavern.d*.5-2.651
  add(tavern.x+tavern.w*.5-.34,tavern.z+k*(2.651+dz*.5),.683,dz,7.9)
 }
 for(const p of tents)add(p.x,p.z,.75,.75,11.61)
 for(const [x,z] of [[-40.5,-267.407],[-39.54,-126.458]])for(const s of [-1,1])add(x+s*6.298,z,.324,.324,6.299)
 for(const p of tables)add(p.x,p.z,2.433,2.433,1.42)
 for(const [x,z] of planters)add(x,z,1.054,1.054,1.178)
 for(const z of boatPoles)for(const x of [basin.west-.356,basin.east+.356])add(x,z,.363,.363,4.96)
 for(const s of [-1,1]){
  const x=reed.x+s*16.575
  let z=basin.north
  for(const [at,r] of [[bridges[0].z,bridges[0].wide],[pierZ,s<0?pierHalf:-1],[bridges[1].z,bridges[1].wide]]){
   if(r<0)continue
   const d=at-r-z
   add(x,z+d*.5,.326,d+.247,1.45)
   z=at+r
  }
  add(x,(z+basin.south)*.5,.326,basin.south-z+.189,1.45)
  add(reed.x,reed.z+s*56.142,33.353,.356,1.41)
  for(const b of bridges)add(reed.x,b.z+s*(b.wide-.091),deckSpan*2,.312,b.lift+quayTop+1.32)
  add(-106.659,pierZ+s*(pierHalf-.061),7.486,.258,1.66)
 }
 add(-102.919,pierZ,.311,pierHalf*2.017,.57)
 // The dock is reached from the west bank only.
 for(const s of [-1,1]){
  add(deskSpot.x+s*.941,deskSpot.z,.288,3.282,3.416)
  add(deskSpot.x,deskSpot.z+s*1.47,1.901,.339,3.416)
 }
 add(deskSpot.x,deskSpot.z,2.113,3.257,3.478,2.926)
}
