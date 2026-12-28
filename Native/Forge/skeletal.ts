export class Raw{
 blocks:Buffer[]=[]
 write(v:Buffer){this.blocks.push(v)}
 u(...ints:number[]){this.write(Buffer.from(Uint32Array.from(ints).buffer))}
 f(numbers:number[]){this.write(Buffer.from(Float32Array.from(numbers).buffer))}
 name(v:string){
  if(!/^[a-zA-Z0-9_]{1,88}$/.test(v))throw Error(v)
  this.u(v.length);this.write(Buffer.from(v,'ascii'))
 }
}

export function outward(binary:Buffer,count:number,ix:Uint32Array){
  const vf=new Float32Array(binary.buffer,binary.byteOffset,count*21)
  for(let j=0;j<ix.length;j+=3){
   const a=ix[j]*21,b=ix[j+1]*21,d=ix[j+2]*21
   const bx=vf[b]-vf[a],by=vf[b+1]-vf[a+1],bz=vf[b+2]-vf[a+2]
   const dx=vf[d]-vf[a],dy=vf[d+1]-vf[a+1],dz=vf[d+2]-vf[a+2]
   const nx=vf[a+3]+vf[b+3]+vf[d+3],ny=vf[a+4]+vf[b+4]+vf[d+4],nz=vf[a+5]+vf[b+5]+vf[d+5]
   const dot=nx*(by*dz-bz*dy)+ny*(bz*dx-bx*dz)+nz*(bx*dy-by*dx)
   if(dot>0){const save=ix[j+2];ix[j+2]=ix[j+1];ix[j+1]=save}
  }
}
