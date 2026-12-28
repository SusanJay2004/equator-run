// Keep the equator emblem legible at taskbar size. DIBs are also readable
// by the Windows resource compiler and the packaged-game bootstrapper.
import {createCanvas} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

function badge(size){
 const canvas=createCanvas(size,size)
 const g=canvas.getContext('2d')
 g.scale(size/256,size/256)
 g.beginPath()
 g.moveTo(52,3);g.lineTo(204,3);g.quadraticCurveTo(253,3,253,52)
 g.lineTo(253,204);g.quadraticCurveTo(253,253,204,253)
 g.lineTo(52,253);g.quadraticCurveTo(3,253,3,204)
 g.lineTo(3,52);g.quadraticCurveTo(3,3,52,3)
 g.closePath()
 const tint=g.createLinearGradient(25,20,225,180)
 tint.addColorStop(0,'#23404a')
 tint.addColorStop(1,'#050d12')
 g.fillStyle=tint;g.fill()
 g.translate(128,128)
 g.strokeStyle='#caff46'
 g.lineWidth=20
 for(let j=0;j<2;j++){
  g.beginPath();g.arc(0,0,79,j*Math.PI-1.25,j*Math.PI+1.25);g.stroke()
 }
 g.lineWidth=16
 g.beginPath()
 g.moveTo(-104,0);g.lineTo(104,0);g.moveTo(-48,58);g.lineTo(52,-62)
 g.stroke()
 return canvas
}

function dib(s){
 const data=badge(s).getContext('2d').getImageData(0,0,s,s).data
 const stride=Math.ceil(s/32)*4
 const out=Buffer.alloc(40+s*s*4+s*stride)
 for(const [i,n] of [40,s,s*2,0x200001,0,s*s*4].entries())out.writeUInt32LE(n,4*i)
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){
  const j=4*((s-y-1)*s+x),i=40+4*(s*y+x)
  for(let c=0;c<4;c++)out[i+c]=data[j+[2,1,0,3][c]]
  if(!data[j+3])out[40+s*s*4+y*stride+(x>>3)]|=128>>(x%8)
 }
 return out
}
const sizes=[16,24,32,40,48,64,96,128,256]
const meta=Buffer.alloc(6+16*sizes.length)
meta.writeUInt16LE(1,2);meta.writeUInt16LE(sizes.length,4)
const parts=[meta]
let at=meta.length
for(const [i,size] of sizes.entries()){
 const part=dib(size)
 const k=6+i*16
 meta[k]=meta[k+1]=size&255
 meta.writeUInt16LE(1,k+4);meta.writeUInt16LE(32,k+6)
 meta.writeUInt32LE(part.length,k+8);meta.writeUInt32LE(at,k+12)
 parts.push(part);at+=part.length
}
writeFileSync(fileURLToPath(new URL('../Equator/Build/Windows/Application.ico',import.meta.url)),Buffer.concat(parts))
