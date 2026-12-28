// Static validation runs once when baking the island. All measurements
// below use metres in survey coordinates, never screen-space pixels.
const count=4096,half=count>>1,step=16,reach=.83
const cell=(x:number)=>Math.floor(x/step)+half
const sq=(x:number)=>x*x
function edge(x:number,z:number,r:number,lo:number,hi:number,ax:number,ay:number,az:number,bx:number,by:number,bz:number){
 if(Math.min(ay,by)>hi||Math.max(ay,by)<lo)return false
 const dx=bx-ax,dy=by-ay,dz=bz-az
 let t=0,u=1
 if(dy>0){t=Math.max(0,(lo-ay)/dy);u=Math.min(1,(hi-ay)/dy)}
 else if(dy<0){t=Math.max(0,(hi-ay)/dy);u=Math.min(1,(lo-ay)/dy)}
 const along=(dx*(x-ax)+dz*(z-az))/(dx*dx+dz*dz||1)
 const v=Math.max(t,Math.min(u,along))
 return sq(x-ax-dx*v)+sq(z-az-dz*v)<r*r
}

export class BoleIndex{
 private heads=new Uint32Array(count*count)
 private next:Uint32Array
 private data:Float32Array
 readonly cause:Uint8Array
 planted=0
 removed=0
 constructor(n:number){
  this.next=new Uint32Array(n+1)
  this.data=new Float32Array((n+1)*5)
  this.cause=new Uint8Array(n+1)
 }
 add(x:number,y:number,z:number,s:number,kind:number){
  const ix=cell(x),iz=cell(z),key=ix+count*iz
  const cursor=++this.planted
  if(ix<0||ix>=count||iz<0||iz>=count||cursor>=this.next.length||!Number.isFinite(x+y+z+s))throw Error('Tree outside survey')
  this.next[cursor]=this.heads[key]
  this.heads[key]=cursor
  const j=cursor*5
  this.data[j]=x;this.data[j+1]=z
  // The original stem starts four centimetres below grade. A tree pit
  // and ordinary pavers are not an obstruction. Ignore high bridges.
  this.data[j+2]=y+.284
  this.data[j+3]=y+(kind===3?8.31:kind===0?6.214:5.456)*s
  this.data[j+4]=Math.min(reach,(kind===3?.248:kind===0?.431:.336)*s+.056)
 }
 hidden(id:number){return this.cause[id+1]!==0}
 test(ax:number,ay:number,az:number,bx:number,by:number,bz:number,cx:number,cy:number,cz:number,group:number){
  const low=Math.min(ay,by,cy),high=Math.max(ay,by,cy)
  const minX=Math.min(ax,bx,cx),maxX=Math.max(ax,bx,cx)
  const minZ=Math.min(az,bz,cz),maxZ=Math.max(az,bz,cz)
  const x0=Math.max(0,cell(minX-reach)),x1=Math.min(count-1,cell(maxX+reach))
  const z0=Math.max(0,cell(minZ-reach)),z1=Math.min(count-1,cell(maxZ+reach))
  // Project onto the horizontal plane. For vertical or nearly vertical
  // panels test distance to each segment clipped to the trunk's height.
  const ds=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
  const data=this.data
  for(let k=z0;k<=z1;k++)for(let j=x0;j<=x1;j++){
   for(let i=this.heads[j+count*k];i!==0;i=this.next[i]){
    if(this.cause[i])continue
    const o=5*i,x=data[o],z=data[o+1],r=data[o+4]
    if(x<minX-r||x>maxX+r||z<minZ-r||z>maxZ+r)continue
    const lo=data[o+2],hi=data[o+3]
    if(high<lo||low>hi)continue
    let touches=false
    if(Math.abs(ds)>1e-6){
     const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/ds
     const v=((z-az)*(bx-ax)-(x-ax)*(bz-az))/ds
     if(u>=0&&v>=0&&u+v<=1){
      const h=ay+u*(by-ay)+v*(cy-ay)
      touches=h>lo&&h<hi
     }
    }
    if(touches||edge(x,z,r,lo,hi,ax,ay,az,bx,by,bz)||edge(x,z,r,lo,hi,bx,by,bz,cx,cy,cz)||edge(x,z,r,lo,hi,cx,cy,cz,ax,ay,az)){
     this.cause[i]=group;this.removed++
    }
   }
  }
 }
}
