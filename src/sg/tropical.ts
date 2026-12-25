import {Monuments} from './atelier'
import {springLot,greenLot,oasiaLot} from './gardenDeck'
import {spring,springSkyline} from './capitaSpring'
import {green,greenSkyline} from './capitaGreen'
import {oasia,oasiaSkyline} from './oasia'

export function tropical(m:Monuments){
 m.omit([springLot-1,springLot,greenLot,oasiaLot])
 m.site(-223,235,4252,spring,'flora-spring',{swapAt:752,draw:springSkyline})
 m.site(-215,464,3791,green,'flora-green',{swapAt:723,draw:greenSkyline})
 m.site(-852,1119,3543,oasia,'flora-red',{swapAt:692,draw:oasiaSkyline})
}
