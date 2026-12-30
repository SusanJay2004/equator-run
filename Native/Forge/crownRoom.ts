// Maxima over every LOD and every FCanopy variant. The same index is used
// on the packaged forest in the verification pass, including tile borders.
export const crownRadius=[9.40,8.15,6.17,4.96]
export const crownTop=[14.2,12.84,12.63,13.61]
const step=32,count=2048,margin=.48,headroom=.57
const cell=(v:number)=>Math.floor(v/step)+count/2
function edge(x:number,z:number,a:number,b:number,c:number,d:number){
 const u=c-a,v=d-b
 const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)))
 return (x-a-u*t)**2+(z-b-v*t)**2
}

export class CrownIndex{
 private grid=new Uint32Array(count*count)
 private next:Uint32Array
 private data:Float32Array
 private maxRadius=0
 planted=0
 constructor(n:number){
  this.data=new Float32Array((n+1)*5)
  this.next=new Uint32Array(n+1)
 }
 plant(x:number,y:number,z:number,kind:number,scale:number){
  const a=cell(x),b=cell(z),j=++this.planted,k=a+count*b
  if(a<0||a>=count||b<0||b>=count||!Number.isFinite(x+y+z+scale)||scale<=0||
    !Number.isInteger(kind)||!crownTop[kind]||j>=this.next.length)throw Error('Bad tree '+j)
  const i=j*5,d=this.data
  this.next[j]=this.grid[k];this.grid[k]=j
  d[i]=x;d[i+1]=y;d[i+2]=z;d[i+3]=kind;d[i+4]=scale
  this.maxRadius=Math.max(this.maxRadius,scale*crownRadius[kind]+margin)
 }
 clear(id:number){this.data[id*5+9]=0}
 size(id:number){return this.data[id*5+9]}
 // Project the swept crown onto the actual triangle. It must either fit
 // entirely underneath or clear the projected edge, including wind sway.
 slab(ax:number,ay:number,az:number,bx:number,by:number,bz:number,cx:number,cy:number,cz:number,thickness:number){
  const low=Math.min(ay,by,cy)-thickness,high=Math.max(ay,by,cy)
  const left=Math.min(ax,bx,cx),right=Math.max(ax,bx,cx),top=Math.min(az,bz,cz),bottom=Math.max(az,bz,cz)
  const reach=this.maxRadius
  const x0=Math.max(0,cell(left-reach)),x1=Math.min(count-1,cell(right+reach))
  const z0=Math.max(0,cell(top-reach)),z1=Math.min(count-1,cell(bottom+reach))
  const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
  const d=this.data
  for(let row=z0;row<=z1;row++)for(let col=x0;col<=x1;col++){
   for(let id=this.grid[col+row*count];id;id=this.next[id]){
    const k=id*5,base=d[k+1],s=d[k+4]
    if(!s||high-base<.862)continue
    const kind=d[k+3],height=crownTop[kind],radius=crownRadius[kind]
    const up=(low-headroom-base)/height
    if(up>=s)continue
    const x=d[k],z=d[k+2],r=s*radius+margin
    if(x<left-r||x>right+r||z<top-r||z>bottom+r)continue
    let inside=false
    if(Math.abs(det)>1.e-7){
     const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det
     const v=((z-az)*(bx-ax)-(x-ax)*(bz-az))/det
     inside=u>=0&&v>=0&&u+v<=1
    }
    const side=inside?0:(Math.sqrt(Math.min(edge(x,z,ax,az,bx,bz),edge(x,z,bx,bz,cx,cz),edge(x,z,cx,cz,ax,az)))-margin)/radius
    const fit=Math.max(side,up)
    if(fit<s-.000001)d[k+4]=fit<.255?0:fit-.0001
   }
  }
 }
}
