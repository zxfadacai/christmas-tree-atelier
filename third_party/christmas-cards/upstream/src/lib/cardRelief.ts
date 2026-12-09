// Local offline bridge. The upstream envelope calls the same paper-normal
// generator as the card; return a canvas rather than its raw pixel buffer.
import { paperNormalTilePixels } from './reliefCore';
export function buildPaperNormalTile(size=512,bumps=24) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  canvas.getContext('2d')!.putImageData(new ImageData(paperNormalTilePixels(size,bumps),size,size),0,0);
  return canvas;
}
