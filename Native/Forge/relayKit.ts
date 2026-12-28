import {Batch,S} from '../../src/geometry'
import {cassette,falcon,marker,scanner,walkway,winchShip} from '../../src/relayArt'
import {writeProp} from './kitWriter'
import {bake,convert,studio} from './bake'
let bytes=0
const h=winchShip(studio),u=falcon(studio)
for(const [j,item] of [walkway(studio,false),walkway(studio,true),cassette(studio),marker(studio),
 ...[0,1,2,3].map(t=>scanner(studio,t))].entries()){
 bytes+=writeProp(167+j,[convert(item.geometry)])
}
bytes+=writeProp(175,bake(h.hull,[h.blade,h.tail]))
bytes+=writeProp(176,bake(h.blade))
bytes+=writeProp(177,bake(h.tail))
bytes+=writeProp(178,bake(h.grip))
bytes+=writeProp(179,[convert(h.cable.geometry,undefined,0x585f66,S.railSteel)])
bytes+=writeProp(180,[convert(u.body.geometry)])
bytes+=writeProp(181,bake(u.rotors[0]))
bytes+=writeProp(182,[],[convert(u.beam.geometry,undefined,0x96f9ff)],200)
const b=new Batch()
b.ring([0,0,0],1,.017,0x37edff,S.strip,42)
bytes+=writeProp(183,[b])
console.log('Midnight relay / '+bytes)
