import {parentPort} from 'node:worker_threads'
import {analyse,type Request} from '../../src/xiangqiSearch'

parentPort!.on('message',({id,request}:{id:number,request:Request})=>{
 parentPort!.postMessage({id,move:analyse(request).move})
})
