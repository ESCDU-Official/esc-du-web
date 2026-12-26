/** Every portrait frame is 4 wide and 5 high: on the homepage, in the directory and in the editor. */
export const PORTRAIT_RATIO = 4 / 5;

/**
 * Which part of a photograph shows in the frame, in percent: 0 is the left or
 * top edge, 100 the right or bottom one. This is what CSS calls object-position,
 * so the file itself is never cropped. Without a choice, the middle shows.
 */
export type Framing = { frameX?: number | null; frameY?: number | null };

export const framePosition = ({ frameX, frameY }: Framing) =>
  frameX == null && frameY == null ? undefined : `${frameX ?? 50}% ${frameY ?? 50}%`;
