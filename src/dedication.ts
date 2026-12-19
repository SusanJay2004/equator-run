// "Paper lanterns" — five variations in A at 120 bpm. Notes are in MIDI
// numbers. Each tuple starts a new two-second bar.
const voicings=[
 [30,52,57,61,68], // F#m9
 [26,50,57,61,66], // Dmaj7
 [33,52,57,61,71], // Aadd9
 [28,52,59,66,68], // Eadd9
 [35,54,57,62,69], // Bm7
 [25,52,56,59,64], // C#m7
 [28,52,57,59,66], // Esus
 [33,52,57,61,64]
]
const changes=[
 1,1,2,3,0,0,4,6,
 0,1,2,3,0,1,4,6,
 1,3,5,0,4,2,1,6,
 2,5,0,1,4,5,1,3,
 1,3,2,0,4,6,7,7
]
const hook=[
 [76,0,0,73,0,0,69,0,71,0,0,0,73,0,76,0],
 [78,0,0,0,0,76,0,0,73,0,0,0,0,0,71,0],
 [69,0,0,0,73,0,76,0,81,0,0,0,80,0,0,0],
 [76,0,0,0,0,0,0,0,0,71,0,73,0,0,0,0],
 [78,0,0,76,0,0,73,0,69,0,0,0,73,0,76,0],
 [81,0,0,0,0,80,0,0,76,0,0,0,73,0,0,0],
 [74,0,0,0,78,0,81,0,85,0,0,0,83,0,0,0],
 [81,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
]
export function dedication(i:number){
 const bar=Math.floor(i/16),movement=bar>>3,k=i%16
 const chord=voicings[changes[bar]],closing=bar>=38
 const a=movement===1||movement===4
 return {
  k,bar,movement,chord,
  melody:closing?(k===0&&bar===38?81:0):bar<2?0:hook[bar%8][k],
  bell:!closing&&(a?k%2===0:k%4===0)?chord[[2,4,1,3,2,4,3,1][k>>1]]+12:0,
  bass:!k||(!closing&&a&&[6,9,14].includes(k))?chord[0]+(k===9?12:0):0,
  kick:!closing&&(a?k%4===0:movement===2?k===0||k===6||k===8:false),
  drum:!closing&&bar>=4&&movement!==3&&(k===4||k===12),
  cymbal:!closing&&a&&k%4===2,hit:k===0&&bar%8===0||i===608
 }
}
