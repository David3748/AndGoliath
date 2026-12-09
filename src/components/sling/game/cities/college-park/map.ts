// College Park's course: 220 x 24 tiles in ten rooms (see DESIGN.md). Street level is row 21.
// Built by /tmp/proto-52a2/s2/collegepark/build-map.mjs from hand-placed features; x tens on the ruler.
import type { Entity } from '../../api';
export const W = 220, H = 24, GY = 21;
export const MAP: string[] = [
 //0         1         2         3         4         5         6         7         8         9         0         1         2         3         4         5         6         7         8         9         0         1         
  '............................................................................................................................................................................*..*............................................', //  0
  '.............................................................................................................................................................................YY.............................................', //  1
  '.............................................................................................................................................................................YY.............................................', //  2
  '.............................................................................................................*...............................................................WW.............................................', //  3
  '...........................................................................................................**.**...........................................................*.VV.*...........................................', //  4
  '......................................................................................................................................................................**.....VV.............................................', //  5
  '.........................................................................................................HHHHHHHH..........................................................l.WW.l...........................................', //  6
  '.......................................................................................................*.12345678.*.................................................../Z\\...WWWW............................................', //  7
  '.........................................................................................................HHHHHHHH..................................................../ZZZ\\..WWWW............................................', //  8
  '.......................................................................................................*.HHHHHHHH.*................................................./ZZZZZ\\.CWWW..*.....................................BBBB', //  9
  '..............................................................................................................................*..................................../ZZZZZZZ\\WWWW........................................BOBO', // 10
  '....................................................**o.....................................................................*...*...........................*.......BUBUBUBBWWWW........................................BBBB', // 11
  '..............................................**...............................................*.*.....hhhhhhhhhhhhhh...hhh........................*.*...........K..BBBBBBBBWWWW........................................BBBB', // 12
  '........................................*........nnn...................o................................x..|.....x...............eeeee........................LLLLLLLLLLLLLLLLLLLLLLLL........*.......*.................BOBO', // 13
  '.........*..........................**....mmmI.................................................BBBBB....x..|.....x................t...........llll............LLLLLLLLLLLLLLLLLLLLLLLL.......*.*...j....................BBBB', // 14
  '........*.*........................nnnn......I....I.............**.....*.......................BOBOB....x..|.....x................t..*..........I.......eeeeeeLLLLLLLLLLLLLLLLLLLLLLLL...j......eeeee...................BBBB', // 15
  'o............*...............*..............?I....I............cccc..*...*....................*BBBBB....x..|.....x................t.........*...I........t....LLLLLLLLLLLLLLLLLLLLLLLL..eeeee.....t............**.......BOBO', // 16
  '............?.?..*.........*...*....II.......I....I.*..........I..I......................!.....BOBOB.!..x..|.....x................t.............I........t....LLLLLLLLLLLLLLLLLLLLLLLL....t...?...t...........*.........BBBB', // 17
  '................bbb.................II.......I....I............I..I..........................BBBBBBB....x..|.....x................t=========....I........t....LLLLLLLLLLLLLLLLLLLLLLLL....t.......t...................MMMMMM', // 18
  'MM......aa......I.I.................II.......I....I...........PPPPPP........PPPP..........*..BBBBBOB....x..|.....x................t.............I........t....LLLLLLLLLLLLLLLLLLLLLLLL....t.......t..............G...MMMMMMM', // 19
  'MM..@...........I.I......v......v.q.II......ff.z..I...........PPPPPP........PPPP...K..M....*.BBBBBBB....x..|.....x................t.............I........t....LLLLLLLLLLLLLLLLLLLLLLLL....tu.q.u..t..u...........M..MMMMMMMM', // 20
  'SSSSSSSSSSSSSSSSSSSSSSSSSS......SSSSSSSSAAAAffAAA......SSSSSSSPPPPPP........PPPPLLLLLLLLLLL.*FkkkLLLLLLLLLLLLLLLLx................t.............I........t....LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', // 21
  'SSSSSSSSSSSSSSSSSSSSSSSSSS......SSSSSSSSAAAAffAAA~~~~~~SSSSSSSPPPPPP~~~~~~~~PPPPLLLLLLLLLLL..FkkoLLLLLLLLLLLLLLLLx~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~LLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', // 22
  'SSSSSSSSSSSSSSSSSSSSSSSSSSDDDDDDSSSSSSSSAAAAffAAAwwwwwwSSSSSSSPPPPPPwwwwwwwwPPPPLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLxwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLL', // 23
];
/** The rooms, in order: x, y, w, h in tiles; (sx, sy) is where David respawns (feet on row sy). */
export const ROOMS: Entity[] = [
  {kind:'room',name:'Knox Rd',x:0,y:12,w:20,h:12,sx:4.5,sy:20},
  {kind:'room',name:'The trench',x:20,y:12,w:20,h:12,sx:21.5,sy:20},
  {kind:'room',name:'Route 1',x:40,y:12,w:20,h:12,sx:40.5,sy:20},
  {kind:'room',name:'The station',x:60,y:12,w:20,h:12,sx:60.5,sy:20},
  {kind:'room',name:'Stamp',x:80,y:12,w:20,h:12,sx:82.5,sy:20},
  {kind:'room',name:'The water tower',x:100,y:0,w:20,h:24,sx:101.5,sy:20},
  {kind:'room',name:'Campus Creek',x:120,y:0,w:20,h:24,sx:121.5,sy:11},
  {kind:'room',name:'Campus Creek, the footbridge lamp',x:140,y:0,w:20,h:24,sx:143.5,sy:13},
  {kind:'room',name:'Memorial Chapel',x:160,y:0,w:20,h:24,sx:160.5,sy:12},
  {kind:'room',name:'McKeldin Mall',x:180,y:12,w:20,h:12,sx:180.5,sy:12},
  {kind:'room',name:'Testudo',x:200,y:12,w:20,h:12,sx:201.5,sy:20},
];
export const TUNNELS: string[] = [
  'QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ',
  'QQQQ......QQQ............QQ......QQ...........QQ...........Q',
  'QQQQ......QQQ............QQ..*...QQ...........QQ...........Q',
  'Q.........QQQ..............*...*.QQ...........QQ.....o.....Q',
  'Q............................QQ...............QQ..*.ggg....Q',
  'Q......**...**..........*....QQ..............*...*.........Q',
  'Q............................QQ...*.........*..............Q',
  'Q............................QQ............................Q',
  'Q.@..........................QQ............................Q',
  'QQQQQQppppppppppQQQQQQQQpppppppppppppQQQQQQQpppppppppppQQQQQ',
  'QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ',
  'QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ',
];
export const TUNNEL_ENTITIES: Entity[] = [
  {kind:'room',x:0,y:0,w:20,h:12,sx:2.5,sy:8},
  {kind:'room',x:20,y:0,w:20,h:12,sx:21,sy:8},
  {kind:'room',x:40,y:0,w:20,h:12,sx:41,sy:8},
  {kind:'door',x:57,y:8,to:'back'},
  {kind:'blink',x:6,y:7,w:3,period:2.4,phase:0,duty:0.6,tile:'valve'},
  {kind:'blink',x:11,y:7,w:3,period:2.4,phase:0.5,duty:0.6,tile:'valve'},
  {kind:'blink',x:24,y:7,w:2,period:2,phase:0,duty:0.5,tile:'valve'},
  {kind:'blink',x:33,y:7,w:2,period:2,phase:0.5,duty:0.5,tile:'valve'},
  {kind:'blink',x:50,y:7,w:2,period:1.6,phase:0.25,duty:0.5,tile:'valve'},
  {kind:'decor',x:9,y:8,name:'steam'},
  {kind:'decor',x:27,y:8,name:'steam'},
  {kind:'decor',x:35,y:8,name:'steam'},
  {kind:'decor',x:51,y:8,name:'steam'},
  {kind:'decor',x:6,y:3,name:'bulb'},
  {kind:'decor',x:17,y:4,name:'bulb'},
  {kind:'decor',x:31,y:1,name:'bulb'},
  {kind:'decor',x:44,y:3,name:'bulb'},
  {kind:'decor',x:56,y:3,name:'bulb'},
  {kind:'decor',x:57,y:1,name:'hatch'},
  {kind:'sign',x:3,y:8,text:'Everyone says the tunnels are sealed. Everyone has a friend who went in.'},
];
export const ENTITIES: Entity[] = [
  {kind:'sign',x:17,y:20,text:'The 104. Always late, always there.'},
  {kind:'decor',x:11,y:20,name:'hydrant'},
  {kind:'decor',x:6,y:20,name:'lamp'},
  {kind:'decor',x:35,y:15,name:'board_turtle'},
  {kind:'conveyor',x:40,y:21,w:4,speed:-2.5,tile:'lane_w'},
  {kind:'conveyor',x:46,y:21,w:3,speed:2.5,tile:'lane_e'},
  {kind:'mover',x:48,y:19,w:3,path:[5,0],period:3.4,tile:'bus'},
  {kind:'decor',x:44,y:18,name:'signal'},
  {kind:'decor',x:49,y:13,name:'board_bagel'},
  {kind:'decor',x:42,y:15,name:'signal_hang'},
  {kind:'train',x:60,y:18,w:4,speed:6,period:3.34,tile:'purpleline'},
  {kind:'decor',x:62,y:19,name:'catenary'},
  {kind:'decor',x:68,y:19,name:'stub_l'},
  {kind:'decor',x:75,y:19,name:'stub_r'},
  {kind:'sign',x:65,y:18,text:'Purple Line: testing. Opening soon. (Still.)'},
  {kind:'decor',x:86,y:19,name:'testudo'},
  {kind:'sign',x:87,y:20,text:'Rub his nose for luck. In finals week there is a line.'},
  {kind:'door',x:88,y:20,to:'tunnels'},
  {kind:'decor',x:88,y:20,name:'manhole'},
  {kind:'decor',x:104,y:13,name:'braces'},
  {kind:'decor',x:105,y:5,name:'tank_cap'},
  {kind:'decor',x:109,y:5,name:'beacon'},
  {kind:'decor',x:103,y:11,name:'flag'},
  {kind:'decor',x:116,y:11,name:'flag'},
  {kind:'wind',x:100,y:0,w:20,h:21,fx:-180,fy:0,period:3},
  {kind:'decor',x:144,y:14,name:'lamp_top'},
  {kind:'wind',x:120,y:0,w:38,h:22,fx:-120,fy:0,period:2.6},
  {kind:'sign',x:137,y:17,text:'You fed the ducks here once. The ducks were not grateful.'},
  {kind:'decor',x:173,y:0,name:'vane'},
  {kind:'wind',x:160,y:0,w:20,h:12,fx:240,fy:0,period:2.2},
  {kind:'decor',x:183,y:20,name:'lamp'},
  {kind:'decor',x:198,y:20,name:'lamp'},
  {kind:'sign',x:204,y:20,text:'Stunningly unexceptional. You will miss it anyway.'},
  {kind:'decor',x:202,y:20,name:'bench'},
  {kind:'decor',x:211,y:17,name:'portico'},
];
