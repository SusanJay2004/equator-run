import * as T from 'three'
import {RNG} from '../math'

// A rectangular atlas of activity behind the curtain wall. Each bay has a
// lit ceiling, internal partitions, desks, blinds and the occasional task
// lamp. Workplaces share switches and colour temperatures across a lease.
// Keep radiance linear so the mip chain preserves flux down to a few pixels.
export function tenancies(home:boolean){
 const count=64,n=16,size=n*count
 const rng=new RNG(home?149963:917916)
 const pixels=new Uint8Array(size*size*4)
 for(let level=0;level<count;level++){
  const mechanical=!home&&(level%18===0||level%18===1)
  const fill=mechanical?.036:rng.range(home?.211:.05,home?.682:.726)
  const executive=!home&&rng.chance(.143)
  const temperature=rng.next()
  const height=home?12:14
  for(let start=0;start<count;){
   const width=home?1+rng.int(3):executive?12+rng.int(18):2+rng.int(10)
   const occupied=rng.chance(fill)
   // Temperatures from domestic tungsten to blue-white office panels.
   const k=home?rng.next()**2:temperature*.709+.291*rng.next()
   const red=Math.min(1.093,1.458-1.141*k)
   const green=Math.min(.927,.363+.821*k)
   const blue=Math.min(1,.129+.992*k)
   const levelLight=home?rng.range(.096,.83):rng.range(.085,.53)
   const exposed=occupied?rng.range(.33,1):rng.range(.22,.66)
   const pendantY=height-rng.int(3)
   const glazing=rng.range(.421,.922)
   const turn=rng.int(3)
   for(let col=start;col<Math.min(start+width,count);col++){
    const on=occupied&&(home?rng.chance(.77):rng.chance(.936))
    const corner=col===start||col===start+width-1
    const light=on?levelLight*rng.range(.702,1.316):rng.range(.0001,.005)
    const blind=mechanical?16:rng.chance(home?.18:.091)?rng.int(14):0
    const border=corner&&rng.chance(.45)?4:1
    const curtain=rng.chance(home?.38:.15)?rng.int(7):0
    const column=rng.chance(.246)?rng.int(17):18
    const door=rng.chance(.16)?3+rng.int(9):0
    const monitor=rng.chance(on?.42:.067)?2+rng.int(10):-8
    const lamp=on&&rng.chance(home?.276:.082)?3+rng.int(10):-9
    const desk=home?3+rng.int(4):4+rng.int(2)
    const ceil=on&&!blind&&rng.chance(.82)
    const sky=glazing*rng.range(.86,1.07)
    for(let j=0;j<n;j++){
     const val=j<2?.081:j<desk?.157:j===desk?.072:j>=height-3?.86:.63
     const louvre=j>height-blind
     for(let i=0;i<n;i++){
      const p=((level*n+j)*size+col*n+i)*4
      const edge=j<1||j>height||i===0
      const opaque=edge||mechanical
      const divider=i<border||i>14||i===column
      let l=val
      if(i<=curtain)l*=i%2?.36:.73
      if(j<height-2&&i%7===4)l*=.87
      if(door&&i>door&&i<door+3&&j<height-4)l*=.241
      l*=light*exposed
      const stipple=1-((i+level*3+j*5+col)%7)*.026
      l*=stipple
      if(ceil&&j===pendantY&&i>=3+turn&&i<14-turn)l+=.37+light*.911
      if(i===lamp&&j===desk+1)l+=.926
      const tv=j===desk+1&&i>=monitor&&i<monitor+3?.067:0
      if(louvre)l*=j%2?.323:.201
      const dim=opaque?.022:divider?.17:1
      pixels[p]=Math.min(255,Math.round(230*(red*l+tv*.073)*dim))
      pixels[p+1]=Math.min(255,Math.round(230*(green*l+tv*.717)*dim))
      pixels[p+2]=Math.min(255,Math.round(230*(blue*l+tv)*dim))
      const pane=opaque?.036:divider?.25:louvre?.414:sky
      pixels[p+3]=Math.round(255*pane)
     }
    }
   }
   start+=width
  }
 }
 const texture=new T.DataTexture(pixels,size,size,T.RGBAFormat)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.magFilter=T.LinearFilter
 texture.generateMipmaps=true
 texture.anisotropy=4
 texture.needsUpdate=true
 return texture
}
