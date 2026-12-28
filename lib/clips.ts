/** The two sizes a video comes in, by where it is: <name>-<width>.mp4. Those
 *  of a case study go across the whole panel. */
export const sizesOf = (src: string): [large: number, small: number] =>
  src.startsWith("/videos/work/") ? [1920, 960] : [1280, 800];
