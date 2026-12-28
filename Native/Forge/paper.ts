// Static sign painters use Skia during export. No browser or canvas library
// is shipped to the simulation service. Photographic references remain
// file keys until the material atlas is assembled.
import * as T from 'three'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {createCanvas}=createRequire(resolve('Native/package.json'))('@napi-rs/canvas')
Object.assign(globalThis,{
 window:{SGMedia:{}},
 document:{createElement(type:string){
   if(type!=='canvas')throw Error('No offline element '+type)
   return createCanvas(1,1)
 }}
})
T.TextureLoader.prototype.load=function(url:string) {
 const t=new T.Texture()
 t.userData.art=url
 return t
}
