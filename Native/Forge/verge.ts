import {fitting} from './streetDetail'
import {saveProp} from './prop'
import {Trim} from '../../src/sg/fixtures'
for(const kind of Object.values(Trim))saveProp('Verge'+kind,fitting(kind))
