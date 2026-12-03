import { shader as prologue } from './prologue';
import { shader as anna } from './anna';
import { shader as ironRain } from './ironRain';
import { shader as eden } from './eden';
import { shader as worm } from './worm';
import { shader as wheel } from './wheel';
import { shader as ender } from './ender';
import { shader as hpmor } from './hpmor';
import { shader as epilogue } from './epilogue';

export const SHADERS: Record<string, string> = {
  prologue, anna, 'red-rising': ironRain, eden, worm, wheel, ender, hpmor, epilogue,
};
