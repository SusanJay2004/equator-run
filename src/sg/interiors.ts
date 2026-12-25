// Replacements with a walkable interior use their real mesh for contact.
// The same list applies before rendering, for placement, routes and saves.
export const interiors={
 amber:[1077996305,1077996306,1077996307,...Array.from({length:11},(_,i)=>427133452+i)],
 airportMarket:[111610945],
 campus:[389084380,49968559,15522104],
 changi:[744520551],
 chinatown:[47298635,429674890,429674892,429674893,429674895,429674896,429674905],
 hill:[172368086],
 kerbau:[178436852],
 laupasat:[45098520,463863828,463863829,463863830,463863831,463863832,463863833,463863834,463863835],
 marina:[230082125],
 palawan:[163201852],
 tanjong:[116802861],
 quay:[9573323],
 sentosa:[116818197,165365230,171984328,445364429,...Array.from({length:8},(_,i)=>685029041+i),1530948612,1530948613,1530948614],
 stadium:[182827369],
 transit:[176839395,176839493,176839513,176839562,176839487]
}
export const openSites=new Set<number>(Object.values(interiors).flat())

// Twelve staggered, outward-tapering tutorial towers around a shared atrium.
export const pods=[
 [-18844,-6346,7.924,7],[-18833,-6346,7.052,8],[-18824,-6339,7.539,8],
 [-18823,-6326,8.523,7],[-18830,-6317,6.814,6],[-18837,-6313,6.56,7],
 [-18846,-6311,6.87,7],[-18856,-6308,8.23,8],[-18866,-6318,7.687,6],
 [-18865,-6328,7.623,7],[-18856,-6337,7.788,8],[-18854,-6345,6.322,6]
]
