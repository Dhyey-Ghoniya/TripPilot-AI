const crypto = require('node:crypto');

if (String(process.env.NODE_ENV || '').toLowerCase() === 'production') {
  console.error('Refusing to run the E2E checklist when NODE_ENV is production.');
  process.exit(2);
}

const API_BASE = String(process.env.E2E_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const runId = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
const generatedPassword = `E2e!${crypto.randomBytes(32).toString('base64url')}aA1`;
const users = {
  owner: { firstName: 'E2E', lastName: 'Owner', email: `e2e-owner-${runId}@example.test`, token: null, id: null },
  guest: { firstName: 'E2E', lastName: 'Guest', email: `e2e-guest-${runId}@example.test`, token: null, id: null },
  outsider: { firstName: 'E2E', lastName: 'Outsider', email: `e2e-outsider-${runId}@example.test`, token: null, id: null },
};
const testTripIds = new Set();
const anonymousSessionIds = new Set();
const results = [];
let adminToken = null;
let shareCode = null;
let inviteCode = null;
let itineraryId = null;

const record = (status, label, reason) => {
  results.push({ status, label, reason });
  console.log(`${status} ${label}: ${reason}`);
};

const check = async (label, run) => {
  try {
    record('PASS', label, await run() || 'completed');
  } catch (error) {
    record('FAIL', label, error?.message || 'unexpected error');
  }
};

const skip = (label, reason) => record('SKIPPED', label, reason);
const responseData = (result) => result?.data?.data;
const asDateOnly = (date) => date.toISOString().slice(0, 10);
const futureDate = (daysFromNow) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  return asDateOnly(date);
};

const parseCookieToken = (headers) => {
  const cookies = typeof headers.getSetCookie === 'function'
    ? headers.getSetCookie().join('; ')
    : headers.get('set-cookie') || '';
  const match = cookies.match(/(?:^|;\s*)token=([^;,]+)/);
  return match ? decodeURIComponent(match[1]) : null;
};

const request = async (path, { method = 'GET', token, body } = {}) => {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${API_BASE}/${String(path).replace(/^\/+/, '')}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(60000),
    });
  } catch {
    throw new Error('Could not reach the configured local API. Start the server and check E2E_API_URL.');
  }
  let data = null;
  try { data = await response.json(); } catch { /* Keep only the status for non-JSON responses. */ }
  return { status: response.status, ok: response.ok, data, cookieToken: parseCookieToken(response.headers) };
};

const expectStatus = (result, status, label) => {
  if (result.status !== status) throw new Error(`${label} returned HTTP ${result.status}; expected ${status}.`);
  return result;
};

const expectOk = (result, label) => {
  if (!result.ok || result.data?.success === false) throw new Error(`${label} returned HTTP ${result.status}.`);
  return result;
};

const requireToken = (user, label) => {
  if (!user?.token) throw new Error(`${label} could not run because authentication did not produce a token.`);
  return user.token;
};

const registerAndLogin = async (user) => {
  const registered = expectOk(await request('auth/register', {
    method: 'POST',
    body: { firstName: user.firstName, lastName: user.lastName, email: user.email, password: generatedPassword },
  }), 'Registration');
  const registerData = responseData(registered) || {};
  user.id = registerData.user?._id || registerData.user?.id || null;
  user.token = registerData.token || registered.cookieToken || null;

  const loggedIn = expectOk(await request('auth/login', {
    method: 'POST', body: { email: user.email, password: generatedPassword },
  }), 'Login');
  const loginData = responseData(loggedIn) || {};
  user.id = loginData.user?._id || loginData.user?.id || user.id;
  user.token = loginData.token || loggedIn.cookieToken || user.token;
  if (!user.id || !user.token) throw new Error('Auth response did not include a user ID and token in its body or cookie.');
};

const hasKeyDeep = (value, blockedKeys, seen = new Set()) => {
  if (!value || typeof value !== 'object' || seen.has(value)) return false;
  seen.add(value);
  for (const [key, child] of Object.entries(value)) {
    if (blockedKeys.has(key.toLowerCase()) || hasKeyDeep(child, blockedKeys, seen)) return true;
  }
  return false;
};

const main = async () => {
  console.log('TripPilot local API end-to-end checklist');
  console.log(`Test account emails reserved for this run: ${users.owner.email}, ${users.guest.email}, ${users.outsider.email}`);
  console.log('Generated passwords are kept in memory and will not be printed.');

  await check('1. Register and log in test users', async () => {
    await registerAndLogin(users.owner);
    await registerAndLogin(users.guest);
    await registerAndLogin(users.outsider);
    return 'owner, guest, and outsider registered and authenticated';
  });
  const createdTestUsers = Object.values(users).filter((user) => user.id);
  if (createdTestUsers.length) console.log(`Test accounts created: ${createdTestUsers.map((user) => user.email).join(', ')}`);

  await check('2. Guest planning without an owner', async () => {
    const created = expectOk(await request('ai/session', { method: 'POST', body: {} }), 'Guest chat session');
    const session = responseData(created)?.session;
    if (!session?.sessionId) throw new Error('Session response did not include data.session.sessionId.');
    anonymousSessionIds.add(session.sessionId);
    const sent = expectOk(await request(`ai/session/${encodeURIComponent(session.sessionId)}/message`, {
      method: 'POST', body: { message: 'Bali for a week from Mumbai in March, around 2 lakh' },
    }), 'Guest planning message');
    const data = responseData(sent) || {};
    const planning = data.orchestratorResult || data.result;
    if (!planning?.copilotMessage && !planning?.isComplete) throw new Error('Planner returned no planning response.');
    if (data.session?.userId) throw new Error('Guest planning session was assigned to a user.');
    if (data.session?.tripId) throw new Error('Guest planning session was linked to a saved trip.');
    if (planning.trip || planning.tripId) throw new Error('Guest planning unexpectedly persisted a trip.');
    if (planning.status === 'completed' && !/sign in|create an account|save/i.test(planning.copilotMessage || '')) {
      throw new Error('Guest completion did not explain that sign-in is needed to save the plan.');
    }
    return `planner replied without saving an owned trip (anonymous session ${session.sessionId})`;
  });

  await check('3. Owner trip creation and trip list', async () => {
    const startDate = futureDate(45);
    const endDate = futureDate(48);
    const created = expectOk(await request('trips', {
      method: 'POST', token: requireToken(users.owner, 'Trip creation'),
      body: {
        title: `E2E trip ${Date.now()}`, destination: 'Bali', origin: 'Mumbai',
        dates: { startDate, endDate, durationDays: 4 },
        travelers: { count: 2, adults: 2, children: 0 },
        budget: { total: 200000, currency: 'INR' }, notes: 'Temporary E2E private note',
      },
    }), 'Trip creation');
    const trip = responseData(created);
    if (!trip?._id) throw new Error('Create-trip response did not include a trip ID.');
    testTripIds.add(trip._id);
    itineraryId = typeof trip.itineraryId === 'object' ? trip.itineraryId?._id : trip.itineraryId || null;
    const listed = expectOk(await request('trips', { token: users.owner.token }), 'Owner trip list');
    const tripList = responseData(listed)?.trips;
    if (!Array.isArray(tripList) || !tripList.some((item) => String(item._id) === String(trip._id))) {
      throw new Error('Created trip was not in data.trips.');
    }
    return `created trip ${trip._id} and found it in the owner trip list`;
  });

  await check('4. Flight handoff response', async () => {
    const departureDate = futureDate(60);
    const result = expectOk(await request('flights/search', {
      method: 'POST', token: users.owner.token || undefined,
      body: {
        originAirport: 'Mumbai', destinationAirport: 'Bali', departureDate,
        returnDate: futureDate(67), travelersCount: 2, cabinClass: 'economy',
      },
    }), 'Flight search');
    const data = responseData(result) || {};
    if (!Array.isArray(data.handoffLinks) || data.handoffLinks.length === 0) throw new Error('Response has no handoffLinks array.');
    const google = data.handoffLinks.find((link) => link.providerName === 'Google Flights');
    if (!google?.url || google.prefilled !== true) throw new Error('Google Flights link was absent or not marked prefilled.');
    const query = new URL(google.url).searchParams.get('q') || '';
    for (const value of ['Mumbai', 'Bali', departureDate]) {
      if (!query.toLowerCase().includes(value.toLowerCase())) throw new Error(`Google Flights query omitted ${value}.`);
    }
    const fakeKeys = new Set(['airline', 'flightnumber', 'seatcount', 'seats', 'seatsremaining', 'remainingseats']);
    if (hasKeyDeep(data, fakeKeys)) throw new Error('Response contains an airline, flight-number, or seat-count field.');
    if (/\b(?:IndiGo|SpiceJet)\b|\b(?:6E|SG)-?\d{2,4}\b|\b\d+\s+seats?\s+remaining\b/i.test(JSON.stringify(data))) {
      throw new Error('Response contains known sample flight details.');
    }
    return 'Google Flights query contains origin, destination, and date; no sample flight details were returned';
  });

  await check('5. Public view-only share and privacy', async () => {
    const tripId = [...testTripIds][0];
    if (!tripId) throw new Error('No owner trip is available.');
    const enabled = expectOk(await request(`trips/${tripId}/sharing`, {
      method: 'PUT', token: requireToken(users.owner, 'Public sharing'), body: { isPublic: true },
    }), 'Enable public sharing');
    const trip = responseData(enabled);
    shareCode = trip?.shareSettings?.shareCode;
    if (!shareCode) throw new Error('Response did not contain shareSettings.shareCode.');
    const sharedResult = expectOk(await request(`trips/share/${encodeURIComponent(shareCode)}`), 'Anonymous shared-trip fetch');
    const shared = responseData(sharedResult);
    if (!shared || shared.isReadOnly !== true) throw new Error('Public endpoint did not return a read-only trip.');
    if (hasKeyDeep(shared, new Set(['userid', 'ownerid', 'collaborators', 'conversation', 'notes']))) {
      throw new Error('Shared response contains an owner ID, collaborators, conversation, or notes.');
    }
    expectOk(await request(`trips/${tripId}/sharing`, {
      method: 'PUT', token: users.owner.token, body: { isPublic: false },
    }), 'Disable public sharing');
    const nowPrivate = await request(`trips/share/${encodeURIComponent(shareCode)}`);
    if (nowPrivate.status < 400) throw new Error(`Share URL still returned HTTP ${nowPrivate.status} after sharing was disabled.`);
    return 'anonymous read-only fetch hid private fields and stopped resolving after sharing was disabled';
  });

  await check('6. Invite collaboration, itinerary edit, and discussion', async () => {
    const tripId = [...testTripIds][0];
    if (!tripId) throw new Error('No owner trip is available.');
    const invited = expectOk(await request(`trips/${tripId}/invite`, {
      method: 'POST', token: requireToken(users.owner, 'Invite creation'), body: {},
    }), 'Invite creation');
    inviteCode = responseData(invited)?.inviteCode;
    if (!inviteCode) throw new Error('Invite response did not include data.inviteCode.');
    const joined = expectOk(await request(`trips/join/${encodeURIComponent(inviteCode)}`, {
      method: 'POST', token: requireToken(users.guest, 'Invite join'), body: {},
    }), 'Invite join');
    if (responseData(joined)?.role !== 'editor') throw new Error('Invite did not grant editor role.');
    const itineraryResult = expectOk(await request(`itineraries/${tripId}`, { token: users.guest.token }), 'Collaborator itinerary read');
    const itinerary = responseData(itineraryResult);
    itineraryId = itinerary?._id || itineraryId;
    if (!itineraryId) throw new Error('Itinerary response did not include an itinerary ID.');
    const marker = `E2E collaborator edit ${Date.now()}`;
    const edited = expectOk(await request(`itineraries/${itineraryId}/activities`, {
      method: 'POST', token: users.guest.token,
      body: { dayNumber: 1, activity: marker, location: 'Bali', estimatedCost: 0 },
    }), 'Collaborator itinerary edit');
    if (!(responseData(edited)?.days || []).some((day) => (day.activities || []).some((item) => item.activity === marker))) {
      throw new Error('Edit response did not include the new itinerary activity.');
    }
    const discussion = expectOk(await request(`trips/${tripId}/conversation`, {
      method: 'POST', token: users.guest.token, body: { message: `E2E discussion ${Date.now()}` },
    }), 'Collaborator discussion post');
    if (!Array.isArray(responseData(discussion)?.conversation)) throw new Error('Discussion response did not include data.conversation.');
    const mention = expectOk(await request(`trips/${tripId}/conversation`, {
      method: 'POST', token: users.guest.token, body: { message: '@vani What should I remember for this trip?' },
    }), '@vani mention');
    if (!responseData(mention)?.assistantReply) throw new Error('@vani message did not receive data.assistantReply.');
    return 'second user joined as editor, edited the plan, posted in discussion, and got an @vani reply';
  });
  skip('6b. LLM-backed @vani verification', 'The reply check ran, but the server exposes no safe public LLM status; the script does not inspect API keys, so it cannot distinguish an LLM reply from the no-key fallback.');

  await check('7. Invite rotation invalidates old code', async () => {
    const tripId = [...testTripIds][0];
    if (!tripId || !inviteCode) throw new Error('Trip or original invite code is unavailable.');
    const rotated = expectOk(await request(`trips/${tripId}/invite`, {
      method: 'POST', token: requireToken(users.owner, 'Invite rotation'), body: { rotate: true },
    }), 'Invite rotation');
    const newCode = responseData(rotated)?.inviteCode;
    if (!newCode || newCode === inviteCode) throw new Error('Invite endpoint did not return a new code.');
    const attempt = await request(`trips/join/${encodeURIComponent(inviteCode)}`, {
      method: 'POST', token: requireToken(users.outsider, 'Old invite check'), body: {},
    });
    if (attempt.status < 400) throw new Error(`Old invite still allowed joining (HTTP ${attempt.status}).`);
    return 'old invite was rejected after rotation';
  });

  await check('8. Private itinerary access and viewer role', async () => {
    const tripId = [...testTripIds][0];
    if (!tripId || !itineraryId) throw new Error('Trip or itinerary ID is unavailable.');
    expectStatus(await request(`itineraries/${tripId}`), 401, 'Anonymous private itinerary read');
    expectStatus(await request(`itineraries/${tripId}`, { token: requireToken(users.outsider, 'Outsider access') }), 403, 'Non-collaborator itinerary read');
    expectStatus(await request(`itineraries/${tripId}`, { token: requireToken(users.guest, 'Editor access') }), 200, 'Editor itinerary read');
    const viewer = expectOk(await request(`trips/${tripId}/collaborators`, {
      method: 'POST', token: users.owner.token, body: { email: users.outsider.email, role: 'viewer' },
    }), 'Add viewer collaborator');
    if (responseData(viewer)?.collaborator?.role !== 'viewer') throw new Error('Server did not create a viewer-role collaborator.');
    expectStatus(await request(`itineraries/${tripId}`, { token: users.outsider.token }), 200, 'Viewer itinerary read');
    expectStatus(await request(`itineraries/${itineraryId}/activities`, {
      method: 'POST', token: users.outsider.token, body: { dayNumber: 1, activity: 'E2E viewer edit should be refused' },
    }), 403, 'Viewer itinerary edit');
    return 'anonymous 401, outsider 403, editor/viewer read 200, and viewer edit 403';
  });

  await check('9. Budget rates endpoint', async () => {
    const result = await request('budget/rates');
    if (result.status === 503) {
      const health = expectOk(await request('health'), 'Health after rates failure');
      if (!health.data?.success) throw new Error('API health did not confirm that the server remained available.');
      return 'rates endpoint failed cleanly with 503 and the API remained healthy';
    }
    expectOk(result, 'Rates endpoint');
    const data = responseData(result);
    if (!data?.rates || !data?.date) throw new Error('Rates response did not contain data.rates and data.date.');
    return `rates returned with observation date ${data.date}`;
  });

  await check('10. Featured destinations used by homepage', async () => {
    const result = expectOk(await request('destinations?featured=true&limit=4'), 'Featured destinations');
    const destinations = responseData(result)?.destinations;
    if (!Array.isArray(destinations) || destinations.length === 0) throw new Error('database may not be seeded');
    if (destinations.some((item) => !item.name || !(item.shortDescription || item.description))) {
      throw new Error('A destination lacks a name or description.');
    }
    return `${destinations.length} featured destinations include names and descriptions`;
  });

  if (!process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD) {
    skip('11. Admin-only access', 'E2E_ADMIN_EMAIL or E2E_ADMIN_PASSWORD is not set.');
  } else {
    await check('11. Admin-only access', async () => {
      const result = expectOk(await request('auth/login', {
        method: 'POST', body: { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD },
      }), 'Configured administrator login');
      const data = responseData(result) || {};
      adminToken = data.token || result.cookieToken || null;
      if (!adminToken) throw new Error('Admin auth response did not include a token in body or cookie.');
      expectStatus(await request('admin/stats', { token: adminToken }), 200, 'Administrator access');
      expectStatus(await request('admin/stats', { token: users.owner.token }), 403, 'Ordinary-user admin access');
      expectStatus(await request('admin/stats'), 401, 'Anonymous admin access');
      return 'admin 200, ordinary user 403, anonymous 401';
    });
  }

  skip('12. Planner with LLM disabled', 'No public LLM-config status is available and the script does not inspect API keys. Test this by hand: remove GOOGLE_API_KEY, restart the server, rerun the guest chat check.');
};

const cleanup = async () => {
  for (const tripId of testTripIds) {
    try {
      const result = await request(`trips/${tripId}`, { method: 'DELETE', token: users.owner.token });
      if (result.ok) record('PASS', `Cleanup trip ${tripId}`, 'deleted through the owner trip API');
      else record('FAIL', `Cleanup trip ${tripId}`, `delete returned HTTP ${result.status}; trip may remain`);
    } catch {
      record('FAIL', `Cleanup trip ${tripId}`, 'local API was unreachable; trip may remain');
    }
  }
  if (adminToken) {
    for (const user of Object.values(users)) {
      if (!user.id) continue;
      try {
        const result = await request(`admin/users/${user.id}`, { method: 'DELETE', token: adminToken });
        if (result.ok) record('PASS', `Cleanup test account ${user.email}`, 'deleted through the admin user API');
        else record('FAIL', `Cleanup test account ${user.email}`, `admin delete returned HTTP ${result.status}; account may remain`);
      } catch {
        record('FAIL', `Cleanup test account ${user.email}`, 'local API was unreachable; account may remain');
      }
    }
  } else {
    const created = Object.values(users).filter((user) => user.id);
    if (created.length) {
      skip('Cleanup test users', 'User deletion is admin-only and no E2E admin credentials were provided.');
      for (const user of created) console.log(`LEFTOVER test account: ${user.email}`);
    }
  }
  if (anonymousSessionIds.size) {
    skip('Cleanup anonymous chat sessions', 'The app has no AI-session delete endpoint.');
    for (const sessionId of anonymousSessionIds) console.log(`LEFTOVER anonymous AI session: ${sessionId}`);
  }
};

const summarize = () => {
  const counts = results.reduce((total, result) => {
    total[result.status] += 1;
    return total;
  }, { PASS: 0, FAIL: 0, SKIPPED: 0 });
  console.log(`SUMMARY ${counts.PASS} passed, ${counts.FAIL} failed, ${counts.SKIPPED} skipped.`);
  if (counts.FAIL) process.exitCode = 1;
};

main()
  .catch((error) => record('FAIL', 'Checklist runner', error?.message || 'unexpected error'))
  .finally(async () => {
    await cleanup();
    summarize();
  });
