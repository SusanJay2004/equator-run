import {L} from './optics'
export const castStyles=[
 {name:'林岚',tag:'LAN',series:'MANTA',title:'蓝刃',height:.972,shape:.925,skin:0xf0b699,brow:0x301e28,hair:0x191a2b,dye:0x364b83,iris:0x58351e,base:0xf0f1eb,coat:0x101526,accent:0x1653ff,lit:0x2bdfff,band:0xf17834},
 {name:'哈米',tag:'HAMI',series:'FORGE',title:'焰尾',height:1.041,shape:1.077,skin:0xb4714c,brow:0x211421,hair:0x201622,dye:0x623e2f,iris:0x56311c,base:0xed4a1a,coat:0x222130,accent:0x161926,lit:0xffbe27,band:0xddd4ae},
 {name:'米娅',tag:'MIA',series:'ORCHID',title:'幽兰',height:.951,shape:.912,skin:0xc28464,brow:0x341c2a,hair:0x491b2c,dye:0xec4d50,iris:0x384e3a,base:0x181633,coat:0x090e14,accent:0xf94a81,lit:0xf4b1ff,band:0x23dfcb},
 {name:'沈渡',tag:'SHEN',series:'MONSOON',title:'白潮',height:1.058,shape:1.031,skin:0xe4a885,brow:0x33242b,hair:0x887c78,dye:0xe4ded5,iris:0x4c4942,base:0x222a31,coat:0x13151c,accent:0xb59162,lit:0xffe194,band:0xd7402a}
] as const
type Dyes='base'|'coat'|'accent'|'lit'|'band'
export type Silhouette=Omit<typeof castStyles[number],Dyes>&Record<Dyes,number>
export const M={face:200,eye:201,liner:202,brow:203,hair:204,roots:205,lash:206,braid:207,waterline:208,enamel:209}
export function actorLayers(root:import('three').Object3D,layer=L.people){
 root.traverse(o=>{o.layers.set(layer)})
}
