import {tape,timbres} from './fieldTapes'

// Render only once, on first use. Return the original sample arrays to keep
// memory use flat when the theatre and the driving game share this mixer.
for(let i=0;i<timbres.length;i++){
 const samples=tape(i)
 self.postMessage({i,samples},{transfer:[samples.buffer]})
}
