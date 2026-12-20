// The eight voices of the rooftop radio share a 16-beat tape loop.
// Curves are synthesized here rather than capturing the user's audio.
export const tapeRate=24000
export const bars=4,tempo=100
export const tapeSeconds=bars*4*60/tempo,tapeFrames=Math.round(tapeRate*tapeSeconds)
const beat=tapeFrames/(bars*4),tau=Math.PI*2
export const timbres=['雨伞 · 电钢琴','熏香 · 和弦','雨燕 · 短笛','布机 · 节拍','星图 · 拨弦','锡壶 · 敲击','轮船 · 低音','短波 · 合成器']
export const pan=[-.28,.22,.48,-.13,-.45,.34,.01,-.031]
const chords=[
 [50,57,61,64,66,69,73,76],
 [45,52,59,61,64,69,71,73],
 [42,49,57,61,64,68,69,73],
 [40,47,56,59,66,68,71,76]
]
const hz=(note:number)=>440*2**((note-69)/12)
const {sin,min,max,exp,cos,abs,sqrt,floor}=Math
const memories:Float32Array[]=[]
export function installTape(id:number,a:Float32Array){
 if(a.length!==tapeFrames)throw RangeError('Invalid tape length')
 memories[id]=a
}
export function tape(id:number){
 if(!Number.isInteger(id)||id<0||id>=8)throw RangeError('Unknown tape')
 if(memories[id])return memories[id]
 const a=new Float32Array(tapeFrames)
 let seed=8535+id*7937
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const add=(i:number,x:number)=>{a[i%a.length]+=x}
 // Damped modes, with independent attack, vibrato and pitch glide.
 function mode(time:number,f:number,l:number,v:number,attack=.004,decay=4.6,slide=0,vibrato=0){
  const n=floor(tapeRate*l),rise=max(3,floor(tapeRate*attack)),d=exp(-decay/n)
  let ph=0,amp=v,start=floor(beat*time)
  const o=tau*f/tapeRate,b=tau*5.47/tapeRate
  for(let i=0;i<n;i++){
   ph+=o*(1+slide*(i/n)+(vibrato?vibrato*sin(b*i):0))
   add(start+i,sin(ph)*amp*min(1,i/rise,(n-i)/96))
   amp*=d
  }
 }
 // Two cascaded one-poles remove the sub and high hiss from a noise burst.
 function air(t:number,l:number,v:number,lo:number,hi:number,attack=.004,decay=4.6){
  const n=floor(l*tapeRate),ai=max(1,attack*tapeRate),now=floor(beat*t)
  let x=0,y=0
  const a=1-exp(-tau*hi/tapeRate),b=1-exp(-tau*lo/tapeRate),d=exp(-decay/n)
  for(let i=0;i<n;i++){
   x+=a*(random()*2-1-x);y+=b*(x-y)
   add(now+i,(x-y)*v*min(1,i/ai,(n-i)/128))
   v*=d
  }
 }
 function key(t:number,m:number,vel:number){
  const f=hz(m)
  mode(t,f,1.781,vel,.006,4.016,-.0008,.0014)
  mode(t,f*1.998,1.211,vel*.24,.0034,4.3)
  mode(t,f*3.999,.47,vel*.11,.002)
  mode(t,f*7.046,.132,vel*.079)
 }
 // Fractional delay string. Damping changes with the amount of initial pick noise.
 function pluck(t:number,m:number,v:number){
  const f=hz(m),period=tapeRate/f-.5,k=floor(period),frac=period-k
  const n=floor(tapeRate*1.47),s=new Float32Array(n),start=floor(t*beat)
  let r=0,prev=0
  for(let i=0;i<k+1;i++)s[i]=r=.44*r+random()-.5
  for(let i=k+1;i<n;i++){
   const cur=s[i-k]*(1-frac)+s[i-k-1]*frac
   s[i]=(cur+prev)*.49921
   prev=cur
  }
  r=0
  for(let i=0;i<n;i++){
   r+=.037*(s[i]-r)
   add(start+i,(s[i]-r)*v*min(1,i/36,(n-i)/831)*(1-i/n))
  }
  mode(t,f,1.094,v*.065,.007)
 }
 // A glassy kettle with partials spaced like a circular plate, struck with a spoon.
 function tin(t:number,m:number,vel:number){
  const f=hz(m)
  mode(t,f,.741,vel,.0024)
  mode(t,f*2.674,1.069,vel*.26,.003,5)
  mode(t,f*4.529,.272,vel*.11,.002)
  mode(t,f*.5,1.29,vel*.33)
  air(t,.063,.2*vel,1515,5200)
 }
 if(id===0){
  for(let b=0;b<8;b++)air(b*2,2.441,.146,1020,5550,.707,1.47)
  for(let j=0;j<167;j++){
   const t=random()*16
   air(t,.078,.112*random(),451,4917,.001)
   mode(t,376+random()*1142,.068,.023*random(),.001,5,-.48)
  }
  chords.forEach((c,i)=>{
   const t=4*i
   for(let j=1;j<5;j++)key(t+(j-1)*.021,c[j],j===4?.195:.149)
   for(let j=2;j<5;j++)key(t+1.531+.022*j,c[j],.088)
   key(t+2.749,c[5],.156);key(t+3.275,c[3],.102)
  })
 }
 if(id===1){
  chords.forEach((c,i)=>{
   for(const j of [1,2,3,4]){
    const f=hz(c[j])
    mode(4*i,f,3.713,.115,.748,2.69,0,.0021)
    mode(4*i,f*1.007,3.426,.056,.621,2.71,-.005)
    mode(4*i,f*2,2.123,.027,.573,2.91,-.002)
   }
   air(4*i,2.611,.084,660,1320,.988,1.7)
  })
 }
 if(id===2){
  for(const [t,f] of [[.086,2650],[.384,2993],[4.535,2340],[4.71,2272],[10.25,2223],[10.43,1986],[10.74,2389]]){
   mode(t,f,.152,.044,.029,2.88,.14,.015)
   mode(t+.216,f*1.118,.112,.039,.008,2.83,-.22,.026)
  }
  for(const [t,m,d] of [[.736,81,.49],[1.25,80,.18],[1.5,76,.833],[2.544,73,.512],[3.241,76,.2],[3.5,81,.775],[6,83,.34],[6.35,81,.31],[6.77,80,.731],[9.536,76,.618],[10.29,73,.44],[11.242,69,.27],[11.526,73,.798],[14.727,71,.525],[15.5,76,.264]]){
   mode(t,hz(m),d,.123,.064,2.58,-.007,.006)
   mode(t,hz(m)*1.996,d,.038,.032,3.45,-.006,.004)
   air(t,d,.107,938,2232,.029)
  }
 }
 if(id===3){
  for(let i=0;i<32;i++){
   const t=i*.5+(i%2?.034:0)
   const v=i%2?.58:1
   air(t,.083,.24*v,4780,10130,.001)
   mode(t,370+random()*62,.105,.043*v,.002,4,-.42)
   if(i%4===1||i%4===3)air(t+.195,.146,.083,3246,6194,.045)
   if(i%4===2){
    air(t+.013,.238,.36,163,4311,.0014,5.1)
    mode(t,223,.232,.173,.001,5,-.218)
    mode(t+.047,346,.136,.084,.001,4,-.086)
    air(t+.063,.142,.193,988,7490,.002)
   }
   if(i%8===5||i===31){
    air(t+.217,.093,.14,658,3351,.001)
    mode(t+.217,172,.113,.092,.002,4.82,-.228)
   }
  }
 }
 if(id===4){
  chords.forEach((c,j)=>{
   const order=j%2?[3,5,4,6,5,7,4,5]:[2,3,5,4,6,4,5,3]
   order.forEach((n,i)=>pluck(j*4+i*.5+(i%2?.036:0),c[n]+12,(i%3===0?.47:.244)+.034*random()))
  })
 }
 if(id===5){
  for(let j=0;j<4;j++){
   const t=j*4,c=chords[j]
   air(t+.615,1.087,.142,460,2451,.34,2.74)
   for(let i=0;i<26;i++){
    const f=490+random()*550
    mode(t+.74+i*.059,f,.073,.016*random(),.001,4,.67)
   }
   for(const [k,n,v] of [[.01,3,.112],[.793,5,.142],[1.542,4,.081],[2.261,3,.095],[2.519,4,.141],[3.542,5,.091]])tin(t+k,c[n],v)
  }
 }
 if(id===6){
  for(let j=0;j<4;j++){
   const t=j*4,c=chords[j],f=hz(c[0]-12)
   for(const [u,d,v] of [[0,.93,.264],[1.54,.354,.235],[2,.41,.212],[2.764,.264,.192],[3.533,.23,.114]]){
    const pitch=u>3?hz(c[1]-12):f
    mode(t+u,pitch,d,v,.009,2.221)
    mode(t+u,pitch*2,d,v*.395,.013,3.484)
    mode(t+u,pitch*3,d,v*.057,.017,3.148)
   }
   for(const k of [0,1.72,2.5]){
    const start=floor(beat*(t+k))
    let ph=0
    for(let j=0;j<9720;j++){
     const d=j/tapeRate
     ph+=tau*(47+142*exp(-58*d))/tapeRate
     add(start+j,.431*min(1,d*927)*sin(ph)*exp(-14*d))
    }
    air(t+k,.068,.132,277,5710,.002)
   }
   if(j%2===0){
    air(t,2.8,.481,66,162,.44,1.699)
    mode(t,f*2,2.3,.046,.016,3.337,-.021,.001)
   }
  }
 }
 if(id===7){
  for(let j=0;j<16;j++){
   const t=random()*16
   air(t,.023,.025,252,3723)
  }
  for(const [t,m,d] of [[0,69,1.011],[1,73,.441],[1.552,71,.269],[2,69,.877],[3.018,66,.582],[4,64,.485],[4.52,66,.44],[5,69,.674],[5.782,73,.655],[6.531,71,.45],[7,69,.562],[8,68,.71],[8.787,69,.319],[9.317,71,.232],[9.555,73,.771],[10.53,76,.544],[11.28,73,.598],[12.029,71,1.137],[13.3,68,.44],[13.799,64,1.022],[15,66,.39],[15.52,68,.321]]){
   const f=hz(m)
   mode(t,f,d,.154,.029,2.99,.003,.004)
   mode(t,f*.996,d,.097,.062,2.921,0,.005)
   mode(t,f*2,d,.027,.024)
   mode(t,f*2.99,d,.018,.002)
  }
 }
 // Short tape echo wraps at the splice so a loop never has a dry first bar.
 const dry=a.slice(),tap=floor(beat*(id===3||id===6?.114:.751))
 let energy=0,peak=0
 for(let i=0;i<a.length;i++){
  const q=a[i]+=(dry[(i-tap+a.length)%a.length]+dry[(i-tap*2+a.length)%a.length]*.427)*(id===3||id===6?.111:.23)
  peak=max(peak,abs(q));energy+=q*q
 }
 const gain=min(.86/peak,(id===2?.082:id===6?.173:.099)/sqrt(energy/a.length))
 for(let i=0;i<a.length;i++)a[i]*=gain
 memories[id]=a
 return a
}

export const mixGain=(n:number)=>.86/sqrt(max(1,n))
export function mixWave(ids:number[],loops=2){
 const voices=Array.from(new Set(ids)).map(id=>{
  const b=(1+pan[id])*Math.PI/4
  return {t:tape(id),left:cos(b),right:sin(b)}
 })
 if(voices.length===0||![1,2,3,4].includes(loops))throw RangeError('Empty mix or invalid length')
 const n=tapeFrames*loops,bytes=n*4,raw=new ArrayBuffer(bytes+44)
 const view=new DataView(raw)
 const tag=(n:number,s:string)=>{for(let i=0;i<4;i++)view.setUint8(n+i,s.charCodeAt(i))}
 const u=(n:number,v:number)=>view.setUint32(n,v,true)
 const s=(n:number,v:number)=>view.setUint16(n,v,true)
 tag(0,'RIFF');u(4,36+bytes);tag(8,'WAVE');tag(12,'fmt ');u(16,16)
 s(20,1);s(22,2);u(24,tapeRate);u(28,tapeRate*4);s(32,4);s(34,16)
 tag(36,'data');u(40,bytes)
 const stereo=new Float32Array(tapeFrames*2)
 let peak=.001
 for(let i=0;i<tapeFrames;i++){
  let l=0,r=0
  for(const v of voices){const x=v.t[i];l+=v.left*x;r+=v.right*x}
  stereo[2*i]=l;stereo[2*i+1]=r;peak=max(peak,abs(l),abs(r))
 }
 for(let i=0;i<n;i++){
  const j=2*(i%tapeFrames),v=30720*min(1,i/143,(n-1-i)/2210)/peak
  view.setInt16(44+i*4,stereo[j]*v,true)
  view.setInt16(46+i*4,stereo[j+1]*v,true)
 }
 return raw
}
