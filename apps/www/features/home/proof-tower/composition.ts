// The photographic plate and the live view use the same gates. Keep daylight
// on both sides of the glass so the split happens in unobstructed air.
export const testFilm = { width:4.10,height:4.982 };
export const proofFilm = { width:6.65,height:5.50,offset:.08,yaw:Math.PI/4 };
export const posterFilm = 9;
// Reserve extra film on the source side for a wide desktop or a short window.
// The reduced-motion plate keeps the same vertical scale as the moving glass.
export const proofPosterAspect = 4;
export const proofPosterAxis = 1 - .5 / proofPosterAspect;
