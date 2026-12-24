import {RidgeHUD} from './ridgeHUD'
import {RoofAtlas} from './roofAtlas'
export class RoofHUD extends RidgeHUD{
 constructor(){super(node=>new RoofAtlas(node))}
}
