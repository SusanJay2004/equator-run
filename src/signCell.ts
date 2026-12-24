import type {UV} from './geometry'
export const rows=32
export const wordmarkUV=(n:number):UV=>{
 const x=n%4*.25,y=1-Math.floor(n/4)/rows
 return [x+.001,y-.984/rows,x+.249,y-.016/rows]
}
