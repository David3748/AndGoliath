/** Shot lighting, not a whole-frame filter. Sky, depth plates and actor share these inks. */
export interface ColorScript {
  sky: [string, string, string, string]; // ground/horizon -> open sky, in atlas coordinates
  distant: [string, string];
  haze: string;
  key: string;
  shade: string;
  deep: string;
  rim: string;
  warm: string;
}
export const COLOR_SCRIPT: Record<string, ColorScript> = {
  Copenhagen: {
    sky: ['#0b1c2a', '#405065', '#252748', '#091a30'],
    distant: ['#40596b', '#2c4157'], haze: '#516575',
    key: '#ffce9d', shade: '#4b597b', deep: '#14243a', rim: '#9dcddd', warm: '#eb9776',
  },
  'College Park': {
    sky: ['#2c2940', '#b17b72', '#696b8b', '#25334d'],
    distant: ['#9d7b88', '#6c657d'], haze: '#b7a2a4',
    key: '#ffe1b6', shade: '#615376', deep: '#302c48', rim: '#c6d0e3', warm: '#df9270',
  },
  night: {
    sky: ['#1b2943', '#1b2943', '#101b30', '#080f21'],
    distant: ['#354761', '#24344f'], haze: '#26394f',
    key: '#b9cbea', shade: '#34445f', deep: '#10172c', rim: '#8bc1de', warm: '#8e7e9d',
  },
  aurora: {
    sky: ['#122f3c', '#122f3c', '#102337', '#091725'],
    distant: ['#345064', '#233d51'], haze: '#315763',
    key: '#c5e1d7', shade: '#3e546d', deep: '#17253b', rim: '#8ce2c1', warm: '#b587a4',
  },
  'New York': {
    sky: ['#36233f', '#8c5363', '#3c365b', '#102b46'],
    distant: ['#6a687e', '#3e4c64'], haze: '#826d83',
    key: '#ffc58c', shade: '#4c416b', deep: '#16213b', rim: '#8bcdda', warm: '#ee866d',
  },
  London: {
    sky: ['#131f31', '#34415a', '#172d44', '#08182c'],
    distant: ['#45566b', '#2a4056'], haze: '#516479',
    key: '#ffe0a8', shade: '#374963', deep: '#132039', rim: '#92b8d2', warm: '#d0a06e',
  },
  Florence: {
    sky: ['#453543', '#cb9278', '#9b7d8b', '#3c496b'],
    distant: ['#bd9192', '#856e83'], haze: '#c5a8a2',
    key: '#ffe2b9', shade: '#846075', deep: '#403147', rim: '#f0c3ac', warm: '#e9a16f',
  },
  clouds: {
    sky: ['#dac4ae', '#b699a5', '#727e98', '#303d5a'],
    distant: ['#9e8a9c', '#706782'], haze: '#bfb0bf',
    key: '#ffe4c8', shade: '#6c6a87', deep: '#35364f', rim: '#eedbce', warm: '#d69d84',
  },
};
export const colorScript = (city?: string, id?: string) => COLOR_SCRIPT[city || id || 'Copenhagen'] || COLOR_SCRIPT.Copenhagen;
