import {garland,exhibition} from './venues/exhibition'
import {terminalWorks} from './cruiseCentre'
import {vessel} from './tideline'
import {riverBridges} from './riverSpans'
import {goldenMile} from './amber'
import {koonSeng} from './koonSeng'
import {airportMarket} from './venues/foodHall'
import {odeon} from './venues/odeon'
import {hardCourts} from './venues/parkCourt'
import {guildRoof} from './venues/rooftopGym'
import {courtside} from './venues/courtside'
import {aquatic} from './venues/aquatic'
import {angsana} from './venues/angsana'
import {shells} from './venues/kampong'
import {toaPayoh} from './venues/neighbours'
import {terrace} from './venues/terrace'
import {Monuments} from './atelier'
import {marina} from './marina'
import {overpasses} from './viaduct'
import {skyResort} from './sands'
import {gardens} from './gardens'
import {lift,belvedere,skyDetail} from './skyPark'
import {PhotoWindow} from '../photoWindow'
import {marinaShow} from './marinaShow'
import {mistJets} from './embankment'
import {tropical} from './tropical'
import {collyer} from './collyer'
import {merlion} from './merlion'
import {sentosa} from './sentosa'
import {transit} from './transit'
import {nanyang,university} from './campus'
import {islandShops} from './bazaar'
import {gateway} from './gateway'
import {wakefront} from './surfBoard'
import {islandAir} from './beachLifts'
import {palawan} from './palawan'
import {changi} from './changi'
import {waterfront} from './waterfront'
import {siloso} from './siloso'
import {laupasat} from './laupasat'
import {chinatown} from './chinatown'
import {gelamTops} from './gelamTops'
import {sultan} from './sultan'
import {lanterns} from './lanterns'
import {kerbau} from './kerbau'
import {tuas} from './tuas'
import {berths} from './berth'
import {quay} from './quay'
import {roadside} from './speedSign'
import {nationalStadium} from './stadium'
import {autoService} from './serviceYard'
import {rescueApron} from './rescueApron'
import {southTower} from './southTower'
import {centralFire} from './centralFire'
import {resort} from './resort'
import {oceanarium} from './oceanarium'
import {mcCallum} from './canopy'
import {weave} from './weave'
export function signatureSites(m:Monuments,show:(m:Monuments)=>void=marinaShow){
 overpasses(m)
 guildRoof(m)
 hardCourts(m)
 skyResort(m)
 m.site(949,254,835,belvedere)
 m.site(949,254,388,skyDetail)
 waterfront(m)
 marina(m)
 m.site(804,-15,693,garland)
 m.site(804,-15,246,exhibition)
 gardens(m,lift)
 merlion(m);show(m);collyer(m);tropical(m)
 m.site(444,554,291,mistJets)
 sentosa(m)
 transit(m)
 nanyang(m)
 university(m)
 palawan(m)
 islandAir(m)
 wakefront(m)
 gateway(m)
 resort(m)
 centralFire(m)
 terminalWorks(m);vessel(m)
 southTower(m)
 oceanarium(m)
 weave(m)
 islandShops(m)
 siloso(m)
 laupasat(m)
 mcCallum(m)
 chinatown(m)
 sultan(m);gelamTops(m)
 lanterns(m)
 kerbau(m)
 berths(m);tuas(m)
 quay(m,PhotoWindow)
 riverBridges(m)
 nationalStadium(m)
 roadside(m)
 autoService(m)
 rescueApron(m)
 terrace(m)
 toaPayoh(m)
 shells(m)
 angsana(m)
 aquatic(m)
 courtside(m)
 odeon(m)
 airportMarket(m)
 koonSeng(m)
 goldenMile(m)
 changi(m)
}
