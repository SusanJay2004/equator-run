// Centre and long axis measured from each named OSM way. Use the
// original coaching layout within one playing surface per site.
export const courts=[
 {id:'shuttle',way:1475588560,x:-2490.47,y:3.404,z:-16451.58,angle:0.7081431,name:'义顺环路',mark:'YISHUN'},
 {id:'delta',way:621755873,x:-2872.23,y:6.935,z:119.19,angle:0.2976534,name:'立达路下段',mark:'DELTA'},
 {id:'marine',way:264759258,x:6299.41,y:0.048,z:-1847.77,angle:-0.6243778,name:'马林通道',mark:'MARINE'}
]

// Measured OSM centre, long side and elevation under the highest corner.
// The colours, roof lights and murals are a 2070 interpretation.
export const basketGrounds=[
 {id:'court=1',osm:1025757591,title:'大巴窑 · 雨树场',en:'TOA PAYOH',x:-436.17,z:-5848.4,y:6.532,yaw:3.14016},
 {id:'court=2',osm:736557958,title:'宏茂桥 · 天轨场',en:'ANG MO KIO',x:-599.83,z:-9971.59,y:7.354,yaw:3.01394},
 {id:'court=3',osm:804950450,title:'马林百列 · 海风场',en:'MARINE PARADE',x:6545.53,z:-1984.02,y:.028,yaw:2.84414}
]
export const hoopDoors=basketGrounds.map(v=>({
 ...v,y:v.y+.18,tilt:.08,mode:'foot' as const,group:'生活',icon:'gamepad'
}))
export function hoopAt({x,y,z}:{x:number;y:number;z:number}){
 for(const p of basketGrounds){
  const dx=x-p.x,dz=z-p.z
  if(Math.abs(dx)>22||Math.abs(dz)>22||Math.abs(y-p.y)>.96)continue
  if(Math.abs(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))<8.51&&Math.abs(dx*Math.sin(p.yaw)-dz*Math.cos(p.yaw))<15.89)
   return hoopDoors.find(v=>v.id===p.id)
 }
}
