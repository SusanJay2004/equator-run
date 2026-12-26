// The QA runner and the pixel audit share this mapping. Short folder
// names also keep the longest Windows screenshot paths manageable.
export const captureFolder={
 'street-play':'street','street-audio':'audio','bike-play':'bike',
 'street-life':'people','street-hands':'hands','street-resume':'interruption',
 'street-homes':'walkin','street-doors':'doors','shop-glass':'glass',
 'street-sills':'sills','street-portraits':'portraits','street-touch':'walkin-phone',
 'street-links':'address','street-mobile-links':'address-phone'
}

// Some distribution scripts report metrics instead of "Shot" log lines.
// List only the expected files. Globbing reusable directories would silently
// include abandoned attempts and error screenshots from previous runs.
const exported=[
 'street','photo','vertical','vertical-frame','dusk','actor','portrait','vehicle-1','vehicle-2',
 'paint','road','cockpit','map','merlion','cafe','motorbike','look','shoulder'
]
const room=['both','grid','invite','live']
export const fixedCaptures={
 'street-portraits':['lan','hami','mia','shen'],
 folder:['cafe','look','motorbike','shoulder','street'].map(k=>'folder-'+k),
 web:['preview-photo','preview-vertical',...[...exported,'resumed','title','phone-format','phone-map',
       'phone-nus','phone-print','phone-street','phone-turn'].map(k=>'web-'+k)],
 offline:exported.map(k=>'offline-'+k),
 prints:['web','offline'].flatMap(key=>['mix','peony','tide','wild=1'].map(k=>key+'-'+k)),
 preview:['desktop','gardens-844','merlion-1366','nus-320','sentosa-390','street-412','wide-fallback',
          'wide-merlion','wide-monitor','wide-nus','wide-robinson','wide-skypark','wide-street'],
 room:[...room,'start'],
 'room-dev':[...room,'custom','finish','greeting','signal','standings','visitor']
}

export function captureKeys(desktop,mobile){
 return [...new Set(['atlas','mobile-atlas','framing','framing-hand','story',...desktop,...mobile,
  'depth','cabins','passing',...Object.keys(captureFolder),...Object.keys(fixedCaptures)])]
}
