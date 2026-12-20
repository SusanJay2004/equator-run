// 凌晨一分 · 00:01. A 40-bar original recording. 96 BPM, in F / D minor.
// This file is also a standalone, deterministic stereo instrument. The game
// renders the record in a worker, without audio samples or an external CDN.
export const seconds=100,sampleRate=44100
const tick=60/96/4,frames=seconds*sampleRate
const {min,max,sin,PI,pow,round,abs,exp}=Math,twopi=PI*2
const f=(n:number)=>440*pow(2,(n-69)/12)
const waves=65536
const table=Float32Array.from({length:waves},(_,i)=>sin(twopi*i/waves))
const wave=(n:number)=>table[(n*waves)&65535]
const limit=(v:number)=>max(0,min(1,v))
const ease=(n:number)=>{const k=limit(n);return k*k*(3-2*k)}
const chords=[
 [41,52,57,60,64,67], [40,50,55,59,62,67], [38,48,53,57,60,64], [36,46,52,55,60,64],
 [34,45,50,53,57,60], [33,43,49,52,55,60], [38,45,53,57,60,64], [36,46,50,55,57,62],
 [43,50,53,58,62,69], [36,46,52,55,57,62], [41,48,52,57,60,67], [40,50,55,58,62,67],
 [38,48,53,57,60,65], [35,45,50,53,57,62], [34,45,50,53,57,60], [36,46,52,56,60,62]
]
const progression=[
 0,1,2,7,
 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,
 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,
 0,4,7,0
]
// Each note is [onset, pitch, length, optional velocity] in sixteenth notes.
// The high answer reverses the contour of the first four-note pickup.
const melody:number[][][]=[
 [[1,69,4],[6,72,2],[8,76,3],[11,74,2],[14,72,3]],
 [[2,71,4],[7,67,2],[10,64,5]],
 [[0,65,5],[6,69,4],[11,60,2],[13,62,4]],
 [[3,64,2],[6,67,4],[12,70,2],[14,72,1]],
 [[0,74,7],[7,72,1],[8,69,4],[14,65,2]],
 [[0,64,3],[5,61,3],[9,64,2],[12,67,4]],
 [[0,69,5],[6,65,2],[8,64,4],[13,62,5]],
 [[4,60,3],[9,62,1],[11,64,2],[14,65,1],[15,67,1]],
 [[0,70,6],[6,69,2],[9,67,3],[13,62,2]],
 [[0,64,4],[4,67,3],[8,72,5],[13,74,3]],
 [[0,76,7],[8,72,3],[12,69,2],[14,67,2]],
 [[0,67,5],[6,65,2],[9,64,4],[14,62,2]],
 [[0,65,2],[2,69,4],[6,72,2],[9,76,3],[12,77,4]],
 [[1,74,6],[8,71,2],[11,69,5]],
 [[0,65,4],[6,62,3],[10,60,5]],
 [[0,62,3],[4,64,4],[10,68,2],[13,69,1],[14,72,2]]
]

export function* mastering(){
 let seed=588943
 const noise=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
 const left=new Float32Array(frames),right=new Float32Array(frames)
 const sendL=new Float32Array(frames),sendR=new Float32Array(frames)
 function place(at:number,duration:number,pan:number,vol:number,room:number,voice:(t:number)=>number){
  const start=round(at*sampleRate),n=min(round(duration*sampleRate),frames-start)
  const l=Math.sqrt(.5-.5*pan)*vol,r=Math.sqrt(.5+.5*pan)*vol
  for(let i=0;i<n;i++){
   const s=voice(i/sampleRate)*min(1,(n-i)/206),a=start+i
   left[a]+=s*l;right[a]+=s*r
   sendL[a]+=s*l*room;sendR[a]+=s*r*room
  }
 }
 function tine(at:number,n:number,v:number,d:number,pan:number){
  const h=f(n),s=1.41+.381*noise()
  place(at,d,pan,v,.477,t=>{
   const a=h*t+.00083*wave(5*t),x=wave(a+.276*wave(2.001*a)*exp(-t*6.71))
   const u=wave(7.014*a)*.136*exp(-t*13)+.449*wave(.9983*a+.163*wave(3.02*a)*exp(-9*t))
   return min(1,t*163)*(x+u)*exp(-t*s)
  })
 }
 function bass(at:number,m:number,len:number,v:number){
  const h=f(m),p=.03*noise()
  place(at,len,p,v,.043,t=>{
   const bend=.072*(1-exp(-t*148)),a=t*h+bend
   return min(1,t*219)*min(1,(len-t)*11)*exp(-t*.99)*
    (wave(a)+.413*wave(2.002*a+.042*wave(a))+.19*wave(3.006*a)*exp(-t*4.37)+.082*noise()*exp(-t*104))
  })
 }
 function croon(at:number,m:number,len:number,v:number,p:number){
  // A wordless synthetic reed / vowel. Slowly widen the vibrato. Oscillate
  // fixed harmonics under the shifting resonance of two formants.
  const h=f(m),r=.167+noise()*.061,h1=round(615/h)||1,h2=round(1240/h),s1=2.01*noise()
  let previous=0
  place(at,len,p,v,.529,t=>{
   const pulse=wave(5.017*t+s1),vib=(.000038+.000218*ease(t*3.73))*pulse
   const a=(t+vib)*h-r*(1-exp(-t*21))
   const open=ease(t*5.632)+.042*pulse
   const amp=ease(t*18)*ease((len-t)*5.823)*(.957+.043*wave(5.017*t-1.367+s1))
   const air=noise()*.119
   previous=.875*previous+.125*air
   return amp*(.72*wave(a)+(.225+.131*open)*wave(a*h1)+.11*wave(2*a)+.104*open*wave(a*h2)+.052*wave(3*a)+previous)
  })
 }
 function strings(at:number,notes:number[],amt:number){
  for(let i=1;i<notes.length;i++){
   const a=notes[i]+(i===1?12:0),h=f(a)
   const pan=i%2?.634:-.673
   place(at+i*.049,3.512,pan,amt,.377,t=>{
    const u=t*h
    const env=ease(t*1.488)*ease((3.47-t)*.913)
    return env*(wave(u*1.002+.039*wave(.8*t))+.873*wave(u*.997)+.164*wave(u*2.002)+.051*wave(3*u))
   })
  }
 }
 function kick(t:number,v:number){
  place(t,.592,0,.451*v,.024,s=>{
   const a=48*s+1.774*(1-exp(-s*74))
   return (wave(a)+.215*wave(a*2)+.172*noise()*exp(-s*156))*exp(-s*8.573)
  })
 }
 function snare(t:number,v:number){
  let brown=0,last=0
  place(t,.324,.088,.306*v,.241,s=>{
   const b=noise(),k=b-last;last=b
   brown=.69*brown+.31*k
   return (brown*1.41+.127*k)*exp(-s*17.1)+wave(s*183+.384*(1-exp(-52*s)))*.591*exp(-37.8*s)
  })
 }
 function hat(t:number,open:boolean,gain:number){
  let last=0,m=0
  place(t,open?.36:.108,-.51+noise()*.239,.057*gain,.178,s=>{
   const n=noise(),y=n-last;last=n
   m=m*.31+.69*y
   return m*exp(-s*(open?15.891:53.2))
  })
 }
 // A quiet count-in, a dry first verse, a more open second chorus, and
 // the four bars of the radio theme floating clear of the rhythm section.
 for(let bar=0;bar<progression.length;bar++){
  yield bar/48
  const chord=chords[progression[bar]],root=chord[0],at=bar*16*tick
  const full=bar>=4&&bar<36,bloom=bar>=12&&bar<20||bar>=28&&bar<36
  const second=bar>=20,ending=bar>=36
  const time=(j:number)=>at+j*tick+(j%2?.015:0)
  if(bar!==39&&(bar%8===3||bar===35)){
   let last=0
   place(at+1.453,1.776,.212,.053,.591,t=>{
    const z=noise();last+=.76*(z-last)
    return last*(t<1?t*t:exp((1-t)*7.73))
   })
  }
  if(!ending||bar===39){
   for(let n=0;n<chord.length;n++)tine(at+n*.044+.008*noise(),chord[n],n?.085:.122,2.422,-.56+.198*n)
   if(bar===39)tine(at+.451,81,.125,2.1,.067)
  }else for(let i=1;i<chord.length;i++)tine(at+i*.112,chord[i],.095,2.394,.543-.125*i)
  if(full||ending||bar===1||bar===3)strings(at,chord,bloom?.029:.0179)
  if(full)for(const step of [6,11,14]){
   if(step===11&&bar%2===0)continue
   const upper=step===6?1:2
   for(let k=upper;k<=4;k++)tine(time(step)+k*.011,chord[k+1],step===6?.069:.047,step===6?.466:.241,.235+.05*k)
  }
  if(full){
   const off=bar%4===3
   bass(at,root,tick*3.927,.312);bass(time(5),root+7,.225,.194)
   bass(time(7),root+12,.205,.229);bass(time(8),root,.576,.31)
   bass(time(12),root+7,.282,.192)
   bass(time(14),off?chords[progression[bar+1]][0]-1:root+12,.299,.253)
   for(const i of off?[0,3,7,8,10,15]:[0,6,8,11])kick(time(i),i===0||i===8?1:.647)
   for(const i of [4,12])snare(time(i)+.012,bloom?1:.864)
   if(off)for(const i of [9,13,14])snare(time(i),.374)
   for(let i=0;i<16;i++){
    if(i%2===0||off||bloom)hat(time(i)+.004*noise(),i%8===6&&bar%2===1,(i%4===2?.942:i%2===0?.681:.344)+noise()*.146)
    if(i%4===3&&bar%4!==3){
     const h=[491,411,566,457][(i-3)/4]
     place(time(i)+.01,.212,.62,.071,.385,t=>(wave(t*h+.16*wave(t*2.16*h))+.342*noise())*exp(-t*27))
    }
   }
  }else if(bar!==39){
   bass(at,root,1.946,.17)
   if(bar===3||bar===36)for(let i=0;i<8;i++)hat(time(2*i),i===7,.651)
  }
  if(bar===0||bar===2||bar===3){
   const notes=bar===0?[69,72,76,74]:bar===2?[65,69,72,64]:[70,69,67,64]
   for(const [j,n] of notes.entries())tine(time([1,6,9,12][j]),n,.164,1.536,.21)
  }
  if(full&&!(bar===20||bar===21)){
   const phrase=melody[(bar-4)%16]
   for(const [index,[j,n,k]] of phrase.entries()){
    const when=time(j)+.031,hold=k*tick
    croon(when,n,hold+.056,.169,.003+noise()*.03)
    tine(when+.021,n+12,.043,hold+.249,.475*noise())
    if(bloom&&index%2===0){
     const harmony=chord.slice(1).reduce((a,b)=>b<n-1&&b>n-9&&b>a?b:a,n-12)
     croon(when+.036,harmony,hold,.085,-.36)
     if(second)croon(when+.092,n+7,hold+.081,.034,.58)
    }
    if(second&&index===0)tine(when+.397,n+12,.068,.516,-.596)
   }
  }else if(bar===20||bar===21||ending&&bar!==39){
   const seq=bar===20||bar===36?[81,79,77,76,72]:bar===37?[77,74,72,69,65]:[74,72,67,64,65]
   for(let j=0;j<seq.length;j++)tine(time([0,3,6,9,13][j]),seq[j],.148,1.435,j%2?.428:-.42)
  }
 }
 // Cross feedback between a dotted-eighth tape head and a short plate.
 // The reflection loop is written to the send buffers, not the clean mix.
 let aL=0,aR=0,prevL=0,prevR=0,meanL=0,meanR=0,peak=0
 const delays=[round(3*tick*sampleRate),round(2.012*tick*sampleRate),6217,4433]
 for(let i=0;i<frames;i++){
  if((i&131071)===0)yield (40+8*i/frames)/48
  const d=i/sampleRate,flutter=round(7*wave(d*.823)+3*wave(d*2.584))
  const tapL=i>delays[0]+20?sendR[i-delays[0]+flutter]:0
  const tapR=i>delays[1]+20?sendL[i-delays[1]-flutter]:0
  aL+=.277*(tapL*.649+(i>delays[2]?sendL[i-delays[2]]*.386:0)-aL)
  aR+=.288*(tapR*.619+(i>delays[3]?sendR[i-delays[3]]*.411:0)-aR)
  sendL[i]+=aL*.61;sendR[i]+=aR*.59
  const crack=noise()>.9989?noise()*.008:0
  const l=left[i]+aL*.52+noise()*.000793+crack
  const r=right[i]+aR*.499+noise()*.000782+crack
  meanL=meanL*.9978+l-prevL;meanR=meanR*.9978+r-prevR
  prevL=l;prevR=r
  const fade=ease(d/.032)*ease((seconds-d)/1.38)
  const fl=(left[i]=Math.tanh(meanL*1.851)*fade)
  const fr=(right[i]=Math.tanh(meanR*1.851)*fade)
  peak=max(peak,abs(fl),abs(fr))
 }
 const gain=.911/max(peak,.45)
 for(let i=0;i<frames;i++){left[i]*=gain;right[i]*=gain}
 return {left,right}
}
export function cutRecord(){
 const job=mastering()
 for(;;){
  const step=job.next()
  if(step.done)return step.value
 }
}

export function stereoWave(left:Float32Array,right:Float32Array){
 if(right.length!==left.length)throw new Error('Mismatched channels')
 const n=left.length,ab=new ArrayBuffer(44+4*n),v=new DataView(ab)
 function ascii(pos:number,s:string){for(let k=0;k<s.length;k++)v.setUint8(pos+k,s.charCodeAt(k))}
 ascii(0,'RIFF');v.setUint32(4,36+4*n,true);ascii(8,'WAVEfmt ');v.setUint32(16,16,true)
 v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sampleRate,true)
 v.setUint32(28,4*sampleRate,true);v.setUint16(32,4,true);v.setUint16(34,16,true)
 ascii(36,'data');v.setUint32(40,n*4,true)
 for(let i=0;i<n;i++){
  v.setInt16(44+4*i,round(32767*max(-1,min(1,left[i]))),true)
  v.setInt16(46+4*i,round(32767*max(-1,min(1,right[i]))),true)
 }
 return ab
}
