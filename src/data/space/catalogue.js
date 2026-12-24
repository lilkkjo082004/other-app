// Asset manifest for The Space. Sizes are in tiles (see lib/space/iso.js).
//
// status: 'needed'   no approved art yet; must not appear in the app
//         'review'   art supplied, waiting for the owner's approval
//         'approved' a visual master that later art must match
// `license` must be filled in before anything is approved.
//
// interactions: where a companion stands, in the asset's own tiles before it is
// turned, and what they can do there. Points are on the floor, or at height `z`
// for something they sit on.
const BASE = { file: null, px: null, scale: 1, status: 'needed', license: null, theme: 'celestial', turns: [0, 90], solid: true, blocks: true, animated: false, options: [], entitlement: null, interactions: [] };
const item = (id, name, category, w, d, h, more = {}) => ({ ...BASE, id, name, category, footprint: { w, d, h }, anchor: { x: 0.5, y: 1 }, ...more });

const LIST = [
  item('sofa', 'Lavender sofa', 'seating', 3, 1, 1.2, { turns: [0, 90, 180, 270], options: ['fabric'], interactions: [{ x: 1.5, y: 1.5, does: ['rest', 'socialize'] }, { x: 0.5, y: 1.5, does: ['rest', 'socialize'] }], art: 'low, deeply rounded three-seat sofa in soft lavender bouclé, two plump cushions with small moon embroidery, short tapered walnut legs' }),
  item('cushion', 'Floor cushion', 'seating', 1, 1, 0.3, { blocks: false, options: ['fabric'], interactions: [{ x: 0.5, y: 0.5, z: 0.3, does: ['rest', 'sleep', 'journal'] }], art: 'round tufted floor cushion in cream velvet with a muted pink button centre, softly dented as if recently used' }),
  item('coffee-table', 'Coffee table', 'tables', 2, 1, 0.5, { interactions: [{ x: 1, y: 1.5, does: ['play', 'socialize'] }], art: 'oval walnut coffee table with rounded edges, a small stack of two books and one matte ceramic mug on top' }),
  item('bookshelf', 'Bookshelf', 'storage', 2, 1, 2.6, { interactions: [{ x: 1, y: 1.5, does: ['read'] }], art: 'tall walnut bookshelf with an arched top, softly worn books in plum, cream and dusty pink, a brushed-gold moon and one trailing plant' }),
  item('plant-tall', 'Tall plant', 'plants', 1, 1, 1.8, { animated: true, interactions: [{ x: 0.5, y: 1.5, does: ['garden'] }], art: 'broad-leafed indoor plant with rounded deep-green leaves in a matte cream ceramic pot with a thin gold rim' }),
  item('plant-small', 'Small plant', 'plants', 1, 1, 0.8, { animated: true, interactions: [{ x: 1.5, y: 0.5, does: ['garden'] }], art: 'small round-leafed plant in a dusty pink ceramic pot on a low walnut stool' }),
  item('lamp-floor', 'Floor lamp', 'lighting', 1, 1, 2, { animated: true, options: ['light'], art: 'slender brushed-gold floor lamp with a pleated cream mushroom shade, supplied unlit with a separate warm glow layer' }),
  item('side-table-lamp', 'Side table with lamp', 'lighting', 1, 1, 1.3, { animated: true, options: ['light'], art: 'small round walnut side table with a globe lamp of frosted glass, supplied unlit with a separate warm glow layer' }),
  item('rug', 'Woven rug', 'surfaces', 5, 4, 0, { solid: false, blocks: false, options: ['color'], art: 'large soft woven rug with rounded corners, muted plum with a cream border of tiny stars and moon phases, short visible pile' }),
  item('window-cosmic', 'Cosmic window', 'windows', 4, 0.1, 2, { solid: false, blocks: false, turns: [0], animated: true, interactions: [{ x: 2, y: 0.6, does: ['stargaze'] }], art: 'wide arched window frame in warm cream wood with sheer lavender curtains; frame only, with the glass fully transparent so the sky can change behind it' }),
  item('wall-moon', 'Moon phases', 'decor', 0.1, 2, 0.6, { solid: false, blocks: false, turns: [0], art: 'wall hanging of five brushed-gold moon phases on a fine cord' }),
];
export const CATALOGUE = Object.fromEntries(LIST.map((a) => [a.id, a]));
export const ACTIVITIES = ['rest', 'sleep', 'journal', 'play', 'socialize', 'read', 'garden', 'stargaze'];

// Every prompt shares one style so separate pieces belong together.
const STYLE = 'premium cozy miniature interior, consistent 2:1 isometric view from above, soft rounded beveled edges, polished dimensional rendering, believable materials, key light from the upper left, gentle ambient occlusion, midnight purple, lavender, cream, muted pink and soft gold palette';
export const promptFor = (a) => `Original single isometric furniture game asset: ${a.art}. ${STYLE}. Facing the lower ${a.turns.includes(90) ? 'left (then a matching second render facing the lower right)' : a.footprint.w < a.footprint.d ? 'right, flat against the left wall' : 'left, flat against the right wall'}. Isolated on a transparent background, no cast shadow beyond a soft contact shadow, no room, no character, no text, no watermark.`;

export function catalogueProblems(cat = CATALOGUE) {
  const out = [];
  for (const [id, a] of Object.entries(cat)) {
    const bad = (t) => out.push(`${id}: ${t}`);
    if (a.id !== id) bad('id mismatch');
    if (!(a.footprint?.w > 0 && a.footprint?.d > 0 && a.footprint?.h >= 0)) bad('footprint');
    if (!a.turns?.length || a.turns.some((t) => ![0, 90, 180, 270].includes(t))) bad('turns');
    if (!['needed', 'review', 'approved'].includes(a.status)) bad('status');
    if (a.status !== 'needed' && (!a.file || !a.px)) bad('has no art file or size');
    if (a.status === 'approved' && !a.license) bad('approved without a license');
    for (const p of a.interactions) if (!p.does?.length || p.does.some((x) => !ACTIVITIES.includes(x))) bad('unknown activity');
  }
  return out;
}
// Only approved art may ever be drawn.
export const drawable = (a) => a?.status === 'approved' && !!a.file && !!a.license;
