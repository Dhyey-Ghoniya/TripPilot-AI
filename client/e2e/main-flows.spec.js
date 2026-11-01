import { test, expect } from '@playwright/test';
import { randomBytes } from 'node:crypto';

const apiBase = (process.env.E2E_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
const apiHost = new URL(apiBase).hostname;
if (!['localhost', '127.0.0.1'].includes(apiHost)) {
  throw new Error('Browser test API requests are restricted to localhost or 127.0.0.1.');
}

const testData = new WeakMap();
const localDate = (offset) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

async function apiRequest(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${apiBase}/${path.replace(/^\/+/, '')}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(55_000),
  });
  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  return { response, data };
}

async function registerTestUser(testInfo) {
  const stamp = `${Date.now()}-${randomBytes(4).toString('hex')}`;
  const user = {
    firstName: 'Browser',
    lastName: 'Test',
    email: `browser-${stamp}@example.test`,
    password: `Bt!${randomBytes(32).toString('base64url')}9Z`,
    id: null,
    token: null,
  };
  const { response, data } = await apiRequest('auth/register', {
    method: 'POST',
    body: {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      password: user.password,
    },
  });
  if (!response.ok || data?.success === false) {
    throw new Error(`Test account registration returned HTTP ${response.status}.`);
  }
  const existingState = testData.get(testInfo) || {};
  testData.set(testInfo, { ...existingState, user });
  console.log(`Created browser test account: ${user.email}`);
  user.id = data?.data?.user?._id || data?.data?.user?.id;
  user.token = data?.data?.token;
  if (!user.id || !user.token) throw new Error('Registration did not return a user ID and token.');
  return user;
}

async function createOwnerTrip(testInfo) {
  const user = await registerTestUser(testInfo);
  const existingState = testData.get(testInfo) || {};
  testData.set(testInfo, { ...existingState, user });
  const { response, data } = await apiRequest('trips', {
    method: 'POST',
    token: user.token,
    body: {
      title: `Browser flow trip ${Date.now()}`,
      destination: 'Bali',
      origin: 'Mumbai',
      dates: { startDate: localDate(45), endDate: localDate(49), durationDays: 5 },
      travelers: { count: 2, adults: 2, children: 0 },
      budget: { total: 200000, currency: 'INR' },
      notes: 'Temporary browser test note',
    },
  });
  if (!response.ok || data?.success === false) {
    throw new Error(`Test trip creation returned HTTP ${response.status}.`);
  }
  const trip = data?.data;
  if (!trip?._id) throw new Error('Trip creation response did not include a trip ID.');
  testData.set(testInfo, { ...testData.get(testInfo), tripId: trip._id });
  return { user, trip };
}

async function signIn(page, user) {
  await page.goto('/login');
  await page.getByLabel('Email Address').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/(dashboard|my-trips|plan-trip)$/);
}

async function cleanup(testInfo) {
  const state = testData.get(testInfo);
  if (!state) return;

  if (state.tripId && state.user?.token) {
    try {
      const { response } = await apiRequest(`trips/${encodeURIComponent(state.tripId)}`, {
        method: 'DELETE', token: state.user.token,
      });
      if (!response.ok) console.log(`Cleanup note: test trip could not be deleted (HTTP ${response.status}).`);
    } catch {
      console.log('Cleanup note: test trip could not be deleted through the owner API.');
    }
  }

  if (!state.user) return;
  if (!state.user.id) {
    console.log(`Leftover test account: ${state.user.email} (the registration response omitted its ID).`);
    return;
  }
  if (!process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD) {
    console.log(`Leftover test account: ${state.user.email}`);
    return;
  }

  try {
    const login = await apiRequest('auth/login', {
      method: 'POST',
      body: { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD },
    });
    const adminToken = login.data?.data?.token;
    if (!login.response.ok || !adminToken) {
      console.log(`Admin cleanup login rejected: the password does not match the current admin account. Leftover test account: ${state.user.email}`);
      return;
    }
    const deleted = await apiRequest(`admin/users/${encodeURIComponent(state.user.id)}`, {
      method: 'DELETE', token: adminToken,
    });
    if (!deleted.response.ok) console.log(`Leftover test account: ${state.user.email} (admin deletion returned HTTP ${deleted.response.status}).`);
  } catch {
    console.log(`Leftover test account: ${state.user.email} (admin cleanup request failed).`);
  }
}

test.beforeEach(async ({ page }, testInfo) => {
  const errors = [];
  testData.set(testInfo, { errors });
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`page: ${error.message}`));
});

test.afterEach(async ({ page }, testInfo) => {
  const state = testData.get(testInfo);
  const browserErrors = state?.errors || [];
  if (testInfo.status === 'passed' && browserErrors.length) {
    console.log(`FAIL ${testInfo.title}: browser reported ${browserErrors.length} console or page error(s).`);
    await cleanup(testInfo);
    throw new Error(`Browser errors detected: ${browserErrors.join(' | ')}`);
  }
  const status = testInfo.status === 'passed' ? 'PASS' : testInfo.status === 'skipped' ? 'SKIP' : 'FAIL';
  const reason = status === 'PASS'
    ? 'flow completed with no console or uncaught page errors'
    : String(testInfo.error?.message || 'test did not complete').split('\n')[0];
  console.log(`${status} ${testInfo.title}: ${reason}`);
  await cleanup(testInfo);
  if (page && browserErrors.length && status !== 'PASS') {
    console.log(`Browser error summary: ${browserErrors.length} console or page error(s) were also observed.`);
  }
});

test('A. Homepage destination opens planner with one initial destination prompt', async ({ page }) => {
  await page.goto('/');
  const section = page.getByRole('heading', { name: /Trending destinations|Popular picks/ });
  await expect(section).toBeVisible();
  const firstCard = page.locator('article').filter({ has: page.getByRole('link', { name: /Plan this trip/ }) }).first();
  const destination = (await firstCard.getByRole('heading').innerText()).trim();
  expect(destination).not.toBe('');
  await firstCard.getByRole('link', { name: /Plan this trip/ }).click();
  await expect(page).toHaveURL(/\/plan-trip\?destination=/);
  expect(new URL(page.url()).searchParams.get('destination')).toBe(destination);
  const prompt = `Plan a trip to ${destination}`;
  const promptMessage = page.getByRole('group', { name: 'Your message' }).getByText(prompt, { exact: true });
  await expect(promptMessage).toHaveCount(1, { timeout: 20_000 });
  await page.waitForTimeout(3_000);
  await expect(promptMessage).toHaveCount(1);
});

test('B. Guest planner responds and exposes real flight handoff links', async ({ page }) => {
  await page.goto('/plan-trip');
  const prompt = page.getByPlaceholder(/Ask TripPilot anything/);
  await prompt.fill('Bali for a week from Mumbai in March, around 2 lakh');
  await page.getByRole('button', { name: 'Send' }).click();
  const chatMessages = page.locator('div.whitespace-pre-wrap');
  await expect.poll(async () => {
    const messages = await chatMessages.allTextContents();
    return messages.length >= 3 && messages.at(-1)?.trim() !== 'Bali for a week from Mumbai in March, around 2 lakh';
  }, { timeout: 55_000 }).toBeTruthy();
  expect(await chatMessages.last().innerText()).toMatch(/Bali|trip|plan|day|itinerary/i);
  await expect(page.getByText('Compare flight prices on provider sites')).toBeVisible({ timeout: 55_000 });
  const renderedText = await page.locator('body').innerText();
  expect(renderedText).not.toMatch(/\b(?:IndiGo|SpiceJet|Vistara|Air India)\b|\b(?:6E|SG)-?\d{2,4}\b|\b\d+\s+seats?\s+remaining\b/i);
  const googleFlights = page.getByRole('link', { name: /Google Flights/ });
  await expect(googleFlights).toBeVisible();
  const href = await googleFlights.getAttribute('href');
  expect(href).toContain('google.com/travel/flights');
  const url = new URL(href);
  const query = `${url.searchParams.get('q') || ''} ${url.href}`.toLowerCase();
  expect(query).toContain('mumbai');
  expect(query).toContain('bali');
});

test('C. Budget currency switch converts and restores the total when rates are available', async ({ page }, testInfo) => {
  const state = await createOwnerTrip(testInfo);
  await signIn(page, state.user);
  await page.goto(`/trips/${state.trip._id}`);
  const ratesResponse = page.waitForResponse((response) => response.url().includes('/budget/rates'), { timeout: 12_000 }).catch(() => null);
  await page.getByRole('button', { name: 'Budget Manager', exact: true }).click();
  const currencySelect = page.getByLabel('Display currency');
  await ratesResponse;
  await expect.poll(() => currencySelect.isVisible().catch(() => false), { timeout: 2_000 }).toBe(true).catch(() => {});
  if (!(await currencySelect.isVisible().catch(() => false))) {
    await expect(page.getByText('Display currency', { exact: true })).toHaveCount(0);
    console.log('NOTE C: exchange rates unavailable; confirmed the currency switcher is hidden.');
    return;
  }
  const total = page.getByText('Total Budget', { exact: true }).locator('xpath=..').getByRole('heading');
  const original = (await total.innerText()).trim();
  const currentCurrency = await currencySelect.inputValue();
  const targetCurrency = currentCurrency === 'USD' ? 'EUR' : 'USD';
  await currencySelect.selectOption(targetCurrency);
  await expect(total).not.toHaveText(original, { timeout: 10_000 });
  await expect(page.getByText(/reference rates dated/i)).toBeVisible();
  await currencySelect.selectOption(currentCurrency);
  await expect(total).toHaveText(original, { timeout: 10_000 });
});

test('D. Trip discussion @vani message receives a reply', async ({ page }, testInfo) => {
  const health = await apiRequest('health');
  expect(health.response.ok, 'The local API health endpoint did not respond successfully.').toBe(true);
  const llmStatus = health.data?.llm;
  if (llmStatus === 'quota_exceeded' || llmStatus === 'disabled') {
    test.skip(true, `Skipped @vani reply check because the API reports LLM status: ${llmStatus}.`);
  }
  expect(['ok', 'error']).toContain(llmStatus);
  const state = await createOwnerTrip(testInfo);
  await signIn(page, state.user);
  await page.goto(`/trips/${state.trip._id}`);
  await page.getByRole('button', { name: 'Group Chat' }).click();
  const discussion = page.getByRole('heading', { name: 'Trip discussion' });
  await expect(discussion).toBeVisible();
  const message = '@vani What indoor activity would you recommend for a rainy day in Bali on Day 2, and why?';
  await page.getByPlaceholder('Message collaborators, or start with @vani').fill(message);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Vani', { exact: true })).toBeVisible({ timeout: 45_000 });
  const reply = page.locator('p.whitespace-pre-wrap').last();
  await expect(reply).not.toHaveText(message);
  const replyText = (await reply.innerText()).replace(/\s+/g, ' ').trim();
  console.log(`NOTE D @vani reply: ${replyText}`);
  const fallbackStarts = [
    'I can update activities',
    'I could not map that request to a supported trip change',
    'Could you clarify what you would like to know about this trip?',
    'I could not apply that request. Please clarify the trip change you want.',
  ];
  const returnedFallback = fallbackStarts.some((fallback) => replyText.startsWith(fallback));
  expect(returnedFallback, 'The AI model did not answer. Check the [LLM] warnings in the server log.').toBe(false);
});

test('E. Share link is public without login and stops resolving when disabled', async ({ page, browser }, testInfo) => {
  const pageErrors = [];
  page.on('console', (message) => { if (message.type() === 'error') pageErrors.push(`console: ${message.text()}`); });
  page.on('pageerror', (error) => pageErrors.push(`page: ${error.message}`));
  const state = await createOwnerTrip(testInfo);
  await signIn(page, state.user);
  await page.goto('/my-trips');
  const myTripsHeading = page.getByRole('heading', { name: 'My Trips' });
  try {
    await expect(myTripsHeading).toBeVisible({ timeout: 20_000 });
  } catch {
    const redact = (value) => String(value)
      .replace(/\bBearer\s+[^\s"']+/gi, 'Bearer [REDACTED]')
      .replace(/\b[A-Za-z0-9_-]{18,}\.[A-Za-z0-9_-]{18,}\.[A-Za-z0-9_-]{18,}\b/g, '[REDACTED_TOKEN]')
      .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[REDACTED_KEY]')
      .replace(/([?&\s"'](?:api[_-]?key|token|password|secret|authorization)\s*[:=]\s*)[^&\s"']+/gi, '$1[REDACTED]');
    const loginFormVisible = await Promise.all([
      page.getByLabel('Email Address').isVisible().catch(() => false),
      page.getByLabel('Password').isVisible().catch(() => false),
    ]).then(([emailVisible, passwordVisible]) => emailVisible && passwordVisible);
    const diagnosticErrors = pageErrors.slice(0, 5).map(redact);
    throw new Error([
      'My Trips heading did not appear after sign in and page reload.',
      `Page URL: ${redact(page.url())}`,
      `Login form visible: ${loginFormVisible}`,
      `First browser errors: ${diagnosticErrors.length ? diagnosticErrors.join(' | ') : 'none'}`,
    ].join('\n'));
  }
  await page.getByRole('button', { name: 'Share Trip Link' }).first().click();
  await expect(page.getByRole('heading', { name: 'Share and plan together' })).toBeVisible();
  const shareUrl = await page.locator('input[readonly]').first().inputValue();
  expect(shareUrl).toMatch(/\/share\/trip\/[A-Za-z0-9_-]+$/);
  const anonymousContext = await browser.newContext();
  try {
    const anonymousPage = await anonymousContext.newPage();
    const anonymousErrors = [];
    anonymousPage.on('console', (message) => { if (message.type() === 'error') anonymousErrors.push(message.text()); });
    anonymousPage.on('pageerror', (error) => anonymousErrors.push(error.message));
    await anonymousPage.goto(shareUrl);
    await expect(anonymousPage.getByRole('heading', { name: state.trip.title })).toBeVisible();
    const sharedText = await anonymousPage.locator('body').innerText();
    expect(sharedText).not.toContain(state.user.email);
    expect(sharedText).not.toContain(`${state.user.firstName} ${state.user.lastName}`);
    expect(anonymousErrors).toEqual([]);
    await page.getByRole('button', { name: 'Disable public link' }).click();
    await anonymousPage.reload();
    await expect(anonymousPage.getByRole('heading', { name: 'Shared trip unavailable' })).toBeVisible();
    expect(anonymousErrors).toEqual([]);
  } finally {
    await anonymousContext.close();
  }
});
