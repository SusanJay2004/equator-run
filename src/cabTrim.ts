import {Batch,S} from './geometry'
import {panel} from './steel'
export function linings(){
 const interior=new Batch(),jamb=new Batch()
 const dark=0x1b2836,trim=0x4a6171
 panel(interior,[-.852,.648,-.366],.092,.628,.865,.029,dark,S.rubber)
 panel(interior,[-.796,.669,-.353],.073,.399,.753,.028,trim,S.cloth)
 interior.box(-.779,.687,-.219,.115,.054,.522,0x1b232b,S.rubber)
 interior.box(-.72,.706,-.194,.014,.017,.372,0xf4b35e,S.lamp)
 interior.box(-.761,.815,-.37,.028,.027,.172,0xc1d7db,S.chrome)
 interior.box(-.825,.975,-.381,.146,.03,.923,0x10181e,S.rubber)
 for(const z of [-.824,.069])interior.box(-.911,.652,z,.164,.645,.033,0x354457,S.rubber)
 interior.box(-.902,.314,-.379,.114,.043,.909,dark,S.rubber)
 interior.box(-.834,.436,-.247,.054,.052,.381,0x131c2d,S.rubber)
 interior.beam([-.853,1.002,.083],[-.783,1.391,.083],.039,0x203237)
 interior.beam([-.802,1.388,-.397],[-.783,1.391,.083],.028,0x203237)
 interior.beam([-.89,1.003,-.832],[-.802,1.388,-.397],.022,0x1e2d3a)
 jamb.box(-.789,.287,-.365,.326,.062,1.037,dark,S.rubber)
 jamb.box(-.884,.317,-.382,.064,.026,.76,0xbdced5,S.chrome)
 jamb.box(0,.261,-.21,1.658,.044,1.341,0x152135,S.rubber)
 for(const z of [-.862,.111])jamb.box(-.852,.625,z,.197,.688,.071,dark,S.rubber)
 return [interior.geometry(),jamb.geometry()]
}
