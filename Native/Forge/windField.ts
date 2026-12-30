import {FieldMask} from './districtPlan'

// Spatial sample of a directional sea. Local to the art build, independent
// of the renderer and camera. Store slopes and crest shape, not a colour
// that would commit us to one weather condition or view direction.
function inverse(re:Float64Array,im:Float64Array,n:number,at:number,stride:number){
 for(let i=1,j=0;i<n;i++){
  let bit=n>>1
  while(j&bit){j^=bit;bit>>=1}
  j|=bit
  if(i>=j)continue
  const a=at+i*stride,b=at+j*stride
  const r=re[a],c=im[a]
  re[a]=re[b];im[a]=im[b];re[b]=r;im[b]=c
 }
 for(let step=1;step<n;step*=2){
  const a=Math.cos(Math.PI/step),b=Math.sin(Math.PI/step)
  for(let base=0;base<n;base+=step*2){
   let x=1,y=0
   for(let j=0;j<step;j++){
    const l=at+(base+j)*stride,r=l+step*stride
    const u=re[r]*x-im[r]*y,v=im[r]*x+re[r]*y
    re[r]=re[l]-u;im[r]=im[l]-v
    re[l]+=u;im[l]+=v
    const t=x
    x=x*a-y*b;y=t*b+y*a
   }
  }
 }
}

export function windField(n=1024){
 if(!Number.isInteger(n)||n<64||n>2048||n&(n-1))throw Error('Invalid sea table size')
 const out=new FieldMask(n,n),len=n*n
 const re=new Float64Array(len),im=new Float64Array(len)
 let seed=907711
 const uniform=()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return (seed+.5)/4294967296
 }
 const wrap=(k:number)=>k<n/2?k:k-n
 const dominant=n/38,cutoff=n/8
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=i+j*n,u=wrap(i),v=wrap(j),q=u*u+v*v
  if(!q)continue
  const wind=u*u/q
  const spectrum=Math.exp(-dominant*dominant/q-q/(cutoff*cutoff))*(.093+wind**2)/(q*q)
  const phase=uniform()*Math.PI*2,r=Math.sqrt(-2*spectrum*Math.log(uniform()))
  re[k]=r*Math.cos(phase);im[k]=r*Math.sin(phase)
 }
 // Project the two independent quadrature fields onto the real axis.
 // Normalisation below includes the scale of the inverse transform.
 for(let i=0;i<n;i++)inverse(re,im,n,i*n,1)
 for(let i=0;i<n;i++)inverse(re,im,n,i,n)
 const mask=n-1
 const channels=[new Float64Array(len),new Float64Array(len),re,im]
 const energy=[0,0,0,0]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=i+j*n,xp=re[((i+1)&mask)+j*n],xm=re[((i-1)&mask)+j*n]
  const zp=re[i+((j+1)&mask)*n],zm=re[i+((j-1)&mask)*n]
  channels[0][k]=xp-xm
  channels[1][k]=zp-zm
  im[k]=4*re[k]-xp-xm-zp-zm
  for(let c=0;c<4;c++)energy[c]+=channels[c][k]**2
 }
 const factors=energy.map(q=>34.7*Math.sqrt(len/q))
 factors[1]=factors[0]
 for(let c=0;c<4;c++)for(let k=0;k<len;k++){
  out.data[k*4+c]=Math.min(255,Math.max(0,Math.round(127.5+channels[c][k]*factors[c])))
 }
 return out
}
