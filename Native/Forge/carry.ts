import {handheld} from './handheld'
import {saveProp} from './prop'

for(const {name,mesh} of handheld()){
 saveProp(name,[{screen:1,parts:[{name:'Trim',mesh}]}])
}
