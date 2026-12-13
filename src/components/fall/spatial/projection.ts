/** Exact projection of a horizontal world-space line under a perspective camera.
 * X=(a*x+b)/(c*x+d), Y=(e*x+f)/(c*x+d). Legacy plates keep their affine matrix. */
export type PerspectiveLine = [number,number,number,number,number,number];
export const projectLine=(p:PerspectiveLine,x:number):readonly[number,number]=>{
  const [a,b,c,d,e,f]=p,w=c*x+d;return[(a*x+b)/w,(e*x+f)/w];
};
export const unprojectLine=(p:PerspectiveLine,screenX:number)=>{
  const [a,b,c,d]=p;return(b-screenX*d)/(screenX*c-a);
};
