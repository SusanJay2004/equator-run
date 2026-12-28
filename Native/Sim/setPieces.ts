// IDs are persisted by the geometry tool and consumed by the native scene.
export const Prop={
 destination:0,chevron:1,gate:2,parkway:3,launch:4,buoyL:5,buoyR:6,raft:7,basket:8,cable:9,
 scanner:10,evidence:11,bay:12,police:13,portable:14,pennant:15,final:16,soar:17,
 stop:18,signal:19,orange:20,flag:21
} as const
export type Fixture=typeof Prop[keyof typeof Prop]
