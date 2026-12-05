import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REPORT_SCHEMA, REPORT_TOOL, checkTrip, buildPrompt, cleanReport, progressFrom } from '../src/report.js';

const trip = {
  sections: ['tix', 'hotel', 'off', 'fly', 'drive', 'dine', 'rest', 'bogus'], today: '2026-12-05',
  destination: { id: 'wdw', name: 'Walt Disney World', place: 'Orlando, Florida', parks: ['Magic Kingdom'], airport: 'MCO', local_currency: 'USD' },
  arrive: '2027-05-09', depart: '2027-05-14', nights: 5,
  party: { adults: 2, kids: 2, babies: 0, adult_ages: '10+', kid_ages: '3–9', baby_ages: 'Under 3' },
  tickets: { park_days: 4, ticket: 'Park Hopper', ticket_detail: 'Visit more than one park', line_skip_daily: 'Lightning Lane Multi Pass', line_skip_single: 'Lightning Lane Single Pass' },
  hotel: { name: 'Pop Century', category: 'Value', room: 'Standard room', rooms: 1 },
  off_property: { kind: 'Mid-range hotel', area: 'Lake Buena Vista' },
  travel: { home_city: 'Atlanta, GA', home_airport: 'ATL', airport_transfer: 'Mears Connect shuttle', airport_transfer_detail: 'Shared bus' },
  dining: { plan: 'Disney Dining Plan', plan_detail: '1 table-service meal' },
  restaurants: [{ name: "Chef Mickey's", where: 'Contemporary', meal: 'b' }],
};

// Every object in a strict schema must list all its properties as required and forbid extras
function walk(s, path = 'root') {
  if (s.type === 'object') {
    assert.equal(s.additionalProperties, false, path);
    assert.deepEqual([...s.required].sort(), Object.keys(s.properties).sort(), path);
    for (const [k, v] of Object.entries(s.properties)) walk(v, `${path}.${k}`);
  } else if (s.type === 'array') walk(s.items, `${path}[]`);
  else assert.ok(['number', 'string'].includes(s.type), path);
}

test('the report form is a valid strict schema', () => {
  walk(REPORT_SCHEMA);
  assert.equal(REPORT_TOOL.strict, true);
  assert.equal(REPORT_TOOL.name, 'report_prices');
});

test('checkTrip keeps known parts, drops unknown ones and caps values', () => {
  const t = checkTrip({ ...trip, nights: 99, party: { ...trip.party, adults: 40 } });
  assert.deepEqual(t.sections, ['tix', 'hotel', 'off', 'fly', 'drive', 'dine', 'rest']);
  assert.equal(t.nights, 30);
  assert.equal(t.party.adults, 12);
});

test('checkTrip drops parts that cannot be searched', () => {
  const t = checkTrip({ ...trip, travel: { ...trip.travel, home_city: '', home_airport: '' }, restaurants: [] });
  assert.deepEqual(t.sections, ['tix', 'hotel', 'off', 'dine']);
  assert.throws(() => checkTrip({ ...trip, sections: ['bogus'] }), /Nothing to look up/);
  assert.throws(() => checkTrip({ ...trip, arrive: 'May 9' }), /dates/);
  assert.throws(() => checkTrip(null), /empty/);
});

test('buildPrompt asks only for the requested parts', () => {
  const p = buildPrompt(checkTrip({ ...trip, sections: ['tix', 'rest'] }));
  assert.match(p, /4-day "Park Hopper" ticket/);
  assert.match(p, /Chef Mickey's at Contemporary \(breakfast\)/);
  assert.doesNotMatch(p, /Flights \(part/);
  assert.match(p, /<trip_details>/);
});

test('cleanReport turns -1 and junk into null and keeps good numbers', () => {
  const r = cleanReport({
    summary: '  Found  prices ', tickets: { adult: 612.4567, child: -1, line_skip_per_person_per_day: '$32', line_skip_per_ride: 'n/a', park_parking_per_day: 35, note: 'x' },
    hotel: { nightly_before_tax: 231, tax_percent: 12.5, fees_per_night: 0, parking_per_night: -1, note: '' },
    restaurants: [{ name: "Chef Mickey's", meal: 'b', adult: 58, child: 37 }, { name: 'X', meal: 'brunch', adult: 1, child: 1 }],
    sources: [{ title: 'Disney', url: 'https://disneyworld.disney.go.com/' }, { title: 'bad', url: 'javascript:alert(1)' }],
    notes: ['a', '', 'b'],
  });
  assert.equal(r.summary, 'Found prices');
  assert.equal(r.tickets.adult, 612.46);
  assert.equal(r.tickets.child, null);
  assert.equal(r.tickets.line_skip_per_person_per_day, 32);
  assert.equal(r.tickets.line_skip_per_ride, null);
  assert.equal(r.hotel.fees_per_night, 0);
  assert.equal(r.hotel.parking_per_night, null);
  assert.equal(r.flights.adult_round_trip, null); // missing part
  assert.equal(r.restaurants.length, 1);
  assert.equal(r.sources.length, 1);
  assert.deepEqual(r.notes, ['a', 'b']);
});

test('progressFrom describes searches and page reads', () => {
  const msgs = progressFrom([
    { type: 'text', text: 'hi' },
    { type: 'server_tool_use', name: 'web_search', input: { query: 'Disney World 4 day ticket price May 2027' } },
    { type: 'server_tool_use', name: 'web_fetch', input: { url: 'https://www.disneyworld.disney.go.com/tickets/' } },
  ]);
  assert.deepEqual(msgs, ['Searched: Disney World 4 day ticket price May 2027', 'Read a page on disneyworld.disney.go.com']);
  assert.deepEqual(progressFrom([{ type: 'server_tool_use', name: 'code_execution', input: {} }]), ['Sorting through the results']);
});
