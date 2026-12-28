import './paper'
import {loadCity} from '../../tools/sg/read'
import {carriage,screenGate} from '../../src/carriage'
import {panorama} from '../../src/sg/panorama'
import {trainLabel} from '../../src/sg/viaduct'
import {section,barrier,pod} from '../Sim/passengerKit'
import {signage} from '../Sim/harbour'
import {writeProp} from './kitWriter'
const print=trainLabel(signage(loadCity()).words)
let bytes=0
for(const line of [0,1]){
 for(const n of [-1,0,1]){
  const k=section(line,n)
  const a=carriage(line,n,print)
  bytes+=writeProp(k,[a.outside,a.fixed],[a.glass],194)
  bytes+=writeProp(k+1,[a.inside,a.detail])
  bytes+=writeProp(k+2,[a.left])
  bytes+=writeProp(k+3,[a.right])
  if(n)for(const [i,b] of a.names.entries())bytes+=writeProp(k+4+i,[b])
  bytes+=writeProp(k+6,[a.far])
 }
 const q=panorama(line)
 const id=pod(line)
 bytes+=writeProp(id,[q.outer,q.fixture],[q.glass],195)
 for(const [j,d] of q.doors.entries())bytes+=writeProp(id+1+j,[d.edge],[d.pane],195)
}
for(const leaf of [-1,1])bytes+=writeProp(barrier(leaf),[screenGate(leaf)])
console.log('Equator Express, Coast Express, HarbourFront and Sentosa Line',bytes,'bytes')
