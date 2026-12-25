import {Monuments} from './atelier'
import {springLot,greenLot,oasiaLot} from './gardenDeck'
import {spring} from './capitaSpring'
import {green} from './capitaGreen'
import {oasia} from './oasia'

export function tropical(m:Monuments){
 m.omit([springLot-1,springLot,greenLot,oasiaLot])
 m.site(-223,235,4252,spring,'flora-spring')
 m.site(-215,464,3791,green,'flora-green')
 m.site(-852,1119,3543,oasia,'flora-red')
}
