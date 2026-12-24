import {Monuments} from './atelier'
import {marina} from './marina'
import {sands} from './sands'
import {gardens} from './gardens'
import {merlion} from './merlion'
import {sentosa} from './sentosa'
import {transit} from './transit'
import {nanyang,university} from './campus'
import {palawan} from './palawan'
import {changi} from './changi'
import {waterfront} from './waterfront'
export function signatureSites(m:Monuments){
 sands(m)
 waterfront(m)
 marina(m)
 gardens(m)
 merlion(m)
 sentosa(m)
 transit(m)
 nanyang(m)
 university(m)
 palawan(m)
 changi(m)
}
