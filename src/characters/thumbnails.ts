/**
 * Character thumbnails & illustrations — the individual transparent PNGs cut from the
 * approved character lineup (public/assets/characters/<id>/). Regenerate them with
 * `python tools/extract_characters.py`.
 */
import { DINOSAURS, MAMA_ART, type DinoId } from '../data/dinosaurs';

type Thumbs = Record<DinoId | 'mama', string>;

export const THUMBS: Thumbs = { ...Object.fromEntries(DINOSAURS.map((d) => [d.id, d.thumb])), mama: MAMA_ART.thumb } as Thumbs;
export const ARTS: Thumbs = { ...Object.fromEntries(DINOSAURS.map((d) => [d.id, d.art])), mama: MAMA_ART.art } as Thumbs;

/** kept async for API compatibility; also warms the browser cache */
export function getThumbnails(): Promise<Thumbs> {
  Object.values(ARTS).forEach((src) => { const i = new Image(); i.src = src; });
  return Promise.resolve(THUMBS);
}
