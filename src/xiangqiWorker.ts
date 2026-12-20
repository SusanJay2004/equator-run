import {analyse,Request} from './xiangqiSearch'

self.onmessage=(e:MessageEvent<{id:number,request:Request}>)=>{
 const {id,request}=e.data
 self.postMessage({id,choice:analyse(request)})
}
