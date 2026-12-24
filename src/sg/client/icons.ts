const signs:Record<string,string>={
 tape:'M2 6a1 1 0 0 1 1-1h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1ZM7 19l1-3h8l1 3M8 8a2 2 0 1 0 .01 0M16 8a2 2 0 1 0 .01 0M8 8h8M8 12h8',
 waves:'M2 7q2.5 2 5 0t5 0 5 0 5 0M2 12q2.5 2 5 0t5 0 5 0 5 0M2 17q2.5 2 5 0t5 0 5 0 5 0',
 wing:'M2 10q0-7 10-7t10 7Q12 5 2 10ZM2 10l10 11 10-11M9 9l3 12 3-12M10 21h4',
 chevrons:'M4 5l7 7-7 7M13 5l7 7-7 7',
 back:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',
 check:'M4 12l6 6L21 6',
 play:'M7 4l13 8-13 8Z',
 tab:'M4 5h16M4 12h16M4 19h16',
 close:'M5 5l14 14M5 19 19 5',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 restore:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
 tune:'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h10m4 0h4M9 4a2 2 0 1 0 .01 0M15 10a2 2 0 1 0 .01 0M15 16a2 2 0 1 0 .01 0',
 gamepad:'M7 5h10q3 0 4 4l1 7a2.65 2.65 0 0 1-4.6 2.2L15 15H9l-2.5 3.2A2.61 2.61 0 0 1 2 16l1-7q1-4 4-4ZM5.6 10H10M7.8 7.8v4.4m6.7-1.1h.3m2.5-2.5h.3',
 spot:'M19.8 10c0 5.4-7.8 12-7.8 12S4.2 15.4 4.2 10a7.8 7.8 0 1 1 15.6 0ZM12 7a3 3 0 1 0 .01 0',
 compass:'M12 2a10 10 0 1 0 .01 0M7 17l3-7 7-3-3 7Z',
 bus:'M7 2h10q3 0 3 3v12q0 3-3 3H7q-3 0-3-3V5q0-3 3-3ZM4 7h16M4 14h16m-13 3h2m6 0h2M7 20v2m10-2v2M12 7v7',
 train:'M5 17l-2 5m16-5 2 5M8 3h8a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm-4 8h16M12 3v8m-4 3.5h1m6 0h1',
 cable:'M2 6l20-4M12 4v5M8 9h8a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4ZM4 16h16M9 9v7m6-7v7',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
 car:'M3 11l2.7-6h12.6l2.7 6M2 12l2-2h16l2 2v6H2ZM5 18v2M19 18v2M5 14h3m8 0h3',
 avatar:'M12 2a4.7 4.7 0 1 0 .01 0M3 21c0-9.2 18-9.2 18 0H3Z',
 walk:'M14 2a1.7 1.7 0 1 0 .01 0M6 11l3-3 4-1 2.5 4 3.5 1m-6-5-3 8-4 6m5-7 5 2 1 5',
 heli:'M7 4h14M14 4v5M2 8l5 5h3a4 4 0 0 1 4-4h2l6 4q1 4-4 4h-7l-2-4m5 4v3m-5 0h11l2-1',
 boat:'M2 12h20l-4 6H6ZM5 12l2-6h8l4 6M9 6V3h4M2 21l5-1 5 1 5-1 5 1',
 camera:'M2 8h5l2-3h6l2 3h5v12H2ZM12 10a4 4 0 1 0 .01 0',
 globe:'M12 2a10 10 0 1 0 .01 0M2 12h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20Z',
 race:'M5 22V4c5-5 10 4 16-1v10c-6 5-11-4-16 1',
 home:'M2 11 12 2l10 9M5 10v11h5v-7h4v7h5V10',
 star:'M12 2l3 6.5 7 1-5 5 1.3 7-6.3-3.4-6.3 3.4 1.3-7-5-5 7-1Z',
 rain:'M5 14a4 4 0 1 1 1-8 6 6 0 0 1 11 1c6-1 7 7 1 7ZM8 17l-1 3m6-3-1 3m6-3-1 3',
 sun:'M12 7a5 5 0 1 0 .01 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 moon:'M9 3a9 9 0 1 0 12 12A9 9 0 0 1 9 3Z',
 timer:'M12 5a8.6 8.6 0 1 0 .01 0M12 9v5l3-2M9 2h6M19 7l2-2',
 book:'M5 21h15V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2ZM3 19q0-2 2-2h15M8 7h8m-8 4h5',
 zoom:'M10 3a7 7 0 1 0 .01 0M15 15l6 6',
 rewind:'M18 4 7 12l11 8V4ZM6 4v16',
 forward:'M6 4l11 8-11 8V4Zm12 0v16',
 target:'M12 5a7 7 0 1 0 .01 0M2 12h6m8 0h6M12 2v6m0 8v6',
 pause:'M8 5v14m8-14v14',
 lock:'M6 10h12v11H6ZM8 10V6a4 4 0 0 1 8 0v4m-4 5v2',
 copy:'M8 8h13v13H8ZM3 15V3h12',
 save:'M12 2v13l-4-4m8 0-4 4m-9 2v4h18v-4'
}
export function icon(name:string,stroke=1.84){
 const path=signs[name]||signs.spot
 return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+stroke+'" aria-hidden="true"><path d="'+path+'"/></svg>'
}
export function icons(root:ParentNode=document){
 for(const n of root.querySelectorAll<HTMLElement>('[data-icon]'))n.innerHTML=icon(n.dataset.icon!)
}
