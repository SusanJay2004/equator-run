/** Outward-rounded centimetre bounds measured in the skeletal bind pose,
 * in UE space (north, east, height). Includes spoilers, mirrors and ladders. */
export const hulls=[
 [-242,-117,-1,252,117,127],[-249,-115,-1,249,115,178],
 [-217,-105,-1,217,105,146],[-245,-117,-1,256,117,128],
 [-244,-109,-1,244,109,136],[-246,-110,-1,246,110,159],
 [-246,-110,-1,246,110,156],[-290,-122,-1,290,122,225],
 [-605,-163,0,616,163,437],[-107,-49,-1,107,49,127],
 [-100,-97,-1,99,82,132],[-80,-23,-1,95,23,99],
 [-247,-117,-1,243,117,138],[-505,-159,-7,527,159,460],
]

/** Intersect the side planes of an asymmetric perspective frustum. Keeping
 * the projected silhouette in the product area prevents a long nose from
 * running off screen as the turntable passes the three-quarter view. */
export function fitCoach(id:number,ratio:number,az:number,pitch:number,scale:number,detail:boolean,door:boolean){
 const b=hulls[id]
 const yaw=az+Math.PI,c=Math.cos(yaw),s=Math.sin(yaw),h=Math.cos(pitch),v=Math.sin(pitch)
 const vertices=[]
 const widening=door&&id!==9&&id!==10&&id!==11?.862:0
 for(let k=0;k<8;k++){
  const a=b[k&1?3:0]/100,t=b[k&2?4:1]/100+(k&2?widening:-widening),e=b[k&4?5:2]/100
  const f=c*a+s*t
  vertices.push({d:h*f-v*e,r:-s*a+c*t,u:v*f+h*e})
 }
 let fov=33, x=0,y=0,z=0
 for(;;){
  const th=Math.tan(fov*Math.PI/360)
  const l=-.328*th*ratio,r=.937*th*ratio,bottom=-.609*th,top=.762*th
  let minx=999,minz=999,maxx=-999,maxz=-999
  for(const p of vertices){
   minx=Math.min(minx,p.r-l*p.d); maxx=Math.max(maxx,p.r-r*p.d)
   minz=Math.min(minz,p.u-bottom*p.d); maxz=Math.max(maxz,p.u-top*p.d)
  }
  const distance=Math.max((maxx-minx)/(r-l),(maxz-minz)/(top-bottom))
  const depth=distance*scale
  const shift=(minx+maxx-(l+r)*depth)*.5
  const height=(minz+maxz-(bottom+top)*depth)*.5
  const forward=-h*depth+v*height
  x=c*forward-s*shift;y=s*forward+c*shift;z=Math.max(.177,v*depth+h*height)
  if((Math.hypot(x,y)<17.43&&z<10.25)||fov>=83)break
  fov+=2
 }
 return {x,y,z,yaw,fov:fov*(detail?.697:1)}
}

// Seat the first-person body mask on its own camera. An observer may
// change the outgoing lens without changing the player's view preset.
export function eyeMounted(lens:ArrayLike<number>,p:{x:number;y:number;z:number}){
 return Math.abs(lens[0]+100*p.z)<.5&&Math.abs(lens[1]-100*p.x)<.5&&Math.abs(lens[2]-100*p.y)<.5
}
