import type { CityPack } from '../../api';
import {map,legend,rooms,entities} from './map';
import {enemies} from './enemies';
import {paintTile,paintDecor} from './tiles';
import {sky,layers} from './backdrop';
const dc:CityPack={id:'washington-dc',title:'Plum Hour · The National Mall',accent:29,map,legend,rooms,entities,enemies,paintTile,paintDecor,sky,layers,
 music:{bpm:102,voices:['D5 - A4 - F4 G4 A4 - C5 - A4 G4 E4 - - - F4 - A4 C5 D5 - E5 - D5 - A4 - G4 - - -','D3 - - A3 - - D4 - C3 - - G3 - - C4 - F3 - - C4 - - F4 - G3 - D4 - A3 - - -']}};
export default dc;
