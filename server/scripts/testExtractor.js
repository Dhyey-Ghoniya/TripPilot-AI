const assert = require('node:assert/strict');
const aiExtractor = require('../services/aiExtractor.service');
const planningBrief = require('../services/planningBrief.service');

const cases = [
  {
    name: 'Bali from Mumbai with March dates, duration, and budget',
    prompt: 'Bali for a week from Mumbai in March, around 2 lakh',
    expected: { destination: 'Bali', origin: 'Mumbai', durationDays: 7, travelMonth: 'March', budget: 200000 },
  },
  {
    name: 'Kyoto from Mumbai with five days and rupee budget',
    prompt: '5 days in Kyoto, flying from Mumbai, under ₹90,000',
    expected: { destination: 'Kyoto' },
  },
  {
    name: 'Goa in December from Rajkot',
    prompt: 'Plan a trip to Goa in December from Rajkot',
    expected: { destination: 'Goa', origin: 'Rajkot', travelMonth: 'December' },
  },
  {
    name: 'Udaipur over a weekend in November',
    prompt: 'Weekend in Udaipur from Ahmedabad in November',
    expected: { destination: 'Udaipur', origin: 'Ahmedabad', durationDays: 3, travelMonth: 'November' },
  },
  {
    name: 'Paris in June for five days',
    prompt: 'Paris in June for 5 days',
    expected: { destination: 'Paris', travelMonth: 'June', durationDays: 5 },
  },
  {
    name: 'Moon destination keeps existing behavior',
    prompt: 'Plan a trip to the Moon.',
    expected: { destination: 'Moon' },
  },
  {
    name: 'Greeting is not interpreted as a destination',
    prompt: 'hello',
    expected: { intent: 'GREETING', destination: '' },
  },
  {
    name: 'Season is not interpreted as a destination',
    prompt: 'Plan a trip to winter',
    expected: { destination: '' },
  },
  {
    name: 'Short month is not interpreted as a destination',
    prompt: 'Plan a trip to Nov',
    expected: { destination: '' },
  },
  {
    name: 'Relative time is not interpreted as a destination',
    prompt: 'Plan a trip to next month',
    expected: { destination: '' },
  },
  {
    name: 'Relative week is not interpreted as a destination',
    prompt: 'Plan a trip to next week',
    expected: { destination: '' },
  },
  {
    name: 'Year is not interpreted as a destination',
    prompt: 'Plan a trip to 2027',
    expected: { destination: '' },
  },
  {
    name: 'Duration is not interpreted as a destination',
    prompt: 'Plan a trip to 5 days',
    expected: { destination: '' },
  },
  {
    name: 'A week is not interpreted as a destination',
    prompt: 'Plan a trip to a week',
    expected: { destination: '' },
  },
];

let failed = 0;
for (const testCase of cases) {
  try {
    const result = aiExtractor.extractParameters(testCase.prompt);
    for (const [key, expected] of Object.entries(testCase.expected)) {
      const actual = key === 'intent' ? result.intent : result.params[key];
      assert.equal(actual, expected, `${key}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
    console.log(`PASS ${testCase.name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${testCase.name}: ${error.message}`);
  }
}

try {
  const extracted = aiExtractor.extractParameters('Bali for a week from Mumbai in March, around 2 lakh');
  const merged = planningBrief.mergeAndRecompute(extracted, {
    intent: 'PLAN',
    params: { destination: 'March' },
    reply: '',
  });
  assert.equal(merged.params.destination, 'Bali', 'temporal LLM destination must not override the rule-based destination');
  console.log('PASS temporal LLM destination does not override a valid destination');
  assert.equal(planningBrief.normalizeLlmParams({ destination: 'March' }).destination, undefined);
  console.log('PASS month-only LLM destination is rejected');
} catch (error) {
  failed += 1;
  console.error(`FAIL temporal LLM destination guard: ${error.message}`);
}

if (failed) {
  console.error(`${failed} extractor assertion(s) failed.`);
  process.exitCode = 1;
} else {
  console.log('All extractor assertions passed.');
}
