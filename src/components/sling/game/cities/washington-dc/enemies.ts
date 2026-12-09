import type { Ctx, EnemyDef } from '../../api';
import {sprite} from '../../pix';
// All silhouettes face right; the wing fold/extension and changing profile of the helmet
// do the animating rather than sliding a rigid drawing up and down.
const birdInk={k:1,a:14,b:15,c:42,d:43,w:18,n:22,g:23,p:26,h:9,e:11};
const pigeon=[
 ['            kkk   ','           kdbc k ','           kdbkehk','           knggkk ',' kkkaaaa  kpnngk  ','  kabbbakbccggk   ','   kadddbddcbk    ','    kabbcbcbk     ','     kackkkk      ','      kkkh h      ','       hh  hh     '],
 ['    kkk     kkk   ','   kddbk   kdbck  ','   kdddbk  kdbkehk','    kddbak knggkk ','     kcbbakpnngk  ','  kkakbccbbdggk   ','   kabbbccddcbk   ','    kkabcbbbk     ','      kkkkkk      ','        h h       ','        hh hh     '],
 ['            kkk   ','           kdbck  ','           kdbkehk','          kknggkk ','  kkk    kcpnngk  ','   kabkkcbcddgk   ','    kabbdbdcbk    ','     kbbdbcbk     ','     kbbddbk      ','      kbddk       ','       kbk        '],
];
const riderInk={k:1,a:14,b:15,h:32,s:33,c:23,w:10,e:11,n:19,g:22,t:27,l:42,v:13,y:9};
const tourist=[
 '       kkkkk       ','      kccwwwk      ','      kncccgkk     ','       khsksk      ','       khsssk      ','      kknhhk       ','     kcccgk        ','    kccggkkk       ','    kccgkksskk  kk ','    kgggtkkhsskkwk ','    kkggtk kkhwwkk ','     kvvvk     kvk ','     kavvak    kvk ','      kallk    kvk ','      kklak    kvk ','        kaks   kak ','        kkwwk kak  ','    kkkkkkkkkkkk   ','   kbaaakvcccvk    ','  kbvllvakkkkk     ','  kavkkvak         ','  kallbaak         ','   kaaaak          ','    kkkk           ',
];
const wheel= ['   kkkkk   ','  kbaaabk  ',' kbvllvvak ',' kavkaavak ',' kavallvak ','  kaaaaak  ','   kkkkk   '];
export const enemies:Record<string,EnemyDef>={
 j:{w:13,h:10,behavior:'swooper',speed:20,stompable:true,paint(g:Ctx,x,y,f,face,_t,dead){const anim=[0,1,2,1][Math.abs(Math.floor(f))%4];g.save();g.translate(Math.round(x),Math.round(y));if(dead)g.scale(1,.34);sprite(g,pigeon[anim],birdInk,-9,-11,face<0);g.restore();}},
 r:{w:14,h:23,behavior:'roller',speed:27,stompable:true,paint(g:Ctx,x,y,f,face,_t,dead){g.save();g.translate(Math.round(x),Math.round(y));if(dead)g.scale(1,.35);if(face<0)g.scale(-1,1);sprite(g,tourist,riderInk,-9,-24-(Math.floor(f/3)%2));sprite(g,wheel,riderInk,-8,-7,(f&1)!==0);g.restore();}},
};
