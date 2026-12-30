import './paper'
import {freightLivery} from '../../src/sg/freightSteel'
import {join} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'

// The studio kit contains the finished sheet. Repaint from these vectors
// only after changing the names, serial stencils or colourways.
const dir=join(process.env.EQUATOR_WORK!,'Art')
mkdirSync(dir,{recursive:true})
const texture=freightLivery()
const sheet=texture.image
if(sheet.width!==2048||sheet.height!==2048)throw Error('Freight sheet format')
writeFileSync(join(dir,'T_Freight.png'),sheet.toBuffer('image/png'))
texture.dispose()
console.log('8 container liveries, both doors and side panels')
