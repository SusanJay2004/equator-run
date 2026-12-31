import {jetHelmet} from '../../src/sg/riderHelmet'
import {saveProp} from './prop'

saveProp('StreetHelmet',[1,.046,.016].map((screen,level)=>({
 screen,parts:[{name:'Shell',mesh:jetHelmet(level),group:4}]
})))
