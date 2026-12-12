/**
 * Reading a NAME the way a designer does before drawing anything: what it means, what it holds
 * that could be drawn, and which letters invite a move (an initial, a double, a dot, a round).
 *
 * The lexicon is deliberately a list of DRAWABLE meanings, not a dictionary: a word is in it only
 * when it points at a subject the mark library can draw or a concept the brand could stand on.
 * Arabic words are listed in Arabic script and in the Latin spellings people actually use for
 * brand names (noor / nour / nur). Compound names are split ("Moonwell" → moon + well) only when
 * both halves are known, or one half is known and the rest is an ordinary ending.
 *
 * The text helpers at the top are shared with `read.ts`, so a name and a sentence are heard the same way.
 */
import type { ConceptId, NameTraits, Script, SymbolId, Truth } from '../core/types';

/* ── hearing text ──────────────────────────────────────────────────── */

export const isArabic = (s: string): boolean => /[؀-ۿ]/.test(s);

/** Lowercase, accents off, Arabic spellings unified, punctuation to spaces. Apostrophes inside words stay. */
export function fold(text: string): string {
  return text
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[\u064B-\u0655\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[’`´]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9؀-ۿ']+/g, ' ')
    .replace(/(^|\s)'+|'+(\s|$)/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

/** Every form a written word may be listed under: plural, -ing, -ed, -ly…; Arabic article and one-letter prefixes. */
export function stems(t: string): string[] {
  const out = new Set<string>([t]);
  const add = (s: string) => { if (s.length >= 3) out.add(s); };
  if (isArabic(t)) {
    for (const p of ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ب', 'ل', 'ف']) if (t.startsWith(p)) add(t.slice(p.length));
    for (const base of [...out]) for (const s of ['ات', 'ين', 'ون', 'نا', 'ها', 'هم', 'ه', 'ي']) if (base.endsWith(s)) add(base.slice(0, -s.length));
    return [...out];
  }
  if (t.endsWith("'s")) add(t.slice(0, -2));
  const bare = t.replace(/'/g, '');
  if (bare !== t) add(bare);
  for (const [suffix, repl] of [['ies', 'y'], ['ves', 'f'], ['es', ''], ['s', ''], ['ing', ''], ['ing', 'e'], ['ed', ''], ['ed', 'e'], ['d', ''], ['ly', ''], ['ily', 'y'], ['er', ''], ['er', 'e'], ['ier', 'y'], ['est', ''], ['iest', 'y'], ['ness', ''], ['ful', '']] as const) {
    if (bare.endsWith(suffix) && bare.length - suffix.length >= 3) {
      const base = bare.slice(0, -suffix.length) + repl;
      add(base);
      // running → run, bigger → big
      if (/([bdgmnprt])\1$/.test(base)) add(base.slice(0, -1));
    }
  }
  return [...out];
}

/* ── the meaning lexicon ───────────────────────────────────────────── */

export interface Meaning { symbols: SymbolId[]; concepts: ConceptId[]; /** English meaning, for words that are not English. */ gloss?: string }

/** keys > symbols > concepts > gloss.  Keys and lists are comma-separated. */
const RAW = `
fox,ثعلب > fox > discovery,rebellion
owl,بومه > owl > knowledge,night
bee,nahla,نحله > bee > community,building > a bee
hive > bee > community
honey,asal,3asal,عسل > bee,drop > indulgence,nature > honey
bird,sparrow,robin,finch,swallow,wren,lark,heron,crane,kiwi,penguin,asfour,عصفور > bird > freedom
dove,hamama,yamama,حمامه,يمامه > bird > calm > a dove
falcon,hawk,eagle,saqr,sakr,nisr,صقر,نسر > bird,wing > ambition,focus > a falcon
swan,peacock,flamingo > bird > beauty
parrot,hudhud,hoopoe,هدهد > bird > voice,signal > the hoopoe, the messenger bird
raven,crow > bird > knowledge,night
rooster,deek,ديك > bird,sun > light,rhythm > a rooster
cat,kitten,kitty,qitta,قطه,قط > cat > play,home > a cat
lion,asad,assad,layth,اسد,ليث > cat,crown > strength,ambition > a lion
tiger,panther,lynx,leopard,puma,jaguar,nimr,نمر > cat > strength,speed > a tiger
dog,pup,puppy,hound,husky,bulldog,kalb > dog > trust,play
wolf,dhib,ذيب,ذئب > dog > freedom,community > a wolf
horse,pony,stallion,mustang,colt,mare,hisan,khayl,khail,حصان,خيل,فرس > horse > freedom,strength > a horse
zebra,unicorn > horse > play,rebellion
fish,salmon,trout,koi,tuna,sardine,samak,samaka,سمك,سمكه > fish > flow,freshness > a fish
whale,orca,حوت > whale > strength,calm > a whale
dolphin,otter > whale,wave > play,joy
snail,turtle,tortoise,sloth,sulhufa,سلحفاه > snail > patience > a tortoise
butterfly,moth,farasha,فراشه > butterfly > transformation,beauty > a butterfly
bear,panda,koala,dubb,دب > paw > strength,care > a bear
rabbit,bunny,hare,arnab,ارنب > paw > speed,play > a rabbit
gazelle,ghazal,ghazala,reem,rim,غزال,ريم > > beauty,speed > a gazelle
deer,stag,elk,moose > > nature,strength
camel,جمل > > journey,patience > a camel
elephant,فيل > > strength,knowledge > an elephant
monkey,frog > > play
phoenix,anqa,عنقاء > flame,bird > transformation > the phoenix
dragon > flame > strength
ant,namla,نمله > > building,community > an ant
spider > thread,knot > craft
dragonfly,bat > wing > night
paw > paw > care
shell,oyster,sadaf,صدف > shell > protection,beauty > a shell
pearl,lulu,loulou,lulua,لولو,لولوه > gem,shell > beauty,indulgence > a pearl
coral,murjan,مرجان > shell > nature,beauty > coral
tree,oak,pine,birch,maple,elm,shajara,شجره,شجر > tree > growth,strength > a tree
cedar,arz,ارز > tree > heritage,strength > the cedar
willow,safsaf > tree > calm
palm,nakhla,nakhl,nakheel,نخله,نخل,نخيل > tree > place,heritage > a palm tree
olive,zaytoun,zeitoun,zaytuna,zeytoun,زيتون,زيتونه > olive,tree > heritage,nature > the olive
fig,teen,تين > fruit > nature,indulgence > a fig
bamboo > tree > growth
forest,wood,woods,grove,ghaba,غابه > tree > nature,calm > a forest
orchard,bustan,boustan,بستان > tree,fruit > nature,growth > an orchard
leaf,leaves,fern,ivy,waraqa,ورقه > leaf > nature,growth > a leaf
mint,naanaa,نعناع > leaf > freshness > mint
basil,rihan,rayhan,reehan,ريحان > leaf > freshness,nature > basil
sage > leaf,owl > knowledge,calm
thyme,zaatar,zaatar,za'atar,زعتر > leaf > heritage,home > thyme
herb,moss,clover > leaf > nature
sprout,shoot,sapling,bud,bur3um,برعم > sprout > growth > a bud
seed,bizra,bidhra,بذره,حبه > seed > growth,patience > a seed
root,roots,judhur,juzoor,جذور,جذر > root > heritage,place > roots
bloom,blossom,zahra,zahr,zohra,زهره,زهر,زهور > flower > beauty,growth > a blossom
flower,rose,warda,wardah,ورد,ورده > flower > beauty,joy > a rose
lily,sawsan,sausan,سوسن > flower > beauty,calm > a lily
jasmine,yasmin,yasmine,yasmeen,ياسمين,فل > flower > beauty,night > jasmine
lotus,tulip,daisy,poppy,iris,violet,orchid,peony,narjis,nargis,نرجس > flower > beauty
lavender,khuzama,خزامي > flower > calm > lavender
sunflower > flower,sun > light,joy
petal > petal > beauty
wheat,grain,barley,oat,oats,rye,corn,qamh,sanabel,sunbula,قمح,سنابل,سنبله > wheat > nature,heritage > wheat
harvest,hasad,حصاد > wheat > time,growth > the harvest
fruit,apple,pear,peach,plum,cherry,berry,berries,mango,melon,apricot,tuffah,تفاح,مشمش > fruit > freshness,joy
orange,citrus,burtuqal,برتقال > fruit,lemon > freshness,energy > an orange
pomegranate,rumman,رمان > fruit > indulgence,sharing > a pomegranate
date,dates,tamr,tamra,balah,تمر,بلح > fruit,tree > heritage,sharing > dates
lemon,lime,laymoun,limoon,ليمون > lemon > freshness > a lemon
grape,vine,vineyard,inab,3inab,عنب > grape > sharing,patience > grapes
karm,karam,كرم > grape,hand > sharing,warmth > generosity, and a vineyard
water,aqua,maa,ماء,مياه,مويه > drop,wave > freshness,clarity > water
drop,dew,nada,neda,ندي,قطره > drop > freshness,care > dew
rain,matar,ghaith,ghayth,مطر,غيث > drop,cloud > care,growth > rain
wave,tide,surf,mawj,mouj,موج,موجه > wave > rhythm,flow > a wave
sea,ocean,bahr,bahar,بحر > wave > freedom,journey > the sea
river,stream,brook,creek,nahr,نهر > river > flow,journey > a river
nile,nil,النيل,نيل > river > heritage,place > the Nile
wadi,valley,وادي > river,mountain > place,calm > a valley
well,bir,بير > drop,ring > care,discovery > a well
spring,ain,ayn,ein,عين,نبع > drop,eye > freshness,clarity > a spring, and an eye
oasis,waha,واحه > tree,drop > calm,place > an oasis
lake,pond,fountain > wave,drop > calm
fire,flame,ember,blaze,nar,shola,shu3la,نار,شعله,جمر > flame > energy,warmth > a flame
spark,flash,flare,sharara,شراره > spark > energy,discovery > a spark
bolt,lightning,thunder,volt,watt,amp,barq,raad,برق,رعد > bolt > energy,speed > lightning
sun,sol,solar,sunny,shams,chams,شمس > sun > light,warmth > the sun
dawn,fajr,fajer,sunrise,shurooq,shorouk,shrooq,sabah,sabaah,فجر,شروق,صباح,صبح > sun > light,freshness > morning
duha,doha,ضحي > sun > light > the morning light
sunset,dusk,twilight,ghuroob,ghoroub,غروب,مغرب > sun,moon > calm,time > sunset
day,nahar,نهار,يوم > sun > rhythm,light > day
moon,luna,lunar,qamar,kamar,amar,قمر > moon > night,calm > the moon
crescent,hilal,helal,هلال > moon > night,heritage > the crescent
badr,bader,بدر > moon,ring > night,beauty > the full moon
star,stella,astro,najm,najma,nejma,negma,نجم,نجمه > star > ambition,guidance > a star
thuraya,soraya,suhail,suhayl,ثريا,سهيل > star > guidance,night > a guiding star
nova,comet,galaxy,cosmos,planet,kawkab,كوكب > star,orbit > future,discovery
orbit,madar,مدار > orbit > rhythm,precision > an orbit
night,layl,leil,layla,leila,laila,ليل,ليله,ليلي > moon,star > night > night
midnight > moon > night
sky,sama,samaa,سماء > cloud,star > freedom,openness > the sky
cloud,ghaym,ghaim,sahab,sahaab,غيم,سحاب,غيمه > cloud > calm,play > a cloud
wind,breeze,zephyr,air,naseem,nasim,reeh,نسيم,ريح,هواء > wing,cloud > freedom,freshness > a breeze
storm > bolt,cloud > energy,strength
mountain,peak,hill,ridge,alp,jabal,jebel,gebel,جبل,تل > mountain > strength,ambition > a mountain
summit,apex,zenith,qimma,qemma,قمه,ذروه > mountain,flag > ambition > the summit
rock,stone,cliff,sakhr,sakhra,hajar,صخر,صخره,حجر > mountain,brick > strength,trust > rock
earth,terra,land,ard,ارض,تراب > mountain,root > nature,place > the land
clay,طين,فخار > pot,hand > craft,nature > clay
sand,raml,rimal,رمل,رمال > hourglass > time,place > sand
desert,sahra,sahara,badia,صحراء,باديه > mountain,sun > place,freedom > the desert
dune > mountain,wave > place,calm
island,jazira,jazeera,gezira,جزيره > mountain,wave > place,calm > an island
coast,shore,bay,sahel,sahil,shati,ساحل,شاطي > wave > place,calm > the coast
harbour,harbor,port,marina,mina,meena,ميناء,مرسي > anchor,boat > journey,trust > a harbour
ice,snow,frost,thalj,ثلج > star,drop > freshness,clarity > snow
winter,shita,شتاء > cloud > warmth,time > winter
summer,saif,sayf,صيف > sun > joy,energy > summer
rabie,rabee,rabi,ربيع > flower,sprout > growth,freshness > spring, the season
autumn,fall,kharif,خريف > leaf > time,warmth > autumn
season,mawsim,mawsem,موسم > wheel,leaf > time,freshness > a season
gold,golden,dhahab,dahab,zahab,ذهب,دهب > gem,crown > indulgence,heritage > gold
silver,fidda,fadda,فضه > gem,moon > beauty,clarity > silver
copper,bronze,nuhas,نحاس > pot,gem > craft,warmth > copper
iron,steel,hadid,حديد,فولاذ > anchor,column > strength > iron
diamond,almas,almaz,الماس > gem > beauty,strength > a diamond
gem,jewel,jawhara,gawhara,jawaher,جوهره,جواهر > gem > beauty,indulgence > a jewel
ruby,emerald,sapphire,yaqout,yakout,zumurrud,ياقوت,زمرد > gem > beauty,indulgence > a gemstone
amber,anbar,3anbar,عنبر > gem,drop > warmth,indulgence > amber
crystal,ballur,بلور,كريستال > gem,glass > clarity,beauty > crystal
light,lux,lumen,lumi,lume,luz,noor,nour,nur,noura,نور > sun,lamp > light,guidance > light
diya,dia,diaa,sana,sanaa,ضياء,سنا,ضي > sun,spark > light,clarity > radiance
glow,gleam,shine,ray,beam,shuaa,شعاع > sun,spark > light,warmth > a ray of light
lamp,lantern,misbah,mesbah,qindil,kandil,مصباح,قنديل > lamp > light,guidance > a lamp
fanous,fanoos,fanus,فانوس > lamp,star > joy,heritage > the festive lantern
candle,shama,sham3a,شمعه > candle > calm,warmth > a candle
torch,mishal,mashal,مشعل > flame,lamp > guidance,ambition > a torch
beacon,lighthouse,manara,manar,minaret,مناره,منار,فنار > lighthouse > guidance,protection > a lighthouse
bulb,neon > bulb > knowledge,energy
prism,lens > eye,gem > clarity,focus
mirror,miraya,mraya,مرايه,مراه > mirror > beauty,clarity > a mirror
glass,zujaj,زجاج > glass > clarity
window,shubbak,shebbak,nafidha,nafeza,شباك,نافذه > window > openness,light > a window
eye,vision,view,ruya,roya,رويه,نظر > eye > focus,clarity > vision
home,bayt,beit,bait,beyt,بيت,منزل > house > home,warmth > home
dar,daar,دار > house,door > home,heritage > a home
house,haus,casa,maison,cottage,cabin,villa > house > home
hut,koukh,kookh,كوخ > house > home,simplicity > a hut
nest,ush,3ish,عش > nest > home,care > a nest
den,burrow > nest > home,protection
tent,khayma,kheima,خيمه > house,flag > heritage,warmth > a tent
palace,qasr,kasr,قصر > crown,tower > indulgence,heritage > a palace
castle,fort,citadel,qalaa,kalaa,hisn,قلعه,حصن > tower,shield > protection,strength > a fortress
tower,burj,borj,برج > tower > ambition,strength > a tower
bridge,jisr,jesr,gisr,جسر,كوبري > bridge > connection,journey > a bridge
door,gate,bab,baab,bawaba,باب,بوابه > door > openness,home > a door
portal,gateway > door,arch > openness,discovery
arch,dome,qubba,qoubba,qaws,قبه,قوس > arch > heritage,protection > a dome
column,pillar,amoud,3amoud,عمود > column > trust,strength > a pillar
rukn,rokn,ركن > column,house > trust,place > a corner, and a pillar
wall,soor,سور,جدار > brick > protection,strength > a wall
brick,block,tooba,طوبه > brick > building
corner,zawiya,zawya,زاويه > house,compass > place,precision > a corner
square,plaza,midan,meidan,saha,sa7a,ميدان,ساحه > people,flag > community,place > a public square
market,bazaar,souq,souk,suq,سوق > bag,people > exchange,community > a market
street,sharia,share3,شارع > path > place,community > a street
road,tariq,tareeq,darb,طريق,درب > path > journey,guidance > a road
path,way,ways,route,trail,track,lane,sabil,sabeel,مسار,سبيل > path > journey,guidance > a path
hara,hara,zuqaq,zokak,حاره,زقاق > house,path > community,place > a neighbourhood lane
village,qarya,karya,قريه,ضيعه > house,people > community,home > a village
city,town,madina,medina,balad,مدينه,بلد > tower,flag > place,community > a city
garden,park,hadiqa,hadeeqa,jannah,janna,genena,rawda,حديقه,جنه,جنينه,روضه > flower,tree > nature,calm > a garden
field,meadow,haql,marj,حقل,مرج > wheat,flower > nature,openness > a field
farm,mazraa,مزرعه > wheat,sprout > nature,growth > a farm
yard,court,housh,hosh,fina,حوش,فناء > house,people > home,community > a courtyard
roof,sath,sat7,سطح > house > protection,home > a roof
attic,loft,cellar > house,ladder > discovery,home
room,ghurfa,gorfa,غرفه,اوضه > door,window > home,calm > a room
kitchen,matbakh,مطبخ > pot,spoon > home,warmth > a kitchen
table,sufra,sofra,tawila,سفره,طاوله,مائده > bowl,people > sharing,home > the table, laid for guests
bench,stool,chair > hand > craft,calm
shelf,raff,رف > stack,book > knowledge,home > a shelf
studio,atelier > pencil,window > craft
workshop,warsha,ورشه > hand,gear > craft,building > a workshop
factory,masnaa,مصنع > gear,stack > building,precision > a factory
lab,labs,mukhtabar,مختبر,معمل > bulb,spark > discovery,knowledge > a laboratory
works,mill,tahoona,طاحونه > wheel,gear > craft,rhythm > a mill
forge,foundry,anvil,smith,haddad,حداد > flame,hand > craft,strength > a blacksmith
dock,pier,quay > anchor,boat > journey,trust
station,mahatta,ma7atta,محطه > path,flag > journey,connection > a station
camp,base > flag,brick > community,trust
hub,markaz,مركز > link,ring > connection,focus > a centre
point,dot,nuqta,nokta,نقطه > ring,needle > precision,focus > a point
space,fadaa,fada,فضاء > orbit,star > openness,future > space
key,miftah,moftah,مفتاح > key > openness,trust > a key
lock,qifl,قفل > lock > protection > a lock
vault,safe,khazna,خزنه > lock,box > protection,trust > a vault
shield,ward,warden,dir,der3,درع > shield > protection,care > a shield
tandem,duo,pair,twin,twins > link,people > connection,balance
corvid,crow,raven,rook,magpie,ghurab,غراب > bird > knowledge,signal > a crow
hale,hearty > > strength,care
margin,margins > book,pencil > knowledge,openness > a margin
biscuit,cookie,biscuits > > joy,indulgence
axis,axle,pivot > orbit > balance,precision > an axis
vela,sail,sails,shira3,شراع > boat,wing > journey,freedom > a sail
kickback > ball > play,joy
freight,cargo,haul > box,wheel > journey,strength
car,wagon,cart,boxcar > wheel > journey,speed
fold,pleat,crease > > layers,transformation
sword,blade,saif,seif,سيف > needle > strength,precision > a sword
arrow,dart,sahm,سهم > arrow > focus,speed > an arrow
compass,bawsala,bosla,بوصله > compass > guidance,discovery > a compass
map,atlas,kharita,خريطه > compass,path > discovery,journey > a map
north,shamal,شمال > compass,star > guidance > north
east,sharq,mashriq,شرق,مشرق > sun,compass > light,place > the east, where the sun rises
west,south,polar > compass > journey
anchor,mirsat,مرساه > anchor > trust,calm > an anchor
sail,shiraa,shera3,شراع > sail > freedom,journey > a sail
boat,ship,ark,raft,markab,qarib,safina,felucca,falouka,مركب,قارب,سفينه,فلوكه > boat > journey,sharing > a boat
helm,keel,mast > wheel,anchor > guidance
kite > wing,thread > freedom,play
wing,wings,janah,jana7,جناح,اجنحه > wing > freedom,speed > a wing
feather,quill,risha,reesha,ريشه > feather > voice,craft > a feather
wheel,ajala,3agala,dulab,عجله,دولاب > wheel > rhythm,journey > a wheel
gear,cog,tirs,ترس > gear > precision,building > a gear
needle,ibra,ebra,ابره > needle > precision,craft > a needle
thread,yarn,khayt,kheit,خيط > thread > connection,craft > a thread
loom,weave,weaver,nawl,nassaj,نول,نساج,نسيج > thread,knot > craft,layers > weaving
button,stitch,zirr,زر > button > craft,simplicity > a button
knot,rope,uqda,3okda,habl,عقده,حبل > knot > connection,strength > a knot
chain,link,silsila,selsela,سلسله,حلقه > link > connection,trust > a chain
ring,khatim,khatem,خاتم > ring > connection,time > a ring
loop,circle,daira,dayra,دائره > ring > flow,community > a circle
line,khatt,khat,خط > pencil,thread > craft,clarity > a line, and handwriting
cube,box,crate,kaab,sunduq,sandouk,مكعب,صندوق > box > building,discovery > a box
basket,salla,sallah,سله > bag,bowl > sharing,freshness > a basket
bag,haqiba,shanta,حقيبه,شنطه > bag > journey > a bag
pocket,jayb,geib,جيب > bag > simplicity,home > a pocket
wallet,purse,mahfaza,محفظه > bag,ring > exchange,trust > a wallet
coin,dirham,dinar,qirsh,2irsh,درهم,دينار,قرش,فلوس > ring,stack > exchange,trust > a coin
cup,mug,finjan,fenjan,fingan,koob,kub,فنجان,كوب,كوبايه > cup > warmth,sharing > a cup
kas,kaas,كاس > glass,cup > sharing,joy > a glass raised
pot,qidr,jar,jarra,قدر,جره,حله > pot > home,patience > a pot
dalla,dallah,ibriq,ebrik,kettle,دله,ابريق > pot,cup > warmth,heritage > the coffee pot poured for guests
bowl,plate,dish,sahn,sa7n,tabaq,صحن,طبق > bowl > sharing > a plate
spoon,fork,malaqa,ma3la2a,ملعقه > spoon > sharing,care > a spoon
bottle,qarura,zujaja,قاروره,زجاجه > bottle > freshness
bread,loaf,khubz,khobz,raghif,خبز,رغيف > bread > home,sharing > bread
aish,3aish,eish,عيش > bread,sun > home,community > bread, and the word for life itself
crumb,crust,dough,ajeen,3ageen,عجين,عجينه > bread,hand > craft,patience > dough
oven,hearth,stove,furn,forn,فرن,تنور > flame,bread > warmth,home > the oven
salt,milh,mel7,ملح > drop,hand > trust,simplicity > salt
sugar,sukkar,sokkar,سكر > spoon,heart > indulgence,joy > sugar
sweet,helw,helwa,hilwa,حلو,حلوه > heart,smile > joy,indulgence > sweet
spice,bahar,bharat,بهار,بهارات,توابل > flame,bowl > layers,warmth > spice
saffron,zaafaran,za3faran,زعفران > flower,gem > indulgence,heritage > saffron
cinnamon,qirfa,erfa,قرفه,هيل,cardamom > leaf,cup > warmth,heritage > warm spice
cocoa,cacao,chocolate > bean,heart > indulgence
coffee,qahwa,kahwa,gahwa,ahwa,قهوه > bean,cup > warmth,rhythm > coffee
bunn,bonn,bean,بن > bean > craft,warmth > the coffee bean
tea,shay,shai,chai,شاي > leaf,cup > calm,warmth > tea
milk,haleeb,halib,laban,حليب,لبن > drop,bottle > care,freshness > milk
butter,cream,zibda,zebda,qishta,زبده,قشطه > spoon,drop > indulgence,warmth > butter
egg,bayda,beida,بيضه,بيض > egg > freshness,growth > an egg
oil,zayt,zeit,زيت > drop,olive > nature,craft > oil
book,kitab,ketab,كتاب,كتب > book > knowledge,voice > a book
page,safha,saf7a,صفحه > page > voice,clarity > a page
paper,waraq,wara2,ورق > page,leaf > craft,voice > paper, and leaves
pen,pencil,qalam,kalam,2alam,قلم > pencil > voice,craft > a pen
ink,hibr,hebr,حبر > drop,pencil > voice,craft > ink
letter,harf,7arf,حرف > pencil,page > voice,craft > a letter
word,kalima,kelma,kilma,كلمه > speech > voice,trust > a word
story,tale,fable,saga,hikaya,hekaya,7kaya,qissa,حكايه,قصه,روايه > book,speech > voice,heritage > a story
lore,myth,verse,rhyme,poem,qasida,shi3r,قصيده > feather,page > voice,beauty > a poem
note,notes,chapter,draft,sketch > pencil,page > craft,knowledge
library,maktaba,مكتبه > book,stack > knowledge,community > a library
number,digit,count,raqm,rakam,ra2am,رقم,ارقام > scale,stack > precision,clarity > a number
zero,sifr,sefr,صفر > ring > simplicity,precision > zero
one,first,prime,alpha,wahid,wahed,awwal,واحد,اول > star,arrow > focus,ambition > the first
two,duo,pair,twin,ithnan,اثنين,زوج,توام > link,people > connection,balance > a pair
three,trio,triple,thalatha,ثلاثه > stack > balance,rhythm > three
seven,saba,sab3a,سبعه > star > joy,heritage > seven
الف,thousand,hundred,million > stack,star > ambition > a thousand
plus > arrow,link > growth,connection
bell,chime,jaras,garas,جرس > bell > signal,joy > a bell
drum,tabla,tabl,طبله,طبل > sound > rhythm,joy > a drum
oud,3oud,عود > note,leaf > rhythm,heritage > the oud
flute,nay,nai,ney,ناي > note,feather > voice,calm > the reed flute
song,tune,melody,ughniya,nagham,naghma,lahn,اغنيه,نغم,نغمه,لحن > note > rhythm,joy > a melody
echo,sada,صدي > sound > signal,voice > an echo
voice,sawt,sout,صوت > speech,sound > voice > a voice
sound,hum,buzz,chorus,chord > sound > rhythm,voice
tempo,beat,pulse,rhythm,nabd,nabad,iqaa,نبض,ايقاع > sound,wave > rhythm,energy > a pulse
camera,film,reel,soora,sura,صوره > camera > light,time > a picture
frame,itar,اطار > window > focus,beauty > a frame
pixel,grid,bit,byte > box,stack > precision,building
clock,hour,saa,sa3a,ساعه > hourglass,ring > time,precision > an hour
minute,second,daqiqa,de2i2a,دقيقه > hourglass,needle > precision,time > a minute
moment,lahza,la7za,لحظه > spark,hourglass > time,joy > a moment
time,waqt,wa2t,zaman,zamaan,وقت,زمن,زمان > hourglass > time,heritage > time
era,age,asr,3asr,عصر > hourglass,column > time,future > an era
year,sana,aam,سنه,عام > wheel > time,rhythm > a year
today,alyawm,elyom,اليوم,النهارده > sun > freshness,rhythm > today
tomorrow,ghadan,bukra,bokra,غدا,بكره > sun,arrow > future,ambition > tomorrow
now,alan,dilwa2ti,الان,دلوقتي > bolt > speed,focus > now
always,ever,forever,eternal,daiman,dayman,khalid,khaled,دائما,دايما,خالد > ring,anchor > time,trust > always
new,neo,jadid,gedid,jdeed,جديد > spark,sprout > freshness,future > new
old,qadim,adeem,قديم,عتيق > column,key > heritage,time > old
fresh,taza,طازه > leaf,drop > freshness > fresh
hand,palm,yad,kaf,kaff,يد,ايد,كف > hand > care,craft > a hand
fist > hand,bolt > strength,rebellion
heart,qalb,alb,2alb,قلب > heart > care,warmth > a heart
soul,spirit,rooh,roh,ruh,روح > feather,flame > calm,freedom > the soul
mind,brain,aql,3a2l,fikr,عقل,فكر > bulb,eye > knowledge,focus > the mind
idea,fikra,fekra,فكره > bulb,spark > knowledge,discovery > an idea
face,wajh,wesh,وجه,وش > smile,person > openness,warmth > a face
smile,basma,bassma,ibtisama,بسمه,ابتسامه > smile > joy,warmth > a smile
tooth,teeth,molar,molars,sinn,senn,سن > tooth > care > a tooth
step,steps,stride,khutwa,khatwa,خطوه > path,ladder > growth,journey > a step
walk,run,leap,jump,hop > path,arrow > energy,journey
dance,raqs,ra2s,رقص,دبكه,dabke > note,people > rhythm,joy > a dance
breath,nafas,نفس > cloud,wave > calm,rhythm > a breath
people,folk,nas,naas,ahl,shaab,ناس,اهل,شعب > people > community,warmth > people
kin,tribe,clan,crew,qabila,ashira,قبيله,عشيره > people,flag > community,heritage > a tribe
team,club,guild,union,fariq,nadi,فريق,نادي > people,flag > community,strength > a team
friend,pal,buddy,mate,sadiq,sadeek,sahib,sa7eb,رفيق,rafiq,rafeeq,صديق,صاحب > hand,people > trust,warmth > a friend
neighbour,neighbor,jiran,جار,جيران > house,people > community,trust > a neighbour
guest,dayf,deif,duyuf,ضيف,ضيوف > door,cup > warmth,sharing > a guest
family,aila,3ayla,usra,osra,عائله,عيله,اسره > people,house > home,care > a family
mother,mama,umm,omm,ام,ماما > heart,hand > care,home > mother
father,baba,abu,abou,اب,بابا,ابو > hand,column > trust,home > father
brother,akhi,akhu,اخ,اخي,اخو > hand,people > trust,community > a brother
sister,ukht,okht,اخت > hand,people > care,community > a sister
son,ibn,bin,walad,ابن,بن,ولد > sprout,person > heritage,growth > a son
daughter,bint,bent,بنت > flower,person > heritage,care > a daughter
child,kid,kids,baby,tifl,tefl,طفل,عيال > ball,smile > play,care > a child
grandma,granny,nana,teta,tata,jadda,sitti,sitto,تيتا,جده,ستي > heart,pot > heritage,warmth > grandmother
grandpa,jaddi,jiddo,gedo,geddo,sidi,جدي,جدو > key,tree > heritage,knowledge > grandfather
uncle,ammo,3ammo,khal,khalo,عم,عمو,خال,خالو > hand,smile > warmth,community > uncle, what you call every friendly older man
aunt,auntie,khala,khalto,amma,3amma,خاله,عمه,طنط > heart,cup > warmth,home > auntie
king,malik,malek,ملك > crown > ambition,strength > a king
queen,malika,malaka,ملكه > crown,gem > beauty,strength > a queen
prince,amir,ameer,emir,امير > crown,star > ambition,heritage > a prince
princess,amira,ameera,اميره > crown,flower > beauty,indulgence > a princess
sultan,sultana,سلطان,سلطانه > crown,column > heritage,indulgence > a sultan
crown,taj,taaj,تاج > crown > ambition,indulgence > a crown
royal,regal,noble,nabil,nabeel,نبيل > crown > heritage,indulgence > noble
karim,kareem,karima,كريم,كريمه > hand,heart > sharing,warmth > generous
knight,faris,fares,fursan,فارس,فرسان > horse,shield > strength,protection > a knight
captain,pilot,rayyes,rayes,rais,qubtan,ريس,قبطان > anchor,wheel > guidance,trust > a captain
scout,ranger,rover,explorer > compass,flag > discovery
guide,dalil,daleel,murshid,morshed,دليل,مرشد > compass,lamp > guidance > a guide
hadi,hady,هادي > compass,cloud > guidance,calm > calm, and the one who guides
master,muallim,m3allem,ustadh,ostaz,معلم,استاذ > hand,book > craft,knowledge > a master of the trade
maker,sanie,sana3,sanaa,صانع,صنعه,صنايعي > hand > craft,building > a maker
baker,khabbaz,خباز,فران > bread,hand > craft,warmth > a baker
farmer,fallah,falla7,فلاح > wheat,hand > nature,patience > a farmer
fisher,sayyad,sayad,صياد > fish,boat > patience,freshness > a fisherman
tailor,khayyat,khayat,خياط,ترزي > needle,thread > precision,craft > a tailor
carpenter,najjar,naggar,نجار > hand,ladder > craft,building > a carpenter
doctor,hakim,hakeem,7akim,حكيم > lamp,hand > knowledge,care > the wise one, and the doctor
nomad,wanderer,traveller,traveler,pilgrim,rahhal,ra7al,musafir,mosafer,رحال,مسافر > path,compass > journey,freedom > a traveller
pioneer,raid,raed,ra2ed,رائد > flag,rocket > ambition,future > a pioneer
rebel,thair,tha2er,ثائر > flag,flame > rebellion > a rebel
hero,giant,batal,بطل > star,mountain > strength,ambition > a hero
little,tiny,mini,micro,saghir,sagheer,soghayar,صغير,صغيره >  > play,care > small
big,grand,great,max,mega,kabir,kabeer,kbir,azim,كبير,عظيم >  > strength,ambition > great
good,khair,kheir,tayyib,tayeb,خير,طيب >  > care,trust > good
true,truth,haqq,hagg,sidq,sedq,حق,صدق > scale,key > trust,clarity > truth
pure,safi,safy,naqi,naqaa,صافي,نقي,نقاء > drop,ring > clarity,simplicity > pure
clear,wadih,wade7,واضح > eye,drop > clarity > clear
bright,mushriq,moshreq,مشرق > sun > light,joy > bright
bold,brave,jari,shujaa,shuja3,جريء,شجاع > bolt,flag > ambition,strength > brave
wise,smart,dhaki,zaki,ذكي > owl,bulb > knowledge > clever
swift,quick,fast,sarie,saree3,سريع > arrow,wing > speed > fast
slow,mahl,3ala mahlak,بطيء,مهل > snail,hourglass > patience > slow
calm,quiet,still,zen,hudu,hodoo2,sakina,sakeena,هدوء,سكينه > cloud,ring > calm > calm
soft,gentle,naim,na3em,latif,lateef,ناعم,لطيف > feather,cloud > care,calm > gentle
warm,dafi,dafa,dif2,دافي,دفا,دفء > sun,flame > warmth > warmth
wild,barri,bari,بري > leaf,horse > nature,freedom > wild
free,hurr,horr,7or,حر,حره > bird,wing > freedom > free
open,maftuh,maftoo7,مفتوح > door,window > openness > open
simple,plain,basit,baseet,بسيط > ring,button > simplicity > simple
steady,even,level,thabit,sabet,ثابت > anchor,scale > trust,balance > steady
strong,solid,qawi,قوي > mountain,brick > strength > strong
amin,ameen,amina,amana,aman,amaan,امين,امان,امانه > shield,key > trust,protection > trustworthy
happy,merry,jolly,glad,saeed,sa3eed,saada,سعيد,سعاده > smile,sun > joy > happy
joy,farah,fara7,bahja,bahga,suroor,فرح,بهجه,سرور > smile,spark > joy > joy
lucky,hazz,7azz,baraka,barakah,حظ,بركه > star,hand > joy,sharing > a blessing
hope,amal,amaal,raja,rajaa,امل,رجاء > sun,sprout > ambition,future > hope
wish,dream,umniya,hulm,helm,7elm,ahlam,امنيه,حلم,احلام > cloud,moon > ambition,discovery > a dream
faith,iman,eman,ايمان,يقين > star,anchor > trust,calm > faith
grace,niema,ne3ma,nima,نعمه > hand,drop > care,sharing > grace
peace,salam,salaam,سلام > bird,hand > calm,openness > peace
love,amor,hubb,7ob,mahabba,حب,محبه,ود > heart > care,warmth > love
trust,thiqa,seqa,ثقه > key,anchor > trust > trust
care,inaya,3enaya,riaya,re3aya,عنايه,رعايه > hand,heart > care > care
gift,hadiya,hedeya,hiba,heba,هديه,هبه > box,heart > sharing,joy > a gift
glory,majd,magd,مجد,عز,izz > crown,star > ambition,heritage > glory
pride,honour,honor,fakhr,sharaf,فخر,شرف > flag,crown > heritage,strength > pride
victory,win,nasr,fawz,fouz,نصر,فوز > flag,star > ambition,strength > victory
success,najah,naga7,نجاح > star,ladder > ambition,growth > success
rise,sumou,sumu,nuhud,irtiqa,سمو,نهوض,ارتقاء > arrow,sun > growth,ambition > rising
life,vita,viva,haya,hayat,7ayat,umr,3omr,حياه,عمر > sprout,sun > growth,joy > life
beauty,jamal,gamal,husn,hosn,zeina,zina,جمال,حسن,زينه > flower,mirror > beauty > beauty
art,fann,فن > pencil,eye > craft,beauty > art
craft,hirfa,7erfa,sanaa,حرفه > hand,needle > craft > a craft
work,shughl,shoghl,شغل,عمل > hand,gear > craft,building > work
play,laib,le3b,لعب > ball,puzzle > play > play
wisdom,hikma,7ekma,حكمه > owl,lamp > knowledge > wisdom
knowledge,ilm,3elm,maarifa,ma3refa,معرفه > book,lamp > knowledge > knowledge
secret,sirr,serr,سر > key,lock > discovery,protection > a secret
magic,wonder,sihr,se7r,ajab,سحر,عجب > spark,star > transformation,joy > magic
journey,trip,voyage,quest,rihla,re7la,safar,رحله,سفر > path,compass > journey,discovery > a journey
adventure,mughamara,moghamra,مغامره > compass,mountain > discovery,energy > an adventure
return,awda,3awda,رجوع,عوده > door,path > home,heritage > the return
start,begin,origin,bidaya,bedaya,asl,2asl,بدايه,اصل > seed,sun > growth,heritage > the beginning
source,manbaa,manba3,منبع,مصدر > drop,river > freshness,trust > the source
goal,aim,target,hadaf,هدف > arrow,ring > focus,ambition > a goal
mark,sign,alama,3alama,ishara,علامه,اشاره > flag,bell > signal,clarity > a sign
flag,banner,alam,3alam,raya,rayah,علم,رايه > flag > community,ambition > a flag
code,cipher,ramz,رمز,شفره > key,lock > signal,precision > a symbol
signal,radar,sonar > sound,lighthouse > signal
wise,wisely > owl > knowledge
well,wellness > drop > care,balance
kind,kindly > heart > care
pay,paid > arrow,ring > exchange
go,up > arrow > speed,growth
loop > ring > flow,rhythm
sync,node,net,web,wire,cable > link,knot > connection
flow > river,wave > flow
stack > stack > building,layers
core > ring,seed > focus,trust
haven,harbor > anchor,nest > protection,calm
terra,geo > mountain,compass > nature,place
bio,eco > leaf,sprout > nature
uni,omni,pan > ring > connection,openness
hyper,ultra,super,turbo > bolt,rocket > energy,speed
pro,plus > arrow,star > ambition
nano,pico > needle,ring > precision
vector > arrow > precision,speed
meta,quantum,cyber,tech,digi > orbit,spark > future
rocket,jet,launch > rocket > ambition,speed
hourglass > hourglass > time,patience
ladder,sullam,sellem,سلم > ladder > growth,ambition > a ladder
scale,mizan,meezan,ميزان > scale > balance,trust > the scales
puzzle > puzzle > play,discovery
mask > mask > play,transformation
comb,scissors > scissors,comb > craft,precision
bed,pillow,blanket,quilt > bed,cloud > calm,home
linen,cotton,wool,qutn,2otn,قطن,صوف > thread,cloud > care,nature > cotton
silk,velvet,harir,7arir,حرير,مخمل > thread,gem > beauty,indulgence > silk
hearth > flame,house > home,warmth
shop,store,dukkan,dokkan,ma7al,دكان,محل > bag,door > community,exchange > the corner shop
side,land,ville,field > > place
`;

function parseLexicon(): Map<string, Meaning> {
  const out = new Map<string, Meaning>();
  const ids = (s: string | undefined): string[] => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  for (const line of RAW.split('\n')) {
    if (!line.trim()) continue;
    const [keys, symbols, concepts, gloss] = line.split('>').map((x) => x.trim());
    const meaning: Meaning = { symbols: ids(symbols), concepts: ids(concepts), ...(gloss ? { gloss } : {}) };
    for (const k of ids(keys)) {
      const key = fold(k);
      if (key && !out.has(key)) out.set(key, meaning);
    }
  }
  return out;
}

export const LEXICON: Map<string, Meaning> = parseLexicon();

/** A word's meaning, through its plural and other written forms. */
export function meaningOf(word: string): Meaning | undefined {
  for (const s of stems(fold(word))) {
    const m = LEXICON.get(s);
    if (m) return m;
  }
  return undefined;
}

/* ── splitting ─────────────────────────────────────────────────────── */

/** Endings that carry no meaning of their own, so "Seedling" is still a seed. */
const ENDINGS = new Set(['a', 'o', 'y', 'i', 'e', 'ia', 'io', 'ie', 'ly', 'er', 'ers', 'ery', 'ify', 'ora', 'ara', 'ella', 'ette', 'ling', 'ish', 'ful', 'ist', 'ium', 'ix', 'ex', 'zy', 'ah', 'en', 'on', 'us', 'is', 'um', 'ina', 'ino', 'ana', 'ano', 'eo', 's', 'es', 'co', 'ity', 'ito', 'ita']);

/** Ordinary words a compound name is often built with, which carry no meaning of their own here. */
const PLAIN = new Set('red black white blue green grey gray pink cold hot back kick made make side post ever every free new big top high low day way ware work works shop land field ford ton ville town port view point line lane yard mill hill dale wood stone ster smith man kind ful less hood ship craft mark mate mind set box car cast cap stack flow hub lab labs base bit byte code data net web app pay cash coin fund bank desk dock door gate hall house room nest hive den loft barn farm fresh good true pure fair fine best first next ever more plus one two three'.split(' '));

export interface NamePart { text: string; meaning?: Meaning }

/** "Moonwell" → moon + well; "BlueFox Labs" → blue, fox, labs. */
export function splitName(name: string): NamePart[] {
  const written = name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])(\d)/g, '$1 $2')
    .split(/[^A-Za-z0-9؀-ۿ']+/).filter(Boolean);
  const parts: NamePart[] = [];
  for (const w of written) {
    const whole = meaningOf(w);
    if (whole) { parts.push({ text: w, meaning: whole }); continue; }
    const f = fold(w);
    if (isArabic(f) || f.length < 5) { parts.push({ text: w }); continue; }
    let best: NamePart[] | undefined;
    let bestScore = 0;
    for (let i = 2; i <= f.length - 2; i++) {
      const a = f.slice(0, i), b = f.slice(i);
      const ma = a.length >= 3 ? LEXICON.get(a) : undefined;
      const mb = b.length >= 3 ? LEXICON.get(b) : undefined;
      let score = 0;
      // A split is only real when BOTH halves are words: "Sun|fold", never "Sunf|old". A half we hold no
      // meaning for still has to be a plain English word, or a name ending ("Ledger|ly").
      if (ma && mb) score = 10 + Math.min(a.length, b.length);
      else if (ma && a.length >= 3 && (PLAIN.has(b) || (a.length >= 4 && ENDINGS.has(b)))) score = 4 + a.length;
      else if (mb && b.length >= 3 && PLAIN.has(a)) score = 3 + b.length;
      if (score > bestScore) {
        bestScore = score;
        best = [{ text: w.slice(0, i), ...(ma ? { meaning: ma } : {}) }, { text: w.slice(i), ...(mb ? { meaning: mb } : {}) }];
      }
    }
    if (best) parts.push(...best.filter((p) => p.meaning));
    else parts.push({ text: w });
  }
  return parts;
}

/* ── the reading ───────────────────────────────────────────────────── */

export interface NameReading {
  script: Script;
  traits: NameTraits;
  /** What the name means, strongest first; evidence is the part of the name that says so. */
  truths: Truth[];
  parts: NamePart[];
}

const ARABIC_DOTTED = /[بتثجخذزشضظغفقني]/;
const ARABIC_ROUND = /[هوةمصضفق]/;
/** Words that are part of a company's name but not of its initials: "The", "and", "of", "Co". */
const SMALL = new Set(['the', 'and', 'of', 'for', 'a', 'an', 'co', 'inc', 'ltd', 'llc', 'al', 'el', '&']);

export function analyzeName(name: string): NameReading {
  const clean = name.trim().replace(/\s+/g, ' ');
  const script: Script = isArabic(clean) ? 'arabic' : 'latin';
  const words = clean.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s\-_/.]+/).filter(Boolean);
  const big = words.filter((w) => !SMALL.has(w.toLowerCase()));
  const initialOf = (w: string): string => {
    const bare = script === 'arabic' ? w.replace(/^ال/, '') : w;
    const ch = [...bare].find((c) => /[A-Za-z0-9؀-ۿ]/.test(c)) ?? '';
    return ch.toUpperCase();
  };
  const initials = (big.length ? big : words).slice(0, 2).map(initialOf).join('');
  const lettersOnly = [...clean].filter((c) => /[A-Za-zء-ي]/.test(c));
  const lower = clean.toLowerCase();
  const double = lower.match(/([a-z])\1/)?.[0];

  const parts = splitName(clean);
  const symbols: SymbolId[] = [];
  const truths: Truth[] = [];
  parts.forEach((p, i) => {
    if (!p.meaning) return;
    for (const s of p.meaning.symbols) if (!symbols.includes(s) && symbols.length < 3) symbols.push(s);
    p.meaning.concepts.forEach((concept, j) => {
      if (truths.some((t) => t.concept === concept)) return;
      // The first word of a name and the first meaning of a word carry most of what people hear.
      truths.push({ concept, weight: Math.max(0.3, 0.62 - i * 0.08 - j * 0.14), evidence: p.text, from: 'name' });
    });
  });

  return {
    script,
    traits: {
      words,
      initials,
      letters: lettersOnly.length,
      ...(double ? { double } : {}),
      hasRound: script === 'arabic' ? ARABIC_ROUND.test(clean) : /[oO0]/.test(clean),
      hasDot: script === 'arabic' ? ARABIC_DOTTED.test(clean) : /[ij]/.test(clean),
      symbols,
    },
    truths: truths.sort((a, b) => b.weight - a.weight),
    parts,
  };
}
