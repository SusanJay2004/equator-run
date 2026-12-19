const paths={
 play:'M7 4l13 8-13 8V4z',next:'M4 12h15m-6-6 6 6-6 6',back:'M20 12H5m6-6-6 6 6 6',down:'M6 9l6 6 6-6',close:'M5 5l14 14M5 19 19 5',
 settings:'M4 5h7m4 0h5M4 12h3m4 0h9M4 19h9m4 0h3M11 3v4m-4 3v4m6 3v4',map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5zM9 3v16m6-14v16',
 pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0zM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z',
 compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM16 8l-2.5 5.5L8 16l2.5-5.5L16 8z',
 flag:'M5 21V4m0 1c5-5 9 4 15-1v10c-6 5-10-4-15 1',car:'M3 16v-5l2-1 2-5h10l2 5 2 1v5H3zm3-6h12M6 13h2m8 0h2M5 16v3h2v-3m10 0v3h2v-3',
 radio:'M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zm0 0 13-5M7 11h10m-3 5h3m-10 0h1',
 wave:'M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4',
 music:'M9 18V6l12-3v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 10l12-3',
 sea:'M4 16l-2-5 10-3 10 3-2 5M7 9V5h10v4M12 4V2M12 9v6M2 19q2-2 5 0t5 0t5 0t5 0',
 rescue:'M12 2a10 10 0 1 0 .01 0M10 6h4v4h4v4h-4v4h-4v-4H6v-4h4z',
 sound:'M3 9h4l5-5v16l-5-5H3V9zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3V9zm13 0 6 6m-6 0 6-6',
 camera:'M3 7h4l2-3h6l2 3h4v13H3V7zm13 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0z',
 full:'M9 4H4v5M15 4h5v5M4 15v5h5m6 0h5v-5',pause:'M7 5v14m10-14v14',
 speed:'M4 19a10 10 0 1 1 16 0M12 15l5-6m-5 7v-1M5 13h1m6-8v1m6 7h1',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',heart:'M20 10c0 4-8 10-8 10s-8-6-8-10a4.5 4.5 0 0 1 8-4 4.5 4.5 0 0 1 8 4Z',
 tune:'M5 15l9-9a5 5 0 0 1 6-3l-4 4 2 2 4-4a6 6 0 0 1-7 7l-8 8-3-1-1-2z',
 star:'M12 2l3 6.5 7 .9-5.2 4.8 1.5 7-6.3-3.6-6.3 3.6 1.5-7L2 9.4l7-.9z',
 check:'M4 12l5 5L20 6',trophy:'M7 4h10v7a5 5 0 1 1-10 0V4zM7 6H3a6 6 0 0 0 5 6m9-6h4a6 6 0 0 1-5 6m-4 4v4m-4 0h8',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',rain:'M6 15a5 5 0 1 1 1-10 7 7 0 0 1 13 5 3 3 0 0 1-2 5M9 14l-2 5m6-5-2 6m6-6-2 5',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0zM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 speedup:'M4 13l8-8 8 8M4 20l8-8 8 8',enter:'M20 5v10H4m6-6-6 6 6 6',
 book:'M4 3h6l2 2 2-2h6v16h-6l-2 2-2-2H4V3zm8 2v16',
 save:'M5 3h12l4 4v14H3V3h2zm2 0v6h9V3M7 21v-8h10v8',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',focus:'M2 12h4m12 0h4M12 2v4m0 12v4M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0z',
 retry:'M4 10a8 8 0 1 1 1 7M4 4v6h6',key:'M13 6a5 5 0 1 1-1 7l-7 7-3-3 2-2 2 1 1-3 3-3a5 5 0 0 1 3-4Z',
}
export type Icon=keyof typeof paths
export const icon=(name:Icon,size=20)=>'<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
export const logo=`<svg viewBox="0 0 44 32" width="43" height="31" fill="currentColor" aria-hidden="true"><path d="M0 26h33l-3 5H4zm5-7h34l-3 5H2zm6-7h33l-3 5H7zm6-7h18a13 13 0 0 1 7 5H13zm3-2a17 17 0 0 1 13 0z"/></svg>`
export const key=(s:string)=>'<kbd>'+s+'</kbd>'
