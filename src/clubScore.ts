// 九张唱片 · nine interlocking parts. Four sixteenths to a beat.
// All decks read the same chart, which lets the player split the melody
// and rhythm without transposing samples in flight.
export type Patch='kick'|'punch'|'snap'|'clap'|'hat'|'ride'|'clave'|'conga'|'gong'|'sweep'|'cut'|
 'sub'|'funk'|'acid'|'silk'|'keys'|'organ'|'brass'|'reed'|'vibes'|'pluck'|'flare'|'flute'|'bell'
type Track={kit:string;low:string;chord:string;lead:string[];sound:[Patch,Patch,Patch];swing:number}
const records:Track[]=[
 // The hornbill call answers a three-note woodblock.
 {kit:'K...C.k.K..kC...',low:'0..4..0...2..4..',chord:'..3...3...3...3.',swing:0,
  lead:['4..6..7..9..76..','...4..6..3...0..','4..6..7..6..43..','..2.0...4.......'],sound:['sub','keys','flute']},
 {kit:'K.k.C..k..K.C.k.',low:'0..0.4.2..0..34.',chord:'3......3..4.....',swing:.105,
  lead:['..276.4..32.0...','...2..346..4....','..476.4..32.0...','0..2.34...6..4..'],sound:['funk','organ','vibes']},
 {kit:'K...S...K.k.S..k',low:'0.7.0.7.0.4.0.7.',chord:'A...............',swing:0,
  lead:['0...43..6..4...3','2...0...7.......','0...43..6..4...6','7.....9..8..6...'],sound:['funk','silk','flare']},
 {kit:'K...C..k..K.C..k',low:'..0...7..4...7..',chord:'..3....2..3....2',swing:.171,
  lead:['...6..4..3..24..','.0....2...4....3','...6..4..3..24..','..76...4..3.20..'],sound:['sub','organ','pluck']},
 {kit:'K..k....C.k...k.',low:'0.....4.2...4...',chord:'A...............',swing:0,
  lead:['9.....7....6..4.','7....4....3.....','9.....7....6..4.','3....4..........'],sound:['sub','silk','bell']},
 {kit:'K...S.kK.k..S..k',low:'0...2..0...7.4..',chord:'5.......4.....2.',swing:.064,
  lead:['4..2..0..4..32..','43..20...7..6...','4..2..0..4..32..','..0..4.67....4..'],sound:['acid','keys','reed']},
 {kit:'K...K...K...K...',low:'0.0.70.4.2047.43',chord:'..2...2...2...2.',swing:.062,
  lead:['0.7..6..4..2....','0.7..6..9..6.4..','0.7..6..4..2....','...7..9..8..64..'],sound:['acid','organ','flare']},
 {kit:'K...C..k.kK.C...',low:'0..2..3.4..7.6..',chord:'4.....2..4......',swing:.2,
  lead:['...4..6..7..6.4.','2....30.........','...4..6..7..6.4.','2..3..4...6.....'],sound:['funk','keys','brass']},
 {kit:'K...K...K...K..k',low:'..0...0...0...24',chord:'..3....3...3..2.',swing:.015,
  lead:['..0.2.4.7.6.4.2.','..0.2.4.7.6.4.3.','..0.2.4.7.6.4.2.','..0.2.4.3.2.0...'],sound:['sub','silk','vibes']}
]
// Root, close keyboard voicing, and the diatonic notes available to the
// respond phrase. The last chord of each section turns back to C minor.
const changes=[
 [36,55,58,62,63], // Cm9
 [32,55,58,60,63], // Abmaj9
 [39,55,58,62,65], // Ebmaj9
 [34,53,56,60,62], // Bb9
 [29,56,60,63,67], // Fm9
 [31,55,58,62,65], // Gm7
 [34,53,58,60,63], // Bbsus
 [31,53,59,62,65]  // G7
]
const chart=[0,1,2,3,0,1,4,5, 0,3,1,2,4,1,6,7, 0,1,2,3,0,1,4,5, 1,2,4,3,0,1,4,7]
const scale=[0,2,3,5,7,8,10]
function pitch(key:number,degree:number){
 const root=changes[key][0]
 const start=scale.indexOf(root%12)
 const d=start+degree
 const step=scale[d%7]
 return root-root%12+Math.floor(d/7)*12+(key===7&&step===10?11:step)
}
type Hit=(voice:Patch,note:number,v:number,length:number,pan:number,late?:number)=>void
const digit=(s:string,k:number)=>s[k]==='A'?14:parseInt(s[k],10)

// Length & swing are in sixteenths. Levels are amplitudes before a gentle
// side-chain duck and the stereo master.
export function spin(track:number,step:number,stems:number,hit:Hit){
 const t=records[track],k=step%16,bar=Math.floor(step/16)%32
 const measure=bar%4,turn=measure===3,key=chart[bar]
 const lag=k%2?t.swing:0
 const reply=bar%8>=4,roll=bar%8===7&&k>=12
 if(stems&1){
  const part=t.kit[k],four=track===6||track===8
  if((part==='K'||part==='k')&&!(roll&&k>13))
   hit([0,3,4,8].includes(track)?'kick':'punch',36,part==='K'?.697:.547,3,0,lag)
  if(part==='S'||part==='C'||four&&k%8===4)
   hit(part==='S'?'snap':'clap',50,track===4?.267:.334,1.9,-.04,.055)
  if(k%2===0||k%4===1&&(track===5||track===1||track===3||reply&&turn)){
   const open=k%4===2&&(four||track===0||reply)
   hit(open?'ride':'hat',66,k%4===2?.106:k%2?.049:.065,open?2.13:.6,k%8<4?.384:-.22,lag+.021)
  }
  if((track===0||track===7||track===3)&&[3,6,11,14].includes(k))
   hit(track===7||k===6?'clave':'conga',k<10?59:55,k===11?.163:.087,1.39,k<10?-.46:.42,lag)
  if(roll||turn&&(k===13||k===15))hit('snap',52,roll?.069+(k-12)*.042:.073,.776,(k-13)*.18,lag)
  if(bar%8===0&&!k&&bar)hit('gong',64,.097,11,.22)
  if(bar%8===7&&k===8)hit('sweep',60,.127,8,0)
 }
 if(stems&2){
  const lo=digit(t.low,k)
  if(lo>=0){
   const pitch0=pitch(key,lo)
   const l=t.low.slice(k+1).search(/\d/)
   const len=l<0?16-k:l+1
   hit(t.sound[0],pitch0,k%4===0?.348:lo>=7?.221:.307,Math.min(len*.9,track===4?6:track===6?1.645:3.3),0,lag)
  }
 }
 if(stems&4){
  const gate=digit(t.chord,k)
  if(gate>0){
   for(let j=1;j<=4;j++){
    const midi=changes[key][j]+(j===1&&reply&&track!==2?12:0)
    const gain=(gate>10?.098:track===8?.096:.084)*(j===4?.91:1)
    hit(t.sound[1],midi,gain,gate,[-.3,.39,-.55,.24][j-1],lag+j*(track===7?.039:.009))
   }
  }
 }
 if(stems&8){
  const phrase=t.lead[measure],n=digit(phrase,k)
  if(n>=0){
   const until=phrase.slice(k+1).search(/\d/)
   const duration=until<0?16-k:until+1
   const answer=reply&&measure%2===1&&k>=7
   const note=pitch(key,n)+24+(answer&&n<4?12:0)
   const l=Math.min(duration,track===4?7:track===7?3.131:4.174)
   hit(t.sound[2],note,(k%2?.179:.191)*(track===7?1.17:1),l*(track===7?.674:.923),Math.sin(k*.671+bar)*.23,lag)
   if(track===7&&n>=4&&turn)hit('brass',note-12,.083,l*.52,-.34,lag+.042)
   if(track===2&&k===0)hit('flare',note-12,.084,l,.31,.014)
  }
 }
}
export function flourish(kind:number,hit:Hit){
 if(kind===1)for(let i=0;i<4;i++)hit('snap',50,.157+i*.056,.506,(i-1.5)*.29,.498*i)
 if(kind===2)hit('cut',60,.342,3,-.11)
 if(kind===3)hit('gong',64,.312,12,.12)
}
