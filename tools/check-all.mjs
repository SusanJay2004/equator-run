import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {createWriteStream} from 'node:fs'
import {finished} from 'node:stream/promises'
import {createHash} from 'node:crypto'

// Exercise the shipped HTML in the browser, one context at a time. Driving,
// rhythm and rescue timing in these suites depends on real animation frames.
const {scripts,version}=JSON.parse(await readFile('package.json','utf8'))
const tests=new Map(Object.entries(scripts).filter(([name,cmd])=>name!=='test:all'&&name.startsWith('test:')&&/^node tools\/check-[a-z]+\.mjs$/.test(cmd))
 .map(([name,cmd])=>[name.slice(5),cmd.split(' ')[1]]))
const selected=process.argv.slice(2)
const plan=selected.length?[...new Set(selected)]:[...tests.keys()]
for(const name of plan)if(!tests.has(name))throw Error('Unknown test '+name)
const folder='output/regression-'+Date.now()
await mkdir(folder,{recursive:true})
const fingerprint=async()=>createHash('sha256').update(await readFile('index.html')).digest('hex')
const sha256=await fingerprint()
const results=[]
const report=async()=>writeFile(folder+'/report.json',JSON.stringify({version,sha256,plan,results},null,2)+'\n')
console.log('Equator Run',version,folder,sha256)
await report()
for(const name of plan){
 const start=Date.now()
 const log=createWriteStream(folder+'/'+name+'.log')
 console.log(new Date().toISOString(),name,'started')
 const task=spawn(process.execPath,[tests.get(name)],{stdio:['ignore','pipe','pipe'],windowsHide:true})
 task.stdout.pipe(log,{end:false})
 task.stderr.pipe(log,{end:false})
 const code=await new Promise((resolve,reject)=>{
  task.once('error',reject)
  task.once('close',(code,signal)=>resolve(signal||code))
 })
 log.end()
 await finished(log)
 const seconds=Math.round((Date.now()-start)/100)/10
 results.push({name,code,seconds})
 console.log(name,code===0?'PASS':'FAIL',seconds+'s')
 await report()
 if(code!==0)process.exitCode=1
}
if(await fingerprint()!==sha256)throw Error('Release HTML changed during testing')
console.log(results.filter(test=>test.code===0).length+'/'+plan.length+' passed')
