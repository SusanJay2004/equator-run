import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {newRun,restoreJourney} from '../../src/sg/book'

/** Use the previous SG-4 file format. Never read unrelated browser
 * profiles. A damaged file stays in place and is never auto-saved over. */
export class StorageSlot{
 readonly file:string
 blocked=false
 error=''
 constructor(readonly dir:string,readonly readonlyMode=false){
  this.file=join(dir,'Journey.json')
 }
 read(){
  if(this.readonlyMode)return newRun()
  try{
   if(!existsSync(this.file))return newRun()
   if(statSync(this.file).size>8_388_608)throw Error('Unexpected save size')
   return restoreJourney(readFileSync(this.file,'utf8').replace(/^\ufeff/,''))
  }catch(e){
   this.error=String(e)
   this.blocked=true
   return newRun()
  }
 }
 write(text:string){
  if(this.readonlyMode||this.blocked)return false
  const temp=this.file+'.'+process.pid+'.tmp'
  try{
   mkdirSync(this.dir,{recursive:true})
   writeFileSync(temp,text,{encoding:'utf8',flush:true})
   if(readFileSync(temp,'utf8')!==text)throw Error('Write verification failed')
   renameSync(temp,this.file)
   this.error=''
   return true
  }catch(e){this.error=String(e);return false}
 }
}
