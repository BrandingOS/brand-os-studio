/**
 * Lines only this trade could say. Each is tagged with the concepts it serves, so the hero line
 * of a brand can be true to its idea AND its trade at once, which is the test a good poster passes.
 *
 * A leading mark sets the register, so a quiet brand never gets a shouting line:
 *   !  loud     ~  quiet     ^  dry or playful     =  formal     (none) plain
 *
 * Rules the bank keeps: seven words or fewer; nothing the owner did not tell us (no dates, no
 * numbers, no prizes); no borrowed marketing words; readable aloud without tripping.
 */
import type { ConceptId, SectorId } from '../../core/types';

export type Register = '!' | '~' | '^' | '=' | '';
export interface Line { text: string; register: Register; concepts: ConceptId[] }
export interface SectorCopy {
  /** The trade as a noun that can start a tagline: "Coffee, unhurried." */
  trade: string;
  /** The same in Arabic. */
  ar: string;
  lines: Line[];
  /** Two to four words each. */
  calls: string[];
}

export function parseLine(raw: string): Line {
  const [body, tags = ''] = raw.split('#');
  const m = /^([!~^=]) /.exec(body);
  return { text: (m ? body.slice(2) : body).trim(), register: (m ? m[1] : '') as Register, concepts: tags.split(',').map((t) => t.trim()).filter(Boolean) };
}

type Row = [id: string, trade: string, ar: string, calls: string, lines: string[]];

const ROWS: Row[] = [
  ['coffee', 'coffee', 'قهوة', 'Order beans|Find the bar|See the roasts', [
    '~ Slow roast. Slower mornings. #patience,calm,rhythm,time', 'The first cup is the honest one. #trust,rhythm,clarity,freshness', '^ Mornings, with a point. #energy,rhythm,joy,light',
    'Roasted by people who drink it. #craft,care,trust,knowledge', '~ Stay for the second cup. #warmth,community,home,openness,sharing', '! Wake up properly. #energy,strength,focus,night',
    'Beans first. Everything else after. #focus,simplicity,precision,heritage', '^ We already know your usual. #community,warmth,care,place']],
  ['tea', 'tea', 'شاي', 'Shop the leaves|Read the brew guide|Find your blend', [
    '~ Put the kettle on. #warmth,home,calm,rhythm', '~ Three minutes, well spent. #patience,time,calm,focus', 'One leaf, a whole afternoon. #nature,simplicity,time,indulgence',
    '^ Steep. Sip. Say less. #calm,simplicity,focus,balance', 'The second cup is the conversation. #sharing,connection,community,warmth,voice', '~ Poured slowly, on purpose. #patience,craft,care,heritage']],
  ['bakery', 'bread', 'خبز', 'Order a loaf|See today\'s bake|Find the bakery', [
    '! Out of the oven. Into your morning. #freshness,warmth,rhythm,energy', '~ Flour, water, salt, time. #patience,simplicity,craft,time,heritage', 'Bread that was dough at dawn. #freshness,craft,light,night',
    '^ Follow your nose. #discovery,joy,place,community', 'The crust tells you everything. #craft,trust,clarity,precision', '~ Still warm when you arrive. #warmth,freshness,care,home',
    '^ Butter is a love language. #indulgence,joy,care,sharing']],
  ['restaurant', 'food', 'طعام', 'Book a table|See the menu|Order tonight', [
    'Pull up a chair. #warmth,openness,community,home', '~ Come hungry. Leave slowly. #patience,indulgence,calm,time', '^ Order one more for the table. #sharing,community,joy,indulgence',
    'Cooked the long way. #craft,patience,heritage,care', '! The kitchen is open. #openness,energy,freshness,night', '^ Elbows on the table, please. #play,home,rebellion,joy',
    'Worth crossing town for. #place,discovery,ambition,journey']],
  ['grocery', 'groceries', 'بقالة', 'Shop the shelves|See what\'s fresh|Find the shop', [
    'Good things, close to home. #freshness,home,place,community', 'The good tomatoes are in. #freshness,joy,discovery,nature', '^ Everything you forgot, and dinner. #simplicity,care,home,rhythm',
    'Ask us where it grew. #trust,nature,clarity,knowledge', 'Ask what\'s good today. #freshness,guidance,community,warmth', 'The corner that feeds the street. #community,place,sharing,heritage',
    '~ Dinner starts here. #home,rhythm,warmth,sharing']],
  ['drinks', 'drinks', 'مشروبات', 'Shop the range|Find a stockist|Pour one out', [
    '! Cold. Poured. Gone. #freshness,speed,energy,simplicity', '^ Thirst, handled. #simplicity,trust,clarity,play', 'The first sip settles it. #trust,joy,clarity,craft',
    '^ Shake well. Share badly. #joy,play,sharing,indulgence', 'Made for the first round. #sharing,community,joy,connection', '~ Bottled when it was ready. #patience,craft,time,nature',
    'Open something good tonight. #indulgence,joy,night,warmth']],
  ['sweets', 'sweets', 'حلويات', 'Fill a box|See the counter|Send a box', [
    '^ Dessert first. Questions later. #joy,play,indulgence,rebellion', '~ One more. Then one more. #indulgence,joy,patience,rhythm', '^ Made to be shared. Rarely is. #sharing,indulgence,play,community',
    'The last bite is the best. #indulgence,time,joy,craft', '! Sugar, butter, no apologies. #indulgence,rebellion,energy,clarity', '~ Small, sweet, made properly. #craft,care,simplicity,precision',
    'A box says it better. #sharing,care,connection,warmth,voice']],
  ['farm', 'farming', 'زراعة', 'Order this week\'s box|Visit the farm|Buy direct', [
    '~ Grown slowly, picked on time. #patience,nature,time,precision', '^ Mud on the boots. Good sign. #nature,craft,trust,joy', 'The field decides the menu. #nature,freshness,rhythm,place',
    '! From our ground to your kitchen. #freshness,home,connection,place', '^ The season does the seasoning. #nature,time,freshness,simplicity', 'Know the hands that grew it. #trust,care,community,clarity,heritage',
    'Good soil, good everything. #nature,growth,simplicity,heritage']],
  ['hotel', 'hospitality', 'ضيافة', 'Book a room|See the rooms|Plan your stay', [
    '~ Your room is ready. #care,calm,home,trust', '^ Do not disturb. We mean it. #calm,protection,night,play', '~ Sleep in. We\'ll keep breakfast. #care,patience,calm,warmth',
    '! Check in. Switch off. #calm,simplicity,freedom,balance', 'We left the light on. #night,warmth,home,light,guidance', 'A good bed changes everything. #calm,transformation,care,indulgence',
    '= Every stay, quietly looked after. #care,trust,indulgence,precision,place']],
  ['travel', 'travel', 'سفر', 'Plan a trip|See the routes|Start packing', [
    '! Go where the map gets vague. #discovery,journey,ambition,rebellion,freedom', '~ Take the long way there. #journey,patience,discovery,calm', 'Pack light. Come back different. #transformation,journey,simplicity,freedom',
    '^ Out of office. Properly. #freedom,calm,play,joy', 'The window seat is yours. #discovery,care,joy,light,place', 'We planned it. You live it. #guidance,trust,care,simplicity',
    '! Somewhere is waiting. #ambition,discovery,future,energy']],
  ['events', 'events', 'مناسبات', 'Plan your day|Check a date|See past events', [
    '! Tonight has a plan. #rhythm,energy,joy,precision,night', '~ You enjoy it. We\'ll run it. #care,calm,trust,guidance,simplicity', '^ The good kind of crowded. #community,joy,sharing,energy',
    '= Every detail, already handled. #precision,trust,care,craft', 'Doors at seven. Memories after. #time,joy,rhythm,connection', 'A day people talk about. #joy,ambition,time,connection,voice',
    '! Raise a glass. Then another. #joy,sharing,indulgence,warmth']],
  ['dental', 'dentistry', 'طب الأسنان', 'Book a check-up|Meet the team|Join as a patient', [
    '^ Open wide. Relax wider. #calm,play,care,joy', 'Smiles, looked after properly. #care,trust,craft,precision', '~ Gentle hands. Clear answers. #care,clarity,calm,trust,knowledge',
    'A dentist you won\'t put off. #openness,trust,care,warmth,rhythm', '! Show your teeth. #joy,strength,ambition,rebellion,energy', '^ Brave is optional here. #calm,play,care,openness,protection',
    'See you in six months. #rhythm,trust,time,warmth,community']],
  ['clinic', 'healthcare', 'رعاية صحية', 'Book a visit|Find a doctor|Ask a question', [
    '~ Tell us where it hurts. #care,openness,voice,trust', 'Listened to. Then treated. #care,voice,clarity,trust,patience', '= Answers in plain language. #clarity,knowledge,trust,simplicity',
    '~ Take a seat. We have time. #patience,calm,care,warmth,time', 'Good care starts with listening. #care,voice,trust,knowledge', '^ No silly questions in here. #openness,play,warmth,guidance',
    'Feeling better starts at the door. #openness,care,warmth,transformation,protection']],
  ['mental-health', 'therapy', 'دعم نفسي', 'Book a session|See how it works|Talk to someone', [
    '~ Start anywhere. We\'ll listen. #openness,voice,care,patience', '~ You talk. We stay. #voice,trust,care,calm', 'A quiet room for loud thoughts. #calm,balance,protection,voice',
    '~ Nothing to fix today. Just talk. #patience,calm,openness,simplicity', 'One good hour a week. #rhythm,time,focus,balance', '~ Say it out loud. #voice,openness,freedom,clarity',
    'Come exactly as you are. #openness,care,warmth,trust']],
  ['pharmacy', 'pharmacy', 'صيدلية', 'Refill a prescription|Ask a pharmacist|Find the pharmacy', [
    '~ Ask the pharmacist. Really. #guidance,knowledge,openness,trust', '! The light that stays on. #night,trust,protection,light,care', '~ Awake when the fever is. #night,care,protection,trust,signal',
    'The right thing, explained properly. #clarity,knowledge,precision,guidance', '^ We read the small print. #clarity,precision,care,knowledge', 'Feel better. Start at the counter. #care,guidance,warmth,community',
    '= Care, measured exactly. #precision,care,trust,balance']],
  ['fitness', 'fitness', 'لياقة', 'Start today|Book a session|See the timetable', [
    '! One more rep. #strength,ambition,energy,patience', '! Show up. The rest follows. #rhythm,trust,simplicity,growth', '! Stronger than last Tuesday. #growth,strength,time,transformation',
    '^ Sweat now. Brag later. #energy,joy,play,ambition', 'The floor is yours. #freedom,openness,strength,community', '~ Rest days count too. #balance,patience,care,calm',
    '! Lift. Rest. Repeat. #rhythm,strength,simplicity,focus']],
  ['yoga', 'yoga', 'يوغا', 'Book a class|See the timetable|Try a first class', [
    '~ Breathe in. Stay a while. #calm,patience,flow,time', '~ Leave the day at the door. #calm,freedom,balance,transformation', 'The mat is always there. #trust,rhythm,home,openness',
    '~ Bend a little. Soften a lot. #flow,care,balance,play', '^ Fall over. Laugh. Try again. #play,joy,openness,growth', 'One hour, entirely yours. #focus,freedom,time,care',
    '~ Slow is a strength. #patience,strength,balance,focus']],
  ['beauty', 'skincare', 'تجميل', 'Find your routine|Shop the shelf|Ask about skin', [
    '~ Skin first. Everything else after. #focus,care,simplicity,nature', '^ Two minutes. Every night. Worth it. #rhythm,patience,care,night', 'Fewer bottles, better ones. #simplicity,precision,focus,clarity',
    '~ Your face, well rested. #calm,care,beauty,light', '^ Read the label. We dare you. #clarity,trust,rebellion,knowledge', 'Glow is a side effect. #light,beauty,nature,joy',
    '= Made carefully. Worn daily. #craft,rhythm,care,precision']],
  ['hair', 'hair', 'العناية بالشعر', 'Book a chair|See the cuts|Walk right in', [
    '^ Sit down. Look up. Walk taller. #transformation,joy,ambition,strength', 'The cut does the talking. #craft,voice,precision,beauty', '! Walk out different. #transformation,rebellion,energy,freedom',
    '~ Same chair. Same hands. Every time. #trust,rhythm,heritage,care,community', '^ Bring a photo. Or don\'t. #openness,play,trust,freedom', 'Sharp lines. Easy chat. #precision,warmth,community,craft',
    '^ Good hair forgives a lot. #joy,play,beauty,indulgence']],
  ['fragrance', 'scent', 'عطر', 'Find your scent|Shop the bottles|Try a sample', [
    '~ Worn close. Remembered longer. #time,indulgence,beauty,night,layers', 'The room notices first. #signal,beauty,ambition,voice', '~ First the top note. Then you. #layers,discovery,time,patience',
    'One spray. A whole evening. #night,simplicity,indulgence,focus', '~ It stays after you leave. #time,night,heritage,layers', '= Blended slowly. Worn boldly. #patience,craft,ambition,heritage',
    '^ Smell like you meant it. #ambition,play,rebellion,clarity']],
  ['fashion', 'clothing', 'أزياء', 'Shop new in|See the collection|Find your size', [
    'Wear it out. Then again. #strength,time,rhythm,nature', '! Dress like you mean it. #ambition,rebellion,energy,clarity', '~ Cut well. Worn often. #craft,precision,simplicity,time',
    '^ Wardrobe arguments, settled. #simplicity,clarity,play,trust', 'The fit is the whole point. #precision,focus,craft,beauty', '~ Clothes that keep their shape. #strength,trust,time,craft',
    '! Wear the loud one. #rebellion,ambition,energy,freedom,joy']],
  ['jewellery', 'jewellery', 'مجوهرات', 'See the pieces|Book a fitting|Start a commission', [
    '~ Worn daily. Kept forever. #time,rhythm,heritage,trust', 'Small enough to mean everything. #care,beauty,connection,indulgence', '~ Made once. Passed on. #heritage,time,craft,sharing',
    'The box is half the moment. #joy,sharing,indulgence,discovery', '= Gold, shaped with patience. #patience,craft,indulgence,precision', '^ Yes is a good start. #connection,joy,play,ambition',
    'It catches the light first. #light,beauty,signal,focus']],
  ['kids', 'toys', 'ألعاب', 'Shop by age|Find a gift|See what\'s new', [
    '^ Built for small hands, big plans. #play,ambition,growth,craft,care', '! Go on, make a mess. #play,freedom,joy,rebellion', '^ Grown-ups may borrow it. #play,sharing,joy,community',
    '^ Soft on knees. Tough on boredom. #care,strength,play,protection', 'Rainy days, sorted. #simplicity,joy,trust,home', '^ Again! Again! Again! #rhythm,joy,play,energy',
    'Made to be dropped. Often. #strength,play,trust,craft']],
  ['pets', 'pet care', 'رعاية الحيوانات', 'Book a stay|Meet the team|Bring them in', [
    '^ No thank-you card. Watch the tail. #joy,care,voice,play', '~ Treated like family. Because they are. #care,home,community,trust', '^ Muddy paws welcome. #openness,play,warmth,home',
    '^ Home from home, with more naps. #home,calm,care,play,night', '^ We speak fluent tail wag. #voice,knowledge,play,joy', '~ Left with us. Looked after. #trust,care,protection,calm',
    '! Walks. Treats. Repeat. #rhythm,joy,energy,simplicity']],
  ['home-goods', 'homeware', 'أثاث', 'Shop the room|See what\'s new|Find a piece', [
    '~ Things you\'ll use every day. #rhythm,simplicity,home,craft', 'Made to be lived with. #home,time,strength,care', '~ A house needs a few good things. #simplicity,home,focus,craft',
    '^ Buy it once. Dust it forever. #time,strength,play,trust', '^ The good chair is taken. #home,joy,play,warmth', '~ Quiet objects for loud days. #calm,balance,beauty,simplicity',
    'Set the table. Leave it set. #sharing,home,rhythm,warmth']],
  ['interiors', 'interiors', 'تصميم داخلي', 'Start a project|See our rooms|Book a visit', [
    '~ Rooms that know you. #care,home,knowledge,warmth', 'Start with the light. #light,clarity,focus,simplicity', '^ Your sofa deserves better neighbours. #play,beauty,balance,joy',
    '~ A home that fits like a coat. #home,precision,care,craft', 'Nothing in it by accident. #precision,focus,craft,clarity', '= Space, considered inch by inch. #precision,craft,patience,balance,layers',
    'Walk in. Breathe out. #calm,transformation,openness,home']],
  ['architecture', 'architecture', 'عمارة', 'See the work|Start a brief|Visit a project', [
    '= Buildings that earn their ground. #place,trust,strength,building,ambition', 'Drawn for the people inside. #care,community,openness,home,craft', '~ Light is a building material. #light,craft,simplicity,knowledge',
    '= Every line holds something up. #precision,strength,building,clarity', 'Start with the site. Listen. #place,nature,patience,voice', '^ We argue about door handles. #precision,craft,play,care',
    'Drawn for the hundredth year. #time,heritage,strength,patience,future']],
  ['real-estate', 'property', 'عقارات', 'Find a home|Book a viewing|Value my home', [
    '! Here are your keys. #trust,joy,home,simplicity,transformation', 'The right door exists. #guidance,discovery,trust,openness,home', '~ We find it. You live in it. #guidance,care,home,simplicity',
    '= Straight answers on every street. #clarity,trust,place,knowledge', 'Viewings without the sales voice. #clarity,trust,openness,rebellion,voice', 'Know the street before you buy. #knowledge,place,guidance,community',
    '~ Home is a decision. Take your time. #patience,home,care,guidance,time']],
  ['construction', 'building', 'مقاولات', 'Get a quote|See our builds|Start a project', [
    '! Built right. First time. #precision,trust,strength,craft', '= We turn drawings into addresses. #building,transformation,precision,place', 'Good foundations. No surprises. #trust,clarity,strength,building',
    '^ We show up. Then we tidy up. #trust,care,rhythm,clarity', 'Walk the site with us. #openness,clarity,trust,guidance', '! Solid from the ground up. #strength,building,trust,growth',
    '^ Measure twice. Then once more. #precision,patience,care,craft']],
  ['cleaning', 'cleaning', 'تنظيف', 'Book a clean|Get a quote|See what\'s included', [
    '^ Come home to nothing to do. #calm,home,freedom,simplicity', '! Done before you\'re back. #speed,simplicity,trust,care', '~ The quiet kind of clean. #calm,care,simplicity,precision',
    '^ We notice skirting boards. #precision,care,play,craft', 'Your Saturday, handed back. #freedom,time,care,joy', '^ Spotless is where we start. #ambition,precision,play,strength',
    'Clean floors. Clear head. #clarity,calm,balance,freshness']],
  ['software', 'software', 'برمجيات', 'Get started|See how it works|Read the docs', [
    '! Open it. Get it done. Close it. #simplicity,speed,focus,flow', '~ Less to learn. More to finish. #simplicity,clarity,flow,focus', 'The tool gets out of the way. #simplicity,flow,calm,freedom',
    '^ Fewer tabs. Better Mondays. #simplicity,joy,play,focus,calm', '= Built for real workdays. #building,trust,craft,precision,strength', 'It works. Then it helps. #trust,guidance,simplicity,growth',
    '! Ship it before lunch. #speed,ambition,energy,building']],
  ['ai', 'AI', 'ذكاء اصطناعي', 'Try it out|See an example|Read how it works', [
    'Ask properly. Get a proper answer. #clarity,knowledge,precision,trust', '~ The dull parts, done. #simplicity,freedom,speed,flow,transformation', '^ It reads the manual for you. #knowledge,guidance,play,simplicity',
    'You stay in charge. #trust,protection,freedom,guidance,clarity', '! Think faster. Check everything. #speed,precision,knowledge,trust', '= Clever, and clear about its limits. #clarity,trust,knowledge,precision',
    'Show your working. We do. #clarity,trust,openness,knowledge,future']],
  ['security', 'security', 'حماية', 'Check your cover|Talk to us|See how it works', [
    '~ Sleep. We\'re watching. #night,protection,calm,trust,signal', '= Nothing gets in unannounced. #protection,signal,strength,precision', '! Locked means locked. #protection,strength,clarity,trust,simplicity',
    '~ Quiet is our best report. #calm,signal,trust,focus', 'We worry. You carry on. #care,protection,freedom,calm', '= Seen early. Stopped early. #signal,speed,focus,precision,knowledge,future',
    '^ Paranoid, professionally. #play,precision,protection,rebellion,focus']],
  ['data', 'data', 'بيانات', 'See a demo|Ask a question|Read the method', [
    'The number behind the hunch. #clarity,knowledge,discovery,precision,trust', '~ Less dashboard. More answer. #simplicity,clarity,focus,calm', '= Count once. Trust it everywhere. #trust,precision,simplicity,connection',
    '^ Your spreadsheet has opinions. #rebellion,clarity,play,discovery,voice', 'See it before the meeting. #speed,signal,clarity,focus', 'Ask the question. Watch it answer. #discovery,clarity,knowledge,speed',
    '= Every figure, traced to its source. #trust,clarity,precision,knowledge']],
  ['fintech', 'money', 'مدفوعات', 'Get paid|Open an account|See the fees', [
    '! Paid. Just like that. #speed,simplicity,exchange,joy', '^ Chasing invoices is nobody\'s job. #freedom,rebellion,simplicity,play', 'Your money, where you can see it. #clarity,trust,protection,simplicity',
    '~ Send it. Forget about it. #simplicity,trust,calm,flow,speed', '! Payday, on your schedule. #freedom,time,ambition,rhythm', '= Every transfer, accounted for. #trust,precision,clarity,protection',
    '^ Less admin. More actual work. #simplicity,freedom,focus,craft']],
  ['bank', 'banking', 'خدمات مصرفية', 'Open an account|Talk to us|Find a branch', [
    '= Here when it matters. #trust,care,time,protection,strength', '~ Money, kept properly. #trust,protection,craft,simplicity,precision', '^ A bank that answers the phone. #voice,care,warmth,openness,rebellion,community',
    '= Steady hands for long plans. #trust,patience,time,strength,growth,balance', '^ Ask us anything. Twice, if needed. #openness,guidance,clarity,patience,knowledge', '~ Save a little. Sleep a lot. #calm,growth,rhythm,protection,balance',
    '= Your plans, taken seriously. #ambition,care,trust,future,growth']],
  ['insurance', 'insurance', 'تأمين', 'Get a quote|Make a claim|Check your cover', [
    '~ For the day you hope never comes. #protection,care,trust,time', '! Claim made. Claim paid. #speed,trust,clarity,simplicity,exchange', '= Read every word. We wrote them plainly. #clarity,trust,openness,voice',
    '^ Boring, until you need us. #trust,play,calm,protection,strength', '~ Covered. Carry on. #calm,freedom,simplicity,protection', 'Someone picks up. Every time. #care,trust,voice,rhythm,warmth',
    '= The small print, in large print. #clarity,openness,trust,rebellion']],
  ['accounting', 'accounting', 'محاسبة', 'Book a call|Send your books|See what we do', [
    '^ We like receipts. Send them. #play,simplicity,care,trust,precision', '^ Balanced books. Early nights. #balance,calm,precision,freedom,time', '~ Tax season, without the season. #calm,simplicity,time,freedom',
    '= Every figure, where it belongs. #precision,clarity,trust,balance', 'Know your numbers. Sleep better. #clarity,knowledge,calm,trust', '^ Shoeboxes welcome. #openness,play,warmth,care,simplicity',
    '= Plain answers about your money. #clarity,trust,guidance,voice']],
  ['law', 'law', 'محاماة', 'Book a consultation|Ask a question|Meet the partners', [
    '= Read before you sign. #protection,clarity,knowledge,precision,guidance,patience', '= In your corner. On the record. #trust,protection,strength,voice,care', '= Plain words. Firm ground. #clarity,trust,strength,simplicity,voice',
    '= We read the clause nobody reads. #precision,knowledge,protection,focus,care', 'Ask early. It costs less. #guidance,clarity,time,trust,speed', '= Your side, argued properly. #strength,craft,voice,trust,ambition',
    '~ Bring the whole story. #openness,voice,patience,care,trust']],
  ['consulting', 'advice', 'استشارات', 'Book a call|Read our thinking|Start a project', [
    '= Clear thinking, on the table. #clarity,knowledge,openness,focus', '^ We ask the awkward question. #rebellion,clarity,discovery,voice,trust', 'Fewer slides. Better decisions. #simplicity,focus,clarity,precision',
    '= Decide once. Decide well. #focus,precision,trust,guidance,ambition', 'A second opinion, given straight. #guidance,trust,clarity,care,connection', 'We stay until it works. #trust,patience,building,care,strength',
    '! Know your next move. #guidance,ambition,future,focus,journey']],
  ['recruitment', 'hiring', 'توظيف', 'Find a role|Hire with us|Send your CV', [
    'The right person changes everything. #transformation,connection,growth,discovery,focus', '^ We read the whole CV. #care,precision,play,patience,knowledge', '= People first. Paperwork second. #care,community,simplicity,warmth',
    '! Monday looks different now. #transformation,future,joy,ambition,growth', '~ Good work finds good people. #connection,trust,craft,community', '= Introductions worth making. #connection,precision,trust,exchange,focus',
    'Meet your next colleague. #connection,openness,discovery,community,growth']],
  ['education', 'learning', 'تعليم', 'See the courses|Book a lesson|Start learning', [
    '! Ask more questions. #discovery,knowledge,voice,openness,rebellion', '~ Learn it once. Keep it. #time,knowledge,patience,trust,growth', 'The lesson that finally clicks. #clarity,discovery,joy,knowledge,transformation',
    '^ Wrong answers welcome. #openness,play,growth,care,freedom', '= Taught by people who do it. #craft,trust,knowledge,guidance', '! Smarter by Friday. #growth,speed,ambition,time,energy',
    '~ Start where you are. #openness,patience,guidance,journey,care']],
  ['kids-education', 'early years', 'حضانة', 'Book a visit|See a day|Join the list', [
    '^ Small people. Big questions. #discovery,play,knowledge,growth,joy', '! Paint first. Tidy later. #play,freedom,joy,rebellion,craft', '~ They grow. We notice. #growth,care,patience,focus,time',
    '^ Why? Why? Why? Good. #discovery,voice,play,knowledge,rhythm', 'A good day, every day. #rhythm,joy,care,trust,home', '~ Hands held. Then let go. #care,freedom,growth,trust,guidance,protection',
    '^ Muddy knees mean learning. #play,nature,discovery,joy']],
  ['publishing', 'books', 'كتب', 'Browse the shelves|See what\'s new|Ask for a pick', [
    '~ One more chapter. #patience,indulgence,night,time,discovery', '^ Judge it by the cover. Then read. #play,beauty,discovery,rebellion', 'Books chosen by readers. #care,community,knowledge,trust,craft',
    '~ Get lost on purpose. #discovery,freedom,journey,calm', 'The good shelf starts here. #discovery,knowledge,home,place', '= Words, set properly. #craft,precision,voice,beauty',
    '^ Ask us. We have opinions. #voice,guidance,play,knowledge,community']],
  ['podcast', 'audio', 'بودكاست', 'Listen now|Hear the latest|Follow the show', [
    '! Press play. #simplicity,energy,play,rhythm,speed', '~ Good company for the commute. #warmth,rhythm,community,journey,connection', '^ We talk. You do the dishes. #play,rhythm,home,voice,sharing',
    'Conversations worth overhearing. #voice,discovery,connection,knowledge', '~ One voice, close to the mic. #voice,focus,calm,warmth,craft', 'New episode. Same curiosity. #rhythm,discovery,trust,knowledge',
    '! Turn it up. #energy,voice,joy,rebellion']],
  ['film', 'film', 'أفلام', 'Watch the reel|Start a project|See the work', [
    '! Roll camera. #energy,rhythm,craft,ambition', '~ Every frame earns its place. #precision,craft,focus,beauty', '= Stories, cut with care. #voice,craft,care,precision',
    '^ Fix it in the script. #craft,play,knowledge,precision,rebellion', 'The story comes first. #voice,focus,clarity,trust', '~ Lit like it matters. #light,care,beauty,craft',
    '! Watch to the end. #discovery,patience,voice,time']],
  ['photography', 'photography', 'تصوير', 'Book a shoot|See the work|Check dates', [
    '~ Hold still. Or don\'t. #freedom,play,openness,calm,joy', 'The second it happens. #time,speed,focus,discovery,precision', '~ Light does the hard part. #light,simplicity,nature,craft',
    '^ Your good side is both. #joy,care,play,beauty,warmth', 'Pictures worth printing. #time,craft,beauty,trust,heritage', '~ Look here. Now breathe. #calm,care,guidance,focus',
    'One frame says it. #focus,simplicity,voice,clarity']],
  ['music', 'music', 'موسيقى', 'Listen now|See the dates|Hear the new one', [
    '! Louder, please. #energy,rebellion,joy,voice', '~ Play it again. #rhythm,joy,time,patience,indulgence', '! Side A starts now. #rhythm,energy,time,heritage',
    'Made in a room, by people. #craft,community,warmth,voice,heritage', '^ Three chords and an opinion. #rebellion,voice,simplicity,play', '~ Listen all the way through. #patience,focus,flow,time,calm',
    'The chorus you\'ll hum tomorrow. #joy,time,rhythm,connection']],
  ['games', 'games', 'ألعاب', 'Play now|Watch the trailer|Join the game', [
    '! One more go. #play,rhythm,joy,patience,energy', '^ Lose gloriously. Try again. #play,joy,rebellion,growth,strength', '! Press start. #energy,simplicity,speed,play',
    '^ Bring a friend. Beat a friend. #sharing,community,play,connection,joy', '~ Worlds worth getting lost in. #discovery,journey,craft,layers,indulgence', '^ Sleep is a side quest. #night,play,rebellion,indulgence',
    '! Your turn. #play,openness,sharing,rhythm,voice']],
  ['design-studio', 'design', 'تصميم', 'See the work|Start a project|Say hello', [
    '= Make it clear. Then make it good. #clarity,craft,precision,simplicity', '^ We sweat the kerning. #precision,craft,play,care,focus', 'Good work, shown plainly. #clarity,trust,simplicity,craft,openness',
    '! Looks right because it is. #precision,trust,clarity,beauty,strength', '^ Fewer fonts. Stronger opinions. #simplicity,rebellion,voice,focus,play', '~ Ideas first. Pixels after. #knowledge,focus,craft,patience,clarity',
    'Designed to be used. #strength,craft,trust,building,simplicity']],
  ['marketing', 'marketing', 'تسويق', 'Start a campaign|See the work|Book a call', [
    '! Say it once. Mean it. #clarity,voice,trust,simplicity,focus', '^ Fewer buzzwords. More buyers. #clarity,rebellion,growth,simplicity,play', 'Get noticed for the right thing. #signal,focus,trust,voice,ambition',
    '! Louder where it counts. #energy,voice,signal,focus,precision', '= The brief, answered properly. #precision,craft,trust,clarity', 'People first. Then the click. #care,community,connection,trust,warmth',
    '^ We read the comments. #voice,community,play,care,knowledge']],
  ['nonprofit', 'charity', 'عمل خيري', 'Give today|Volunteer with us|See where it goes', [
    '! Show up for each other. #community,care,connection,sharing,strength', '~ Small help, given often. #rhythm,care,sharing,patience,simplicity', 'Every gift, pointed somewhere. #clarity,trust,precision,sharing,focus',
    '~ Nobody does this alone. #community,connection,care,openness,strength', '! Bring what you can. #openness,sharing,community,warmth', '= Here for the long haul. #trust,patience,time,strength,heritage',
    '^ Good neighbours, organised. #community,building,precision,place,play']],
  ['energy', 'energy', 'طاقة', 'Get a quote|Check your roof|See how it works', [
    '! The sun sends no bill. #light,nature,freedom,clarity,play', '~ Power that grows on the roof. #growth,nature,home,future,light,energy', '! Switch on. Think less. #simplicity,energy,calm,trust,speed',
    '= Clean power, plainly priced. #clarity,nature,trust,simplicity', '^ Your roof has been idle. #ambition,play,transformation,future,growth', '~ Warm house. Light footprint. #warmth,nature,home,balance,care',
    '! Tomorrow runs on this. #future,ambition,energy,transformation,strength']],
  ['logistics', 'delivery', 'شحن', 'Book a collection|Track a parcel|Get a rate', [
    '! Collected. Carried. Delivered. #speed,rhythm,simplicity,trust,flow', '= It arrives when we say. #trust,precision,time,clarity,speed', '~ Handled like it\'s ours. #care,trust,protection,craft',
    '^ Fragile means fragile. #care,precision,protection,play,clarity', '! Door to door, no detours. #speed,focus,simplicity,precision,journey', 'Know where it is. Always. #signal,clarity,trust,protection,knowledge',
    '= The last mile, done properly. #craft,precision,care,journey,place,connection']],
  ['automotive', 'motoring', 'سيارات', 'Book a service|See the cars|Get a quote', [
    '! Turn the key. Go. #speed,freedom,simplicity,energy,journey', '= Fixed properly. Explained plainly. #clarity,trust,craft,precision,knowledge', '~ We listen to engines. #knowledge,care,signal,precision,voice,craft',
    '^ No sharp intake of breath. #clarity,trust,play,calm,openness', 'The road is the point. #journey,freedom,joy,focus,discovery', '= Looked after, mile after mile. #care,trust,time,rhythm,strength,patience',
    '! Back on the road. #speed,freedom,trust,journey,strength']],
  ['manufacturing', 'manufacturing', 'تصنيع', 'Request a quote|See the plant|Send a drawing', [
    '= Made to the drawing. Every time. #precision,trust,rhythm,craft,building', '= Tolerances are promises. #precision,trust,strength,clarity', '! Built to be used hard. #strength,trust,craft,building',
    '~ The part nobody notices. Good. #precision,calm,craft,simplicity,focus', '= One line. No weak links. #strength,connection,precision,trust,building', 'Drawing in. Parts out. #speed,flow,building,simplicity,transformation,exchange',
    '^ We measure things for fun. #precision,play,craft,joy,knowledge']],
  ['sports', 'sport', 'رياضة', 'Join the club|See the fixtures|Book a trial', [
    '! Play like it\'s the final. #ambition,energy,strength,focus,play', '! Everyone gets a shirt. #openness,community,sharing,play,joy', '^ Win together. Lose together too. #community,connection,trust,strength,sharing,warmth',
    '! Whistle to whistle. #rhythm,strength,focus,patience,time', 'Bring your boots. #openness,play,simplicity,community', 'The badge means show up. #heritage,trust,community,strength,rhythm',
    '! Next goal wins. #play,ambition,energy,joy,speed']],
  ['museum', 'culture', 'ثقافة', 'Plan a visit|See what\'s on|Become a member', [
    '~ Look longer. #patience,focus,discovery,calm,time,beauty', '^ Doors open. Minds too. #openness,discovery,knowledge,transformation,community', '~ Old things, new questions. #heritage,discovery,time,knowledge,future',
    'Stand close. Then step back. #discovery,balance,focus,layers,precision', '^ Touch nothing. Feel everything. #play,care,protection,joy,beauty', '= Kept for whoever comes next. #heritage,time,care,sharing,protection,future',
    'Come for one room. Stay all day. #discovery,indulgence,journey,patience,place']],
  ['flowers', 'flowers', 'ورد', 'Send flowers|See this week\'s stems|Order a bunch', [
    '~ Say it with stems. #voice,care,beauty,connection,simplicity', '^ Sorry is easier with flowers. #connection,care,play,voice,joy', '~ Something living on the table. #nature,home,freshness,beauty,care',
    'A bunch says the rest. #voice,sharing,simplicity,connection,joy', '~ Tied by hand, one by one. #craft,care,patience,connection', '^ Ring the bell. Hide the card. #joy,play,discovery,sharing',
    'Flowers for no reason at all. #joy,indulgence,freedom,care,rhythm', '~ In season, like everything good. #nature,time,freshness,patience']],
  ['craft-goods', 'craft', 'حرف يدوية', 'Shop the batch|See the workshop|Order a piece', [
    '~ Made slowly. Used daily. #patience,rhythm,craft,time,simplicity', '^ Thumbprints included. #craft,play,care,warmth,heritage', '~ One pair of hands. #craft,focus,simplicity,care,trust',
    '^ No two the same. Good. #rebellion,craft,beauty,play,discovery', '~ It gets better with use. #time,strength,patience,heritage,trust', '= Fewer things, made properly. #simplicity,craft,precision,focus',
    'From the bench to your table. #connection,home,craft,place,sharing']],
  ['retail', 'shopping', 'تسوق', 'Shop new in|Find a gift|Track an order', [
    '! New in. Have a look. #discovery,freshness,openness,joy', '^ You\'ll know it when you see it. #discovery,trust,play,focus', 'Good things, well chosen. #craft,trust,focus,simplicity,care',
    '~ Take your time. It\'s all good. #patience,calm,openness,trust', '^ Treat yourself. We won\'t tell. #indulgence,play,joy,protection', 'The shop that remembers you. #care,community,warmth,trust,home',
    '! Found it. #discovery,joy,simplicity,speed']],
  ['general', 'work', 'عمل', 'Get in touch|See what we do|Say hello', [
    '= Good work, done properly. #craft,trust,precision,simplicity', '~ Ask us. We\'ll tell you straight. #clarity,trust,voice,openness,guidance', 'The job, and a bit more. #care,craft,ambition,sharing,warmth',
    '! Start here. #simplicity,guidance,openness,journey,energy', '^ We answer the phone. #care,trust,voice,warmth,play', '= Said plainly. Done well. #clarity,craft,trust,simplicity,strength',
    '~ Small enough to care. #care,community,warmth,focus']],
];

export const SECTOR_COPY: Record<SectorId, SectorCopy> = Object.fromEntries(
  ROWS.map(([id, trade, ar, calls, lines]) => [id, { trade, ar, calls: calls.split('|'), lines: lines.map(parseLine) }]),
);
