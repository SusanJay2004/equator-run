import type {Marker} from './guidance'

/** One activity's display state shared by the simulation and native HUD. */
export type Moment={
 award?:string
 prompt?:string
 action?:string
 label?:string
 detail?:string
 header?:string
 body?:string
 meter?:number
 markers?:Marker[]
 heat?:number
}
