import {RidgeMarkers} from './ridgeMarkers'
import {Display,FINE} from './render'
import * as district from './roofs'
import {cardGoal,roofPath} from './roofGuide'

export class RooftopView extends RidgeMarkers{
 constructor(d:Display){super(d,{...district,cardGoal,roofPath},FINE)}
}
