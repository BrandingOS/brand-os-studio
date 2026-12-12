/**
 * How a studio TALKS about each drawable subject: the plain noun, the vivid phrase a sentence can
 * hold ("a rising sun", never just "a sun"), what the idea would be called on the wall, and the one
 * drawing decision that makes it a mark instead of an icon. The geometry lives in `marks/`; this is
 * only the language, kept here so ideas can be written without importing the drawing code.
 */
import type { SymbolId } from '../../core/types';

export interface SymbolCopy { n: string; a: string; titles: string[]; mark: string }

/** id | noun | vivid phrase | title / title | how it is drawn */
const RAW = `
bean | bean | a coffee bean | Split bean / One good bean | One oval with a single curved seam; the seam is the only detail.
cup | cup | a full cup | The full cup / Rim and saucer | Seen side-on as one solid shape, handle included; the rim is where the idea goes.
leaf | leaf | a single leaf | New leaf / One leaf | One pointed oval with a centre vein cut clean through to the tip.
sprout | sprout | a first shoot | First shoot / Two small leaves | A short stem with two unequal leaves, drawn as one piece with no ground line.
tree | tree | a tree in full crown | The old tree / Crown and trunk | A round crown on a trunk that is one third of its width; no branches, no leaves.
flower | flower | an open flower | In full flower / Five petals | Equal petals round an empty centre; the hole matters as much as the petals.
petal | petal | a single petal | One petal / Petal fall | One teardrop leaning a little, as if it has just landed.
wheat | wheat | an ear of wheat | The ear of wheat / Grain by grain | Paired grains up a centre line, getting smaller toward the top.
drop | drop | a single drop | One drop / The last drop | A circle pulled to one sharp point; the point sets the direction.
wave | wave | a rolling wave | Second wave / The swell | One line that rises, curls and falls, repeated at most three times.
flame | flame | a single flame | Pilot light / The small flame | Two nested teardrops leaning the same way; the inner one is cut out.
sun | sun | a rising sun | Sun up / Half past dawn | A half disc on a flat horizon; rays only if there are fewer than nine.
moon | moon | a crescent moon | Half moon / New moon | A disc with a second disc bitten out of it, off-centre, with nothing else added.
star | star | a single star | North star / First star out | Four points, the vertical pair longer; soft or sharp, never both.
spark | spark | a spark | The spark / First spark | Four thin rays crossing at a point, one pair clearly shorter.
cloud | cloud | a passing cloud | Passing cloud / Head in the clouds | Three arcs on a flat base; the middle arc is the tallest.
mountain | mountain | a mountain peak | The summit / Base camp | Two unequal peaks as one solid, the higher one off-centre.
river | river | a bend in a river | River bend / Further downstream | One band that swings twice and widens as it goes.
seed | seed | a seed | The seed / Small beginnings | A pointed oval with one notch, tilted as if dropped.
fruit | fruit | a ripe fruit | Ripe today / Low-hanging fruit | A round body with a short stalk and one leaf; the bite or cut carries the idea.
lemon | lemon | a cut lemon | The squeeze / Half a lemon | A pointed oval; when cut, segments as wedges round a small centre.
grape | grape | a bunch of grapes | The bunch / On the vine | Circles packed in a triangle that points down, one stalk on top.
olive | olive | an olive branch | Olive branch / Two olives | A short sprig with two narrow leaves and one oval fruit.
fish | fish | a fish | Against the current / The catch | An eye-shaped body and a notched tail drawn as one line that crosses itself.
bird | bird | a bird in flight | First flight / The early bird | Two curved wings meeting at a small body, tilted upward.
cat | cat | a cat | The house cat / Nine lives | A sitting silhouette: two ear points, a round back, the tail curled to one side.
dog | dog | a dog | Good dog / Best friend | A head in profile with one folded ear; the ear does the talking.
horse | horse | a horse | Dark horse / Full gallop | Head and arched neck only, the mane as three cuts.
bee | bee | a bee | Busy bee / The hive | A striped oval with two round wings set high.
butterfly | butterfly | a butterfly | Wings out / The change | Two mirrored wings that touch at one point, with no body drawn.
snail | snail | a snail | The slow one / Shell and trail | A spiral shell on a short foot, one horn up.
fox | fox | a fox | The quick fox / Fox ears | A triangular face with two tall ears and a pointed chin, cheeks cut in.
owl | owl | an owl | Night owl / Two round eyes | Two large rings for eyes under a flat brow; the body barely there.
whale | whale | a whale | The deep end / Coming up for air | A long curved back ending in a forked tail, one small eye.
eye | eye | an open eye | Eyes open / Second look | An almond with a ring inside it, the ring a little above centre.
hand | hand | an open hand | Open hand / Helping hand | Four fingers together and a thumb, palm up, as one soft shape.
heart | heart | a heart | Whole heart / Heart first | Two half circles on a point; one side may be left open.
smile | smile | a smile | The small smile / Service with one | One arc under two dots; the spacing of the dots sets the mood.
person | person | a figure | One of us / The regular | A circle over a rounded shoulder shape; no arms, no legs.
people | people | a group of people | All of us / Round the table | Three heads on shared shoulders, the middle one forward.
tooth | tooth | a tooth | Milk tooth / The whole tooth | A soft square crown on two short roots, the top edge dipped once.
house | house | a house | House rules / Under one roof | A square with a pitched roof as one outline; the door or window is the only cut.
door | door | an open door | Open door / The way in | A tall rectangle with a second one swung ajar from the same hinge.
window | window | a lit window | Window seat / Lights on | A frame split in four panes; one pane is different from the rest.
key | key | a key | The spare key / Turn of the key | A ring, a shaft and two teeth, drawn as one stroke.
arch | arch | an archway | The arch / Through the arch | A rectangle with a half-round top, hollow, standing on its own feet.
bridge | bridge | a bridge | The crossing / Both banks | One long deck on a low arch; no cables, no towers.
tower | tower | a tower | The lookout / Top floor | A tall narrow block with a stepped or pointed top and one window.
column | column | a column | First pillar / Standing order | A fluted shaft between a wide base and a wide cap.
bed | bed | a made bed | Bed made / Lights out | A low rectangle with one raised end and a single pillow curve.
lamp | lamp | a lamp | Lamp on / The reading lamp | A shade over a thin stem; the light is a shape, not lines.
candle | candle | a lit candle | By candlelight / One candle | A short pillar and a flame that leans slightly.
book | book | an open book | Open book / Page one | Two pages rising from a spine, seen straight on.
page | page | a turned page | Turn the page / The folded corner | A sheet with one corner folded over; the fold is the mark.
pencil | pencil | a sharpened pencil | First draft / Sharp pencil | A long hexagon ending in a cone, the tip a separate small triangle.
speech | speech bubble | a speech bubble | Word of mouth / Your turn | A rounded box with one tail; what sits inside it changes.
sound | sound wave | a sound wave | Sound check / Volume up | Bars or arcs that grow from small to large in even steps.
play | play button | a play button | Press play / On air | A triangle pointing right with softened corners, alone or in a ring.
note | note | a musical note | The top note / One clear note | A tilted oval on a stem with a single flag.
camera | lens | a camera lens | The long lens / In frame | Rings inside a rounded square; one small dot off to a corner.
compass | compass | a compass needle | True north / The bearing | A two-ended needle inside a ring, turned a few degrees off vertical.
path | path | a winding path | The long way / Desire path | A band that narrows as it goes, with two bends.
arrow | arrow | an arrow | Straight ahead / Onward and up | A shaft and a head with the same stroke; it always points up or right.
wheel | wheel | a wheel | Full circle / In motion | A ring, a hub and a few spokes; one spoke may be missing.
wing | wing | a wing | Under one wing / Taking flight | Three to five feathers fanning from one shoulder point.
boat | boat | a small boat | Same boat / Setting out | A shallow hull under one triangular sail.
rocket | rocket | a rocket | The lift-off / Countdown to one | A pointed capsule with two fins and one round window.
anchor | anchor | an anchor | Anchor point / Holding fast | A ring, a shank and a curved base with two flukes.
flag | flag | a flag | Flag planted / Colours up | A pole with a rectangle that waves once.
shield | shield | a shield | The shield / Quiet guard | A flat top and a pointed base as one solid; whatever is protected is cut from it.
lock | lock | a padlock | Under lock / Off the latch | A rounded body and a shackle; the keyhole is the only cut.
knot | knot | a knot | The tie / Well tied | A single band crossing over and under itself three times.
link | link | two links | The link / Joined up | Two rounded rectangles overlapping, with one crossing cut.
orbit | orbit | an orbit | In orbit / The long way round | An ellipse round a dot, tilted, with one small body on the line.
ring | ring | a ring | Full circle / The ring | One circle of even weight; a gap, a dot or a second ring makes it a mark.
gem | gem | a cut gem | The cut / Rough diamond | A faceted outline: flat top, pointed base, three inner lines at most.
crown | crown | a crown | Small crown / House crown | A band with three or five points, each ending in a dot or a flat.
needle | needle | a needle | Eye of the needle / Fine point | A long thin taper with one oval eye.
thread | thread | a thread | Common thread / Loose thread | One line that loops and runs on; it should look as if it could be pulled.
button | button | a button | The button / On the button | A disc with two or four holes.
shirt | shirt | a folded shirt | Off the peg / Collar up | Collar and shoulders only; the collar's angle sets the character.
bag | bag | a bag | In the bag / Carry on | A soft rectangle with two handles, slightly wider at the base.
box | box | an open box | The open box / Box fresh | A cube in flat projection with its lid lifted.
stack | stack | a neat stack | The stack / One on top | Three slabs of equal thickness, each offset from the one below.
brick | brick | a brick | First brick / Brick by brick | Two or three courses of bricks with staggered joints.
gear | gear | a gear | In gear / The works | A ring with square teeth and a round hole; few teeth, widely spaced.
bolt | bolt | a bolt of lightning | The bolt / Flash of it | A zigzag of two strokes with sharp ends, leaning forward.
bulb | bulb | a light bulb | The bright idea / Switch on | A round glass on a square base; the filament is one stroke.
scale | scales | a pair of scales | In balance / The fair weight | A beam on a post with two pans; the beam may tip a degree or two.
bowl | bowl | a full bowl | The big bowl / Second helping | A half circle on a short foot; steam or contents sit above it.
spoon | spoon | a spoon | The big spoon / First spoonful | An oval on a long handle, a little off vertical.
bread | loaf | a fresh loaf | The daily loaf / Good crust | A domed loaf with three diagonal scores.
bottle | bottle | a bottle | Message in a bottle / The bottle | Shoulders, neck and cap as one outline; the label area is left empty.
glass | glass | a raised glass | Glass half full / Raise a glass | A tapered tumbler or a stem glass with one line for the level.
pot | pot | a round pot | The big pot / Lid on | A round belly with two handles and a lid knob.
scissors | scissors | a pair of scissors | The clean cut / One snip | Two rings and two blades crossing at one pivot.
comb | comb | a comb | Fine tooth / The parting | A spine with even teeth; one tooth is different.
hourglass | hourglass | an hourglass | Good time / The turn | Two triangles tip to tip in a frame, sand in one of them.
bell | bell | a bell | Ring the bell / The bell | A flared dome with a clapper showing below the rim.
feather | feather | a feather | Light as a feather / The quill | A curved spine with a soft vane, one notch near the tip.
shell | shell | a shell | The shell / Sea find | A fan of ridges from one hinge point.
egg | egg | an egg | The egg / Good egg | One smooth oval, narrower at the top; a crack or a cut makes it speak.
nest | nest | a nest | The nest / Home twigs | A shallow bowl of crossing strokes holding one or three ovals.
paw | paw | a paw print | Paw print / Muddy paws | One large pad and four small ones in an arc.
ball | ball | a bouncing ball | The bounce / Ball in play | A circle with one curved seam, caught off the ground.
mask | mask | a mask | Masks off / The other face | A wide eye mask with two almond holes.
mirror | mirror | a mirror | The mirror / Looking back | An oval on a short handle or stand; one curved glint.
ladder | ladder | a ladder | Next rung / The ladder | Two rails and four rungs, leaning a little.
puzzle | puzzle piece | a puzzle piece | The missing piece / It fits | A square with one tab out and one tab in.
root | root | a root | Deep roots / Taking root | A stem that splits downward into three, each finer than the last.
sail | sail | a full sail | Full sail / Wind in it | One curved triangle on a mast, bellied by wind.
lighthouse | lighthouse | a lighthouse | The lighthouse / Light on the rocks | A tapered tower with a lamp room and two beams.
`;

export const SYMBOL_COPY: Record<SymbolId, SymbolCopy> = Object.fromEntries(
  RAW.split('\n').filter((l) => l.trim()).map((line) => {
    const [id, n, a, titles, mark] = line.split('|').map((x) => x.trim());
    return [id, { n, a, titles: titles.split('/').map((t) => t.trim()), mark }];
  }),
);

/** Subjects an initial's skeleton can turn into without forcing it (docs/brand-brain/research-marks.md, F3). */
export const LETTER_SUBJECTS: Record<string, SymbolId[]> = {
  A: ['mountain', 'tree', 'arch', 'house', 'ladder', 'compass', 'sail'], B: ['butterfly', 'book', 'bee', 'bread'], C: ['moon', 'cup', 'wave', 'ring', 'shell'],
  D: ['door', 'drop', 'sail', 'bowl', 'sun'], E: ['stack', 'comb', 'page', 'brick'], F: ['flag', 'key', 'feather'], G: ['ring', 'gear', 'orbit', 'snail'],
  H: ['bridge', 'ladder', 'house', 'link'], I: ['column', 'candle', 'pencil', 'needle', 'person', 'lighthouse'], J: ['anchor', 'key', 'drop'],
  K: ['arrow', 'bird', 'scissors'], L: ['ladder', 'leaf', 'path'], M: ['mountain', 'crown', 'wave', 'bridge'], N: ['path', 'bolt', 'bridge'],
  O: ['sun', 'ring', 'eye', 'wheel', 'orbit', 'moon', 'ball', 'button', 'egg'], P: ['flag', 'key', 'speech', 'pencil'], Q: ['speech', 'ring', 'eye', 'key', 'orbit'],
  R: ['path', 'key', 'flag'], S: ['river', 'path', 'wave', 'thread', 'knot'], T: ['tree', 'column', 'scale', 'bridge', 'anchor'], U: ['cup', 'bowl', 'smile', 'pot', 'link'],
  V: ['bird', 'heart', 'wing', 'leaf', 'gem'], W: ['wave', 'crown', 'wing', 'bird'], X: ['spark', 'scissors', 'knot', 'star'], Y: ['sprout', 'tree', 'glass', 'path'],
  Z: ['bolt', 'path', 'page'],
};
