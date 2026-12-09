import type {EnemyDef} from '../../api';
import {sprite} from '../../pix';
// Callinectes sapidus: serrated oval shell, tangerine claw tips, bright blue chelipeds and paddle feet.
// 25px from tip to tip; only the 12x7 centre of the carapace hurts. Visually busy claws are forgiven.
const crabKeys={k:12,d:19,c:21,C:22,b:14,B:35,h:23,s:17,p:32,P:33,e:11,u:10};
const scuttleA=[
'                         ',
'                         ',
'  PPp                pP  ',
' kP kB    ek  ek    Bk Pk',
'  pBBk  kkCkkkCkk  kBBpk ',
'   kBBkkCsChsChsCkkBBk   ',
'    kBkhhhCCCChhCCkBk    ',
' kkkBkdCCcCCCCccCCdkBkkk ',
'kBBk kkdcCccCcccddk kkBBk',
'  Bkkkkkddddddddkkk kB   ',
' kkBk   dkd  dkd   kBkk  ',
'kBBBk  kBBk kBBk   kBBBk ',
];
const scuttleB=[
'                         ',
'                         ',
'                         ',
'   PPp    ek  ek    pPP  ',
'  kP Bk kkCkkkCkk  kB Pk ',
'   pBBkkCsChsChsCkkBBpk  ',
'    kBkhhhCCCChhCCkBk    ',
'   kBkdCCcCCCCccCCdkBk   ',
'  kBBkkdcCccCcccddkkBBk  ',
' kkBk kkddddddddkk  kBkk ',
'kBBkk  dkd  dkd     kkBBk',
'       BBk  kBB          ',
];
const warn=[
' p  P               P  p ',
' kP p               p Pk ',
' kPBB    ek   ek    BBPk ',
'  kBBk  kkCkkkCkk  kBBk  ',
'   kBBkkCsChsChsCkkBBk   ',
'    kBkhhhCCCChhCCkBk    ',
'    BkdCCcCCCCccCCdkB    ',
'  kkBkkdcCccCcccddkkBkk  ',
' kBBk kkddddddddkk  kBBk ',
'  kBk  dkd   dkd    kBk  ',
' kBBk  BBk   kBB    kBBk ',
];
const strike=[
'                         ',
'                    pP   ',
'           ek ek   pP   p',
'       kkkkckkckkkBBkkkkP',
'     kkCCCCshCCCCsBBBBBpk',
' kkkkBdhhhCCCCcccCdk     ',
'kBBBkkdcCCccCcccddkBBBkk ',
'   kkBkddddddddddkkkBBk  ',
' kBBBkkBBk  kBBk kBkk    ',
];
const flipped=[
'   Bk    kB   Bk   kB    ',
'    kBk   Bk kB  kBk     ',
' pP  kBkkkdkkdkkkBk  Pp  ',
'  pBBkkuPPuuuuPPukkBBpk  ',
'    kkkuuuPPPPuuukk      ',
'    kBuPppppPPppPudk     ',
'   kdPPPPuuPuuPPPPddk    ',
'     kkddPPPPPPddkk      ',
'        kkkkkkkk         ',
];
const gullKeys={k:12,a:14,b:16,c:18,h:11,p:32,y:33,e:1};
const gulls=[[
'   kk         kk       ','   khk       khk       ','    khk     kchk       ','     kck   kchhk       ','      kck kchhk  kkk   ','      kbbkchhk  khehk  ',' kkkk kbbchhkkkkchhhyy ','  kcckbcchhhhhhhhhcyyp ','   kbbccccccccccck     ','     kkaaaaaaakk       ','        kkppk          '],[
'                       ','                       ','                       ','                       ','                kkk    ',' kkkk   kkkkk  khehk   ','  kcckkkccchkkkchhhyy  ','   kbbccccchhhhhhhcyp  ','    kkacccbcccccck     ','     kkkbchhaakk       ','          kcchk        ','           kcck        ','             kkk       '],[
'                       ','                       ','   kkkkk               ','    kcccak             ','     kbbccakk    kkk   ','      kbbccchkk khehk  ','  kkkk kbcchhhkkchhhyy ','   kcckccchhhhhhhhcyyp ','    kbbcccccccccck     ','      kkaaaaaakk       ','         kkppk         ']];
export const enemies:Record<string,EnemyDef>={
 b:{w:12,h:7,behavior:'crab',speed:19,stompable:true,paint(g,x,y,f,dir,_t,dead){const phase=f%24,pose=dead?flipped:phase>=16&&phase<20?strike:phase>=10&&phase<16?warn:(phase>>1)%2?scuttleB:scuttleA;sprite(g,pose,crabKeys,Math.round(x)-12,Math.round(y)-pose.length,dir<0)}},
 v:{w:16,h:8,behavior:'swooper',speed:36,stompable:true,paint(g,x,y,f,dir,_t,dead){if(!dead){const frame=gulls[[0,2,1,2][f%4]];sprite(g,frame,gullKeys,Math.round(x)-11,Math.round(y)-9,dir<0)}}}
};
