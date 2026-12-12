/* Magic Trip: built-in price estimates, in US dollars.
 *
 * Disney prices change by date (dynamic pricing). These numbers are typical values checked in
 * December 2026 and are only the starting point: the app's "Check today's prices" links open the
 * real price pages, and any price you type in replaces the estimate.
 *
 * Seasons: index 0 = value, 1 = regular, 2 = peak, 3 = holiday.
 */
window.MT_DATA = (() => {
  'use strict';

  // ---------- hotels ----------
  // c = category, r = typical regular-season price per night before tax (standard room), t = how you get to the parks
  const H = (id, n, c, r, t, extra = {}) => ({ id, n, c, r, t, sleeps: 4, ...extra });

  const DEST = {
    wdw: {
      name: 'Walt Disney World', short: 'Disney World', place: 'Orlando, Florida', currency: 'USD',
      parks: ['Magic Kingdom', 'EPCOT', 'Hollywood Studios', 'Animal Kingdom', 'Typhoon Lagoon', 'Blizzard Beach'],
      ages: { adult: '10+', kid: '3–9', baby: 'Under 3' },
      tickets: {
        maxDays: 10, kidF: 0.95, tax: 0.065,
        // whole-ticket price for one adult, 1 park per day: [value, regular, peak, holiday]
        base: { 1: [119, 159, 194, 229], 2: [255, 305, 355, 410], 3: [375, 440, 500, 550], 4: [492, 560, 640, 724], 5: [520, 590, 670, 750],
          6: [540, 610, 690, 770], 7: [555, 625, 705, 785], 8: [570, 640, 720, 800], 9: [585, 655, 735, 815], 10: [600, 670, 750, 830] },
        types: [
          { id: 'base', n: '1 park a day', d: 'One theme park each day.' },
          { id: 'hopper', n: 'Park Hopper', d: 'Visit more than one park on the same day.', add: { 1: 80, 2: 85, 3: 90, 4: 95, 5: 100, 6: 100, 7: 105, 8: 105, 9: 110, 10: 110 } },
          { id: 'plus', n: 'Hopper Plus', d: 'Park Hopper plus water park visits and more.', add: { 1: 105, 2: 110, 3: 115, 4: 120, 5: 125, 6: 125, 7: 130, 8: 130, 9: 135, 10: 135 } },
        ],
      },
      ll: { multi: { n: 'Lightning Lane Multi Pass', p: 32, d: 'Changes by park and date: about $20–$45 a day.' }, single: { n: 'Lightning Lane Single Pass', p: 20, d: 'For the newest rides: about $11–$25 each.' } },
      photo: { n: 'Memory Maker', p: 185 },
      // Special parties: evening events with their own ticket. p = [lowest, highest] adult price per night before tax (2026);
      // kidOff = how much less kids pay; win = [first, last] night as month*100 + day (it can wrap past New Year);
      // rise = prices climb as the holiday gets closer.
      parties: [
        { id: 'mnsshp', n: "Mickey's Not-So-Scary Halloween Party", park: 'Magic Kingdom', hrs: '7 PM to midnight; in the park from 4 PM', win: [807, 1031], p: [119, 229], kidOff: 10, rise: true, url: 'https://disneyworld.disney.go.com/events-tours/magic-kingdom/mickeys-not-so-scary-halloween-party/' },
        { id: 'mvmcp', n: "Mickey's Very Merry Christmas Party", park: 'Magic Kingdom', hrs: '7 PM to midnight; in the park from 4 PM', win: [1108, 1222], p: [189, 229], kidOff: 10, rise: true, url: 'https://disneyworld.disney.go.com/events-tours/mickeys-very-merry-christmas-party/' },
        { id: 'jolly', n: 'Disney Jollywood Nights', park: 'Hollywood Studios', hrs: '7:30 PM to 12:30 AM', win: [1107, 105], p: [169, 199], kidOff: 10, url: 'https://disneyworld.disney.go.com/events/jollywood-nights/purchase/' },
        { id: 'ahmk', n: 'Disney After Hours: Magic Kingdom', park: 'Magic Kingdom', hrs: '10 PM to 1 AM, after the park closes', win: [112, 727], p: [175, 199], url: 'https://disneyworld.disney.go.com/events-tours/magic-kingdom/after-hours/' },
        { id: 'ahhs', n: 'Disney After Hours: Hollywood Studios', park: 'Hollywood Studios', hrs: 'Late at night, after the park closes', win: [114, 912], p: [159, 199], url: 'https://disneyworld.disney.go.com/events-tours/after-hours/' },
        { id: 'ahep', n: 'Disney After Hours: EPCOT', park: 'EPCOT', hrs: 'Late at night, after the park closes', win: [122, 924], p: [159, 189], url: 'https://disneyworld.disney.go.com/events-tours/after-hours/' },
        { id: 'h2o', n: 'H2O Glow After Hours', park: 'Typhoon Lagoon water park', hrs: '8 PM to 11 PM; in the water park from 6 PM', win: [602, 905], p: [85, 89], kidOff: 20, url: 'https://disneyworld.disney.go.com/events/h2o-glow-after-hours/purchase/' },
      ],
      hotelTax: 12.5, foodTax: 6.5, tip: 18, parkParking: 35,
      airport: 'MCO', fare: 350, bagFee: 40,
      transfers: [
        { id: 'mears', n: 'Mears Connect shuttle', d: 'Shared bus to Disney resorts', k: 'pp_rt', a: 34.6, kid: 28.12 },
        { id: 'express', n: 'Mears Connect Express', d: 'Fewer stops. Round trip for up to 4, $55 per extra person', k: 'flat_rt', a: 250, per: 55, upTo: 4 },
        { id: 'ride', n: 'Uber, Lyft or taxi', d: 'About 30 minutes each way', k: 'car_ow', a: 55 },
        { id: 'rental', n: 'Rental car', d: 'Handy if you stay off property', k: 'rental', a: 65 },
        { id: 'free', n: 'Free hotel shuttle', d: 'Some off-property hotels offer one', k: 'free', a: 0 },
      ],
      hotels: [
        H('asmo', 'All-Star Movies', 'value', 185, 'Bus'),
        H('asmu', 'All-Star Music', 'value', 185, 'Bus', { suite: true }),
        H('assp', 'All-Star Sports', 'value', 180, 'Bus'),
        H('pop', 'Pop Century', 'value', 225, 'Skyliner'),
        H('aoa', 'Art of Animation', 'value', 240, 'Skyliner', { suite: true }),
        H('cbr', 'Caribbean Beach', 'moderate', 340, 'Skyliner', { sleeps: 5 }),
        H('csr', 'Coronado Springs', 'moderate', 335, 'Bus', { tower: 'Gran Destino Tower' }),
        H('pofq', 'Port Orleans – French Quarter', 'moderate', 345, 'Bus and boat'),
        H('por', 'Port Orleans – Riverside', 'moderate', 340, 'Bus and boat', { sleeps: 5 }),
        H('fwc', 'Fort Wilderness Campsites', 'camp', 140, 'Bus and boat', { sleeps: 6 }),
        H('akl', 'Animal Kingdom Lodge', 'deluxe', 560, 'Bus', { sleeps: 5 }),
        H('wl', 'Wilderness Lodge', 'deluxe', 610, 'Boat and bus'),
        H('bc', 'Beach Club', 'deluxe', 680, 'Walk to EPCOT', { sleeps: 5 }),
        H('yc', 'Yacht Club', 'deluxe', 690, 'Walk to EPCOT', { sleeps: 5 }),
        H('bwi', 'BoardWalk Inn', 'deluxe', 700, 'Walk to EPCOT', { sleeps: 5 }),
        H('cont', 'Contemporary', 'deluxe', 720, 'Monorail, walk to Magic Kingdom', { sleeps: 5 }),
        H('poly', 'Polynesian Village', 'deluxe', 820, 'Monorail', { sleeps: 5 }),
        H('gf', 'Grand Floridian', 'deluxe', 900, 'Monorail', { sleeps: 5 }),
        H('okw', 'Old Key West', 'villa', 560, 'Bus and boat'),
        H('ssr', 'Saratoga Springs', 'villa', 560, 'Bus'),
        H('akv', 'Animal Kingdom Villas', 'villa', 580, 'Bus'),
        H('fwcab', 'Cabins at Fort Wilderness', 'villa', 560, 'Bus and boat', { sleeps: 6, cabin: true }),
        H('brv', 'Boulder Ridge Villas', 'villa', 620, 'Boat and bus'),
        H('rr', 'Riviera Resort', 'villa', 660, 'Skyliner', { sleeps: 5 }),
        H('ccv', 'Copper Creek Villas', 'villa', 720, 'Boat and bus'),
        H('bwv', 'BoardWalk Villas', 'villa', 720, 'Walk to EPCOT'),
        H('bcv', 'Beach Club Villas', 'villa', 720, 'Walk to EPCOT'),
        H('blt', 'Bay Lake Tower', 'villa', 780, 'Monorail, walk to Magic Kingdom'),
        H('pvb', 'Polynesian Villas & Island Tower', 'villa', 860, 'Monorail', { sleeps: 5 }),
        H('gfv', 'Grand Floridian Villas', 'villa', 920, 'Monorail', { sleeps: 5 }),
        H('swan', 'Walt Disney World Swan', 'partner', 380, 'Walk to EPCOT', { fee: 45, park: 40 }),
        H('dolph', 'Walt Disney World Dolphin', 'partner', 360, 'Walk to EPCOT', { fee: 45, park: 40 }),
        H('swr', 'Swan Reserve', 'partner', 420, 'Walk to EPCOT', { fee: 45, park: 40 }),
      ],
      perks: {
        all: ['Early Theme Park Entry: in the parks 30 minutes early, every day', 'Free buses, boats, Skyliner and monorail', 'Free parking at the hotel and the theme parks', 'Book Lightning Lane 7 days before your trip (others get 3)'],
        deluxe: ['Extended Evening Hours on select nights'],
        partner: ['Early Theme Park Entry and Extended Evening Hours', 'Walk or take a boat to EPCOT and Hollywood Studios', 'Charges a resort fee and parking every night'],
      },
      off: [
        { id: 'budget', n: 'Budget hotel', d: 'Kissimmee / US-192, 15–25 minutes away', r: 95, fee: 0, park: 0, parks: 'drive' },
        { id: 'mid', n: 'Mid-range hotel', d: 'Lake Buena Vista / Disney Springs area', r: 165, fee: 25, park: 20, parks: 'drive' },
        { id: 'up', n: 'Upscale resort', d: 'Bonnet Creek and nearby resorts', r: 320, fee: 45, park: 35, parks: 'drive' },
        { id: 'home', n: 'Vacation home', d: 'A whole house or condo, one cleaning fee', r: 220, fee: 0, park: 0, clean: 175, parks: 'drive' },
      ],
      plans: [
        { id: 'qs', n: 'Quick-Service Dining Plan', d: 'Each night: 2 quick-service meals, 1 snack or drink, plus a refillable mug.', y: { 2026: [60.47, 26.16], 2027: [62.78, 25.82] }, ts: 0, extra: [15, 9] },
        { id: 'ddp', n: 'Disney Dining Plan', d: 'Each night: 1 table-service meal (character dining counts), 1 quick-service meal, 1 snack or drink, plus a refillable mug.', y: { 2026: [98.59, 31.94], 2027: [99.87, 31.94] }, ts: 1, extra: [15, 9] },
      ],
      planNote: 'Dining plans come with a Disney Resort hotel + ticket package and cover every night of your stay.',
      food: { a: [18, 24, 30, 18], k: [10, 13, 15, 10] },
      ride: 30, train: null,
    },

    dl: {
      name: 'Disneyland Resort', short: 'Disneyland', place: 'Anaheim, California', currency: 'USD',
      parks: ['Disneyland Park', 'Disney California Adventure'],
      ages: { adult: '10+', kid: '3–9', baby: 'Under 3' },
      tickets: {
        maxDays: 5, kidF: 0.94, tax: 0,
        base: { 1: [104, 150, 190, 224], 2: [335, 335, 335, 335], 3: [425, 425, 425, 425], 4: [480, 480, 480, 480], 5: [520, 520, 520, 520] },
        types: [
          { id: 'base', n: '1 park a day', d: 'One park each day. Multi-day tickets cost the same on any date.' },
          { id: 'hopper', n: 'Park Hopper', d: 'Go back and forth between both parks.', add: { 1: 75, 2: 110, 3: 120, 4: 130, 5: 140 } },
        ],
      },
      ll: { multi: { n: 'Lightning Lane Multi Pass', p: 35, d: 'About $35 a day when bought ahead; more on the day.' }, single: { n: 'Lightning Lane Single Pass', p: 25, d: 'For the most popular rides.' } },
      photo: { n: 'PhotoPass', p: 90 },
      parties: [
        { id: 'obb', n: 'Oogie Boogie Bash', park: 'Disney California Adventure', hrs: '6 PM to 11 PM; in the park from 3 PM', win: [818, 1031], p: [139, 199], rise: true, url: 'https://disneyland.disney.go.com/events-tours/disney-california-adventure/oogie-boogie-bash-halloween-party/' },
        { id: 'dlad', n: 'Disneyland After Dark', park: 'Disneyland Park', hrs: 'Themed nights (Sweethearts, Star Wars, Pride and more), late after the park closes', win: [122, 618], p: [159, 189], url: 'https://disneyland.disney.go.com/events-tours/after-dark/' },
      ],
      hotelTax: 17, foodTax: 7.75, tip: 18, parkParking: 35,
      airport: 'SNA or LAX', fare: 380, bagFee: 40,
      transfers: [
        { id: 'ride', n: 'Uber, Lyft or taxi', d: 'About 25 minutes from SNA, longer from LAX', k: 'car_ow', a: 65 },
        { id: 'shuttle', n: 'Shared airport shuttle', d: 'Van that stops at several hotels', k: 'pp_ow', a: 22, kid: 22 },
        { id: 'rental', n: 'Rental car', d: 'Most people don\'t need one here', k: 'rental', a: 65 },
        { id: 'free', n: 'Free hotel shuttle', d: 'Some hotels offer one', k: 'free', a: 0 },
      ],
      hotels: [
        H('ppx', 'Pixar Place Hotel', 'deluxe', 560, 'Walk to the parks', { sleeps: 5, park: 40 }),
        H('dlh', 'Disneyland Hotel', 'deluxe', 720, 'Walk to the parks', { sleeps: 5, park: 40 }),
        H('gc', 'Grand Californian', 'deluxe', 880, 'Own entrance into California Adventure', { sleeps: 5, park: 40 }),
      ],
      perks: { all: ['Walk to both parks and Downtown Disney', 'Early entry to a park before it opens to everyone', 'Hotel parking is extra each night'] },
      off: [
        { id: 'budget', n: 'Budget motel', d: 'A short drive or a long walk', r: 120, fee: 0, park: 0, parks: 'drive' },
        { id: 'mid', n: 'Good Neighbor hotel', d: 'Walk to the parks on Harbor Blvd', r: 210, fee: 20, park: 25, parks: 'walk' },
        { id: 'up', n: 'Upscale hotel', d: 'Across the street from the parks', r: 380, fee: 35, park: 40, parks: 'walk' },
        { id: 'home', n: 'Vacation home', d: 'A whole house, one cleaning fee', r: 280, fee: 0, park: 0, clean: 200, parks: 'drive' },
      ],
      plans: [],
      planNote: 'Disneyland doesn\'t sell a dining plan, so food is pay as you go.',
      food: { a: [18, 24, 30, 18], k: [10, 13, 15, 10] },
      ride: 25, train: null,
    },

    dlp: {
      name: 'Disneyland Paris', short: 'Disneyland Paris', place: 'Marne-la-Vallée, France', currency: 'EUR',
      parks: ['Disneyland Park', 'Disney Adventure World'],
      ages: { adult: '12+', kid: '3–11', baby: 'Under 3' },
      tickets: {
        maxDays: 4, kidF: 0.9, tax: 0,
        // 1-day is one park; tickets for 2+ days always include both parks
        base: { 1: [70, 95, 120, 135], 2: [195, 215, 235, 250], 3: [250, 275, 300, 320], 4: [290, 315, 345, 365] },
        types: [
          { id: 'base', n: '1 park a day', d: 'One park each day. Tickets for 2 days or more include both parks.' },
          { id: 'hopper', n: 'Both parks', d: 'Visit both parks on the same day.', add: { 1: 35, 2: 0, 3: 0, 4: 0 } },
        ],
      },
      ll: { multi: { n: 'Premier Access Ultimate', p: 150, d: 'Skip the line once on most rides, per day. About €100–€180.' }, single: { n: 'Premier Access One', p: 18, d: 'Skip the line on one ride. About €8–€25.' } },
      photo: { n: 'Disney PhotoPass', p: 90 },
      parties: [], partyNote: 'Disneyland Paris has no separate party tickets right now. Its Halloween festival (late September to November 1) and Christmas season come with a regular park ticket.',
      hotelTax: 4, foodTax: 0, tip: 0, parkParking: 35,
      airport: 'CDG', fare: 1000, bagFee: 0,
      transfers: [
        { id: 'bus', n: 'Magical Shuttle bus', d: 'From CDG or Orly airport to the Disney hotels', k: 'pp_ow', a: 27, kid: 12 },
        { id: 'train', n: 'TGV train from CDG', d: '10 minutes to Marne-la-Vallée Chessy', k: 'pp_ow', a: 25, kid: 12 },
        { id: 'ride', n: 'Taxi or private car', d: 'About 45 minutes from CDG', k: 'car_ow', a: 95 },
        { id: 'rental', n: 'Rental car', d: 'Useful for day trips', k: 'rental', a: 60 },
      ],
      hotels: [
        H('dcr', 'Davy Crockett Ranch', 'value', 260, 'Car needed (15 minutes)', { sleeps: 6 }),
        H('santafe', 'Hotel Santa Fe', 'value', 230, 'Free shuttle bus'),
        H('cheyenne', 'Hotel Cheyenne', 'value', 270, 'Free shuttle bus'),
        H('sequoia', 'Sequoia Lodge', 'moderate', 360, 'Walk 15 minutes'),
        H('newport', 'Newport Bay Club', 'moderate', 430, 'Walk 15 minutes'),
        H('hny', 'Hotel New York – The Art of Marvel', 'deluxe', 560, 'Walk 10 minutes'),
        H('dlhp', 'Disneyland Hotel', 'deluxe', 1100, 'At the park entrance'),
      ],
      perks: { all: ['Extra Magic Time: into the parks early every day', 'Walk or take the free shuttle to the parks', 'Free parking at the parks during your stay'] },
      off: [
        { id: 'budget', n: 'Budget hotel', d: 'Val d\'Europe area, a few minutes by train', r: 120, fee: 0, park: 0, parks: 'train' },
        { id: 'mid', n: 'Partner hotel', d: 'Official partner hotel with a shuttle bus', r: 190, fee: 0, park: 0, parks: 'shuttle' },
        { id: 'up', n: 'Hotel in Paris', d: 'About 45 minutes by RER train', r: 280, fee: 0, park: 0, parks: 'train' },
        { id: 'home', n: 'Apartment rental', d: 'A whole apartment, one cleaning fee', r: 200, fee: 0, park: 0, clean: 80, parks: 'train' },
      ],
      plans: [
        { id: 'std', n: 'Standard Meal Plan', d: 'Half board: 1 buffet meal per night.', y: { 2026: [46, 23], 2027: [48, 24] }, ts: 0, extra: [35, 18] },
        { id: 'plus', n: 'Plus Meal Plan', d: 'Half board: 1 buffet or table-service meal per night.', y: { 2026: [69, 35], 2027: [72, 36] }, ts: 1, extra: [35, 18] },
        { id: 'prem', n: 'Premium Meal Plan', d: 'Half board: 1 meal per night at almost any restaurant, character dining included.', y: { 2026: [104, 52], 2027: [108, 54] }, ts: 1, extra: [35, 18] },
      ],
      planNote: 'Meal plans are added to a Disney hotel + ticket package and cover every night.',
      food: { a: [16, 22, 28, 14], k: [9, 12, 14, 8] },
      ride: 60, train: 12,
    },

    tdr: {
      name: 'Tokyo Disney Resort', short: 'Tokyo Disney', place: 'Urayasu, Japan', currency: 'JPY',
      parks: ['Tokyo Disneyland', 'Tokyo DisneySea'],
      ages: { adult: '12+', kid: '4–11', baby: 'Under 4' },
      ageNote: 'Juniors (12–17) pay a little less than adults; they are counted as adults here.',
      tickets: {
        maxDays: 6, kidF: 0.56, tax: 0,
        base: { 1: [53, 60, 68, 73] }, perDay: true,
        types: [{ id: 'base', n: '1-Day Passport', d: 'One park per day. Tickets are sold for a date, one day at a time.' }],
      },
      ll: { multi: null, single: { n: 'Disney Premier Access', p: 14, d: 'Skip the line on one ride: about ¥1,500–¥2,500.' } },
      photo: null,
      parties: [], partyNote: 'Tokyo Disney Resort has no separate party tickets. Its Halloween (mid September to October 31) and Christmas events come with a regular park ticket.',
      hotelTax: 0, foodTax: 0, tip: 0, parkParking: 25,
      airport: 'HND or NRT', fare: 1300, bagFee: 0,
      transfers: [
        { id: 'bus', n: 'Airport Limousine Bus', d: 'Straight to the Disney hotels', k: 'pp_ow', a: 16, kid: 8 },
        { id: 'train', n: 'Train', d: 'About an hour with one change', k: 'pp_ow', a: 9, kid: 5 },
        { id: 'ride', n: 'Taxi', d: 'About 30 minutes from Haneda, more from Narita', k: 'car_ow', a: 90 },
      ],
      hotels: [
        H('tsh', 'Toy Story Hotel', 'moderate', 280, 'Disney Resort Line monorail', { sleeps: 4 }),
        H('amb', 'Disney Ambassador Hotel', 'deluxe', 340, 'Free shuttle bus'),
        H('tdlh', 'Tokyo Disneyland Hotel', 'deluxe', 480, 'Walk to Tokyo Disneyland'),
        H('mira', 'Tokyo DisneySea Hotel MiraCosta', 'deluxe', 560, 'Inside Tokyo DisneySea'),
        H('fsh', 'Tokyo DisneySea Fantasy Springs Hotel', 'deluxe', 650, 'Inside Tokyo DisneySea'),
        H('official', 'Official Hotel (Hilton, Sheraton and others)', 'partner', 260, 'Free resort cruiser bus'),
      ],
      perks: { all: ['Happy Entry: into the park 15 minutes early', 'Can buy park tickets during your stay, even on sold-out days'] },
      off: [
        { id: 'budget', n: 'Business hotel', d: 'Near Maihama or Shin-Urayasu station', r: 100, fee: 0, park: 0, parks: 'train' },
        { id: 'mid', n: 'Partner Hotel', d: 'Shuttle bus to the parks', r: 200, fee: 0, park: 0, parks: 'shuttle' },
        { id: 'up', n: 'Hotel in central Tokyo', d: 'About 20–40 minutes by train', r: 300, fee: 0, park: 0, parks: 'train' },
        { id: 'home', n: 'Apartment rental', d: 'One cleaning fee', r: 180, fee: 0, park: 0, clean: 60, parks: 'train' },
      ],
      plans: [],
      planNote: 'Tokyo Disney Resort doesn\'t sell a dining plan, so food is pay as you go.',
      food: { a: [12, 16, 20, 10], k: [8, 10, 12, 7] },
      ride: 40, train: 5,
    },

    hkdl: {
      name: 'Hong Kong Disneyland', short: 'Hong Kong Disney', place: 'Lantau Island, Hong Kong', currency: 'HKD',
      parks: ['Hong Kong Disneyland'],
      ages: { adult: '12+', kid: '3–11', baby: 'Under 3' },
      tickets: {
        maxDays: 4, kidF: 0.75, tax: 0,
        base: { 1: [82, 92, 105, 115] }, perDay: true,
        types: [{ id: 'base', n: '1-Day Ticket', d: 'Priced by date. Buy one for each park day.' }],
      },
      ll: { multi: null, single: { n: 'Disney Premier Access', p: 25, d: 'Skip the line on one ride.' } },
      photo: null,
      parties: [], partyNote: "Hong Kong Disneyland's Halloween and Christmas events come with a regular park ticket. Only the New Year's Eve countdown is sold separately.",
      hotelTax: 13, foodTax: 0, tip: 0, parkParking: 25,
      airport: 'HKG', fare: 1300, bagFee: 0,
      transfers: [
        { id: 'train', n: 'MTR train', d: 'About 40 minutes with changes', k: 'pp_ow', a: 13, kid: 7 },
        { id: 'ride', n: 'Taxi', d: 'About 20 minutes', k: 'car_ow', a: 45 },
      ],
      hotels: [
        H('hollywood', 'Disney\'s Hollywood Hotel', 'moderate', 260, 'Free shuttle bus'),
        H('explorers', 'Disney Explorers Lodge', 'moderate', 340, 'Free shuttle bus'),
        H('hkdlh', 'Hong Kong Disneyland Hotel', 'deluxe', 470, 'Free shuttle bus'),
      ],
      perks: { all: ['Free shuttle bus to the park', 'Character breakfasts at the hotels'] },
      off: [
        { id: 'budget', n: 'Hotel in Tung Chung', d: 'Near the airport, one train ride away', r: 110, fee: 0, park: 0, parks: 'train' },
        { id: 'mid', n: 'Hotel near Sunny Bay or Tsing Yi', d: 'Short train ride', r: 160, fee: 0, park: 0, parks: 'train' },
        { id: 'up', n: 'Hotel in the city', d: 'About 30–45 minutes by train', r: 260, fee: 0, park: 0, parks: 'train' },
        { id: 'home', n: 'Apartment rental', d: 'One cleaning fee', r: 150, fee: 0, park: 0, clean: 50, parks: 'train' },
      ],
      plans: [],
      planNote: 'Hong Kong Disneyland doesn\'t sell a dining plan, so food is pay as you go.',
      food: { a: [12, 18, 22, 10], k: [8, 12, 14, 7] },
      ride: 30, train: 4,
    },

    shdr: {
      name: 'Shanghai Disney Resort', short: 'Shanghai Disney', place: 'Pudong, Shanghai', currency: 'CNY',
      parks: ['Shanghai Disneyland'],
      ages: { adult: '12+', kid: '3–11', baby: 'Under 3' },
      ageNote: 'Shanghai may price kid tickets by height (1.0–1.4 m) instead of age.',
      tickets: {
        maxDays: 4, kidF: 0.75, tax: 0,
        base: { 1: [66, 80, 98, 111] }, perDay: true,
        types: [{ id: 'base', n: '1-Day Ticket', d: 'Priced by date. Buy one for each park day.' }],
      },
      ll: { multi: null, single: { n: 'Disney Premier Access', p: 15, d: 'Skip the line on one ride.' } },
      photo: null,
      parties: [], partyNote: "Magic Trip doesn't know of any separate party tickets at Shanghai Disneyland. Its seasonal events usually come with a regular park ticket.",
      hotelTax: 0, foodTax: 0, tip: 0, parkParking: 15,
      airport: 'PVG', fare: 1200, bagFee: 0,
      transfers: [
        { id: 'train', n: 'Metro', d: 'About an hour with changes', k: 'pp_ow', a: 2, kid: 1 },
        { id: 'ride', n: 'Taxi or DiDi', d: 'About 40 minutes from Pudong airport', k: 'car_ow', a: 30 },
      ],
      hotels: [
        H('shtsh', 'Toy Story Hotel', 'moderate', 170, 'Free shuttle or a short walk'),
        H('shdlh', 'Shanghai Disneyland Hotel', 'deluxe', 380, 'Boat or a short walk'),
      ],
      perks: { all: ['Walk, boat or free shuttle to the park', 'Character dining at the hotels'] },
      off: [
        { id: 'budget', n: 'Hotel near a Disney metro stop', d: 'Line 11, a few stops away', r: 60, fee: 0, park: 0, parks: 'train' },
        { id: 'mid', n: 'Partner hotel', d: 'Shuttle bus to the park', r: 110, fee: 0, park: 0, parks: 'shuttle' },
        { id: 'up', n: 'Hotel in central Shanghai', d: 'About an hour by metro', r: 200, fee: 0, park: 0, parks: 'train' },
        { id: 'home', n: 'Apartment rental', d: 'One cleaning fee', r: 90, fee: 0, park: 0, clean: 30, parks: 'train' },
      ],
      plans: [],
      planNote: 'Shanghai Disney Resort doesn\'t sell a dining plan, so food is pay as you go.',
      food: { a: [10, 16, 20, 9], k: [7, 10, 12, 6] },
      ride: 25, train: 3,
    },
  };

  // Season multipliers on hotel prices by category: [value, regular, peak, holiday]
  const SM = {
    value: [0.82, 1, 1.2, 1.55], moderate: [0.88, 1, 1.15, 1.45], camp: [0.8, 1, 1.2, 1.5],
    deluxe: [0.86, 1, 1.18, 1.6], villa: [0.86, 1, 1.18, 1.6], partner: [0.85, 1, 1.15, 1.5],
  };
  const OFFM = [0.85, 1, 1.2, 1.45];

  const CAT = { value: 'Value', moderate: 'Moderate', camp: 'Campground', deluxe: 'Deluxe', villa: 'Deluxe Villa', partner: 'Partner hotel' };

  // Room choices: f = price factor, s = how many it sleeps (null = the hotel's own number)
  function rooms(h) {
    const R = (id, n, f, s = null) => ({ id, n, f, s });
    switch (h.c) {
      case 'value': return [R('std', 'Standard room', 1), R('pref', 'Preferred location', 1.12), ...(h.suite ? [R('suite', 'Family suite (sleeps 6)', 2.3, 6)] : [])];
      case 'moderate': return [R('std', 'Standard room', 1), R('pref', 'Preferred or water view', 1.15), ...(h.tower ? [R('tower', h.tower, 1.3)] : [])];
      case 'camp': return [R('std', 'Tent or RV site', 1), R('prem', 'Premium site', 1.2)];
      case 'villa':
        if (h.cabin) return [R('std', 'Cabin (sleeps 6)', 1, 6)];
        return [R('std', 'Studio', 1), R('b1', '1-bedroom villa', 1.9, 5), R('b2', '2-bedroom villa', 2.7, 9)];
      case 'partner': return [R('std', 'Standard room', 1), R('view', 'Better view', 1.2)];
      default: return [R('std', 'Standard view', 1), R('view', 'Pool, water or garden view', 1.25), R('prem', 'Park or best view', 1.4), R('club', 'Club level', 1.75)];
    }
  }

  // Everyday food styles scale the destination's typical day
  const STYLES = [['light', 'Light eaters', 0.75], ['typical', 'Typical', 1], ['treat', 'Treat yourself', 1.4]];

  // Restaurants: m = meals {b, l, d} with [adult, kid] prices per person (with a drink, before tax and tip)
  const R = (id, dest, n, w, type, m) => ({ id, dest, n, w, type, m });
  const REST = [
    R('crt', 'wdw', 'Cinderella\'s Royal Table', 'Magic Kingdom', 'char', { b: [79, 49], l: [92, 57], d: [92, 57] }),
    R('chefm', 'wdw', 'Chef Mickey\'s', 'Contemporary', 'char', { b: [58, 37], d: [72, 46] }),
    R('topo', 'wdw', 'Topolino\'s Terrace breakfast', 'Riviera Resort', 'char', { b: [64, 40] }),
    R('ohana', 'wdw', '\'Ohana', 'Polynesian Village', 'char', { b: [55, 35], d: [62, 38] }),
    R('akers', 'wdw', 'Akershus Royal Banquet Hall', 'EPCOT', 'char', { b: [62, 39], l: [72, 45], d: [72, 45] }),
    R('garden', 'wdw', 'The Garden Grill', 'EPCOT', 'char', { b: [56, 36], l: [66, 41], d: [66, 41] }),
    R('tusker', 'wdw', 'Tusker House', 'Animal Kingdom', 'char', { b: [56, 36], l: [66, 41], d: [66, 41] }),
    R('hv', 'wdw', 'Hollywood & Vine', 'Hollywood Studios', 'char', { b: [56, 36], d: [66, 41] }),
    R('crystal', 'wdw', 'The Crystal Palace', 'Magic Kingdom', 'char', { b: [56, 36], l: [66, 41], d: [66, 41] }),
    R('1900', 'wdw', '1900 Park Fare', 'Grand Floridian', 'char', { b: [64, 40], d: [74, 46] }),
    R('story', 'wdw', 'Story Book Dining at Artist Point', 'Wilderness Lodge', 'char', { d: [74, 46] }),
    R('capemay', 'wdw', 'Cape May Café breakfast', 'Beach Club', 'char', { b: [50, 31] }),
    R('bog', 'wdw', 'Be Our Guest', 'Magic Kingdom', 'theme', { l: [75, 44], d: [75, 44] }),
    R('space', 'wdw', 'Space 220', 'EPCOT', 'theme', { l: [62, 35], d: [89, 45] }),
    R('scifi', 'wdw', 'Sci-Fi Dine-In Theater', 'Hollywood Studios', 'theme', { l: [40, 20], d: [40, 20] }),
    R('prime', 'wdw', '50\'s Prime Time Café', 'Hollywood Studios', 'theme', { l: [40, 20], d: [42, 20] }),
    R('skipper', 'wdw', 'Jungle Navigation Co. Skipper Canteen', 'Magic Kingdom', 'theme', { l: [42, 20], d: [45, 20] }),
    R('liberty', 'wdw', 'Liberty Tree Tavern', 'Magic Kingdom', 'theme', { l: [45, 26], d: [56, 34] }),
    R('roundup', 'wdw', 'Roundup Rodeo BBQ', 'Hollywood Studios', 'theme', { l: [47, 28], d: [47, 28] }),
    R('coral', 'wdw', 'Coral Reef', 'EPCOT', 'theme', { l: [48, 22], d: [52, 22] }),
    R('biergarten', 'wdw', 'Biergarten', 'EPCOT', 'theme', { l: [48, 26], d: [52, 28] }),
    R('yak', 'wdw', 'Yak & Yeti', 'Animal Kingdom', 'theme', { l: [40, 18], d: [42, 18] }),
    R('boma', 'wdw', 'Boma – Flavors of Africa', 'Animal Kingdom Lodge', 'theme', { b: [42, 26], d: [62, 36] }),
    R('trex', 'wdw', 'T-REX', 'Disney Springs', 'theme', { l: [38, 18], d: [40, 18] }),
    R('lecellier', 'wdw', 'Le Cellier Steakhouse', 'EPCOT', 'sig', { l: [75, 30], d: [85, 30] }),
    R('cagrill', 'wdw', 'California Grill', 'Contemporary', 'sig', { d: [95, 35] }),
    R('narc', 'wdw', 'Narcoossee\'s', 'Grand Floridian', 'sig', { d: [95, 35] }),
    R('yachts', 'wdw', 'Yachtsman Steakhouse', 'Yacht Club', 'sig', { d: [95, 35] }),
    R('boathouse', 'wdw', 'The Boathouse', 'Disney Springs', 'sig', { l: [70, 25], d: [85, 30] }),

    R('goofy', 'dl', 'Goofy\'s Kitchen', 'Disneyland Hotel', 'char', { b: [60, 38], d: [68, 42] }),
    R('plaza', 'dl', 'Plaza Inn character breakfast', 'Disneyland Park', 'char', { b: [52, 33] }),
    R('storyt', 'dl', 'Storytellers Café', 'Grand Californian', 'char', { b: [56, 36] }),
    R('bluebayou', 'dl', 'Blue Bayou', 'Disneyland Park', 'theme', { l: [70, 32], d: [75, 32] }),
    R('orleans', 'dl', 'Café Orleans', 'Disneyland Park', 'theme', { l: [40, 18], d: [42, 18] }),
    R('lamplight', 'dl', 'Lamplight Lounge', 'California Adventure', 'theme', { l: [45, 20], d: [48, 20] }),
    R('carthay', 'dl', 'Carthay Circle', 'California Adventure', 'sig', { l: [70, 28], d: [80, 28] }),
    R('napa', 'dl', 'Napa Rose', 'Grand Californian', 'sig', { d: [100, 32] }),

    R('auberge', 'dlp', 'Auberge de Cendrillon', 'Disneyland Park', 'char', { l: [95, 50], d: [95, 50] }),
    R('royalb', 'dlp', 'Royal Banquet', 'Disneyland Hotel', 'char', { b: [55, 30], d: [95, 50] }),
    R('plazag', 'dlp', 'Plaza Gardens', 'Disneyland Park', 'theme', { l: [50, 28], d: [50, 28] }),
    R('captjack', 'dlp', 'Captain Jack\'s', 'Disneyland Park', 'theme', { l: [60, 30], d: [60, 30] }),
    R('remy', 'dlp', 'Bistrot Chez Rémy', 'Disney Adventure World', 'theme', { l: [55, 28], d: [55, 28] }),
    R('agrabah', 'dlp', 'Agrabah Café', 'Disneyland Park', 'theme', { l: [45, 25], d: [45, 25] }),

    R('chefmt', 'tdr', 'Chef Mickey', 'Disney Ambassador Hotel', 'char', { b: [35, 22], d: [50, 30] }),
    R('arendelle', 'tdr', 'Royal Banquet of Arendelle', 'Tokyo DisneySea', 'theme', { l: [45, 25], d: [45, 25] }),
    R('crystalt', 'tdr', 'The Crystal Palace Restaurant', 'Tokyo Disneyland', 'theme', { l: [45, 25], d: [45, 25] }),
    R('bayout', 'tdr', 'Blue Bayou Restaurant', 'Tokyo Disneyland', 'theme', { l: [55, 25], d: [55, 25] }),
    R('magellan', 'tdr', 'Magellan\'s', 'Tokyo DisneySea', 'sig', { l: [70, 30], d: [70, 30] }),

    R('enchanted', 'hkdl', 'Enchanted Garden Restaurant', 'Hong Kong Disneyland Hotel', 'char', { b: [50, 35], d: [80, 50] }),
    R('chefmh', 'hkdl', 'Chef Mickey', 'Disney\'s Hollywood Hotel', 'char', { b: [40, 28], d: [65, 40] }),
    R('lotus', 'hkdl', 'Crystal Lotus', 'Hong Kong Disneyland Hotel', 'sig', { l: [60, 30], d: [70, 35] }),

    R('royals', 'shdr', 'Royal Banquet Hall', 'Shanghai Disneyland', 'char', { l: [55, 35], d: [55, 35] }),
    R('lumiere', 'shdr', 'Lumière\'s Kitchen', 'Shanghai Disneyland Hotel', 'char', { b: [45, 30], d: [70, 40] }),
    R('wandering', 'shdr', 'Wandering Moon Restaurant', 'Shanghai Disneyland', 'theme', { l: [30, 15], d: [30, 15] }),

    R('custom', 'all', 'Other restaurant', 'Type your own prices', 'custom', { b: [40, 20], l: [40, 20], d: [50, 25] }),
  ];

  // ---------- seasons ----------
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const inRange = (d, a, b) => d >= a && d <= b;
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  }
  function thanksgiving(y) {
    const w = new Date(y, 10, 1).getDay();
    return new Date(y, 10, 1 + ((4 - w + 7) % 7) + 21);
  }
  const LUNAR_NEW_YEAR = { 2026: [1, 17], 2027: [1, 6], 2028: [0, 26], 2029: [1, 13], 2030: [1, 3], 2031: [0, 23] };

  // Returns [seasonIndex, reason]
  function seasonOf(d, dest) {
    const y = d.getFullYear(), md = (d.getMonth() + 1) * 100 + d.getDate();
    const e = easter(y);
    if (dest === 'wdw' || dest === 'dl') {
      if (md >= 1220 || md <= 101) return [3, 'Christmas to New Year\'s'];
      const tg = thanksgiving(y);
      if (inRange(d, addDays(tg, -5), addDays(tg, 3))) return [2, 'Thanksgiving week'];
      if ((md >= 307 && md <= 412) || inRange(d, addDays(e, -7), addDays(e, 7))) return [2, 'spring break'];
      if (md >= 214 && md <= 222) return [2, 'Presidents\' Day week'];
      if (md >= 607 && md <= 810) return [2, 'summer break'];
      if (md >= 102 && md <= 213) return [0, 'quiet winter weeks'];
      if (md >= 816 && md <= 930) return [0, 'back-to-school weeks'];
      return [1, 'a normal week'];
    }
    if (dest === 'dlp') {
      if (md >= 1220 || md <= 102) return [3, 'Christmas to New Year\'s'];
      if (md >= 701 && md <= 831) return [2, 'summer holidays'];
      if (inRange(d, addDays(e, -10), addDays(e, 10))) return [2, 'Easter holidays'];
      if (md >= 207 && md <= 308) return [2, 'French winter holidays'];
      if (md >= 1018 && md <= 1103) return [2, 'Halloween holidays'];
      if ((md >= 106 && md <= 206) || (md >= 1104 && md <= 1215)) return [0, 'quieter weeks'];
      return [1, 'a normal week'];
    }
    if (dest === 'tdr') {
      if (md >= 1228 || md <= 104) return [3, 'New Year holidays'];
      if (md >= 320 && md <= 405) return [2, 'spring break'];
      if (md >= 427 && md <= 506) return [2, 'Golden Week'];
      if (md >= 720 && md <= 831) return [2, 'summer break'];
      if ((md >= 110 && md <= 228) || (md >= 601 && md <= 710)) return [0, md < 300 ? 'quiet winter weeks' : 'rainy season'];
      return [1, 'a normal week'];
    }
    // Hong Kong and Shanghai
    if (md >= 1222 || md <= 101) return [3, 'Christmas and New Year'];
    const ln = LUNAR_NEW_YEAR[y];
    if (ln && inRange(d, addDays(new Date(y, ln[0], ln[1]), -3), addDays(new Date(y, ln[0], ln[1]), 7))) return [3, 'Lunar New Year'];
    if (md >= 1001 && md <= 1007) return [2, 'National Day Golden Week'];
    if (md >= 501 && md <= 505) return [2, 'May Day holiday'];
    if (md >= 710 && md <= 831) return [2, 'summer holidays'];
    if (dest === 'hkdl' && inRange(d, addDays(e, -3), addDays(e, 3))) return [2, 'Easter holidays'];
    if ((md >= 301 && md <= 331) || (md >= 901 && md <= 930) || (md >= 1101 && md <= 1215)) return [0, 'quieter weeks'];
    return [1, 'a normal week'];
  }

  return { DEST, SM, OFFM, CAT, rooms, STYLES, REST, seasonOf, addDays };
})();
