// 🤝 the invite window's PixelLab pictures (director 9 Dec: generated art only): the emblem, the fairy, the wing, a skin per class
import emblem from '../assets/invite/emblem.png?url';
import fairy from '../assets/invite/fairy.png?url';
import wing from '../assets/invite/wing.png?url';
const SKIN = import.meta.glob('../assets/invite/skin_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const inviteSkinUrl = (cls: string) => Object.entries(SKIN).find(([p]) => p.endsWith(`/skin_${cls}.png`))?.[1];
/** [texture key, url] for every picture */
export const invitePics = (): [string, string][] => [['inv_emblem', emblem], ['inv_fairy', fairy], ['inv_wing', wing],
  ...(['sword', 'archer', 'mage', 'cleric'].map(c => ['inv_skin_' + c, inviteSkinUrl(c) ?? inviteSkinUrl('sword') ?? fairy] as [string, string]))];
