import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULTS, loadConfig, resolveRoute } from '../lib/config.mjs';
import * as native from '../lib/cost.mjs';
import { cashGate, decide, initialState } from '../lib/policy.mjs';
import { emptyLoop, observeResponse } from '../lib/route.mjs';
import { advice as adviceOf } from './helpers.mjs';

const now = 1_000_000;
const facts = {
  effort: 'xhigh',
  lastRoute: 'medium',
  lastRequest: { tokens: 150_000, outputTokens: 1500 },
  models: { 'claude-sonnet-5-5': { prefixTokens: 148_000, lastAt: now } },
};
const tiny = {
  id: 'claude-haiku-4-5',
  input: 1,
  output: 5,
  cacheRead: 0.1,
  contextWindow: 200_000,
  billing: 'plan',
  efforts: [],
};
const SONNET_MEDIUM = loadConfig({
  userFile: { models: { tiny }, routes: { medium: { model: 'sonnet', effort: 'xhigh' }, micro: { model: 'tiny' } } },
});
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);

test('native cache evidence is only a five-minute fresh estimate, never an inferred hour', () => {
  for (const [age, expected] of [
    [0, 'fresh'],
    [269_999, 'fresh'],
    [270_000, 'unknown'],
    [600_000, 'unknown'],
  ]) {
    assert.equal(native.cacheState({ prefixTokens: 100, lastAt: now - age }, now, DEFAULTS.cache), expected);
  }
  assert.equal(native.cacheState({ prefixTokens: 0, lastAt: now }, now, DEFAULTS.cache), 'unknown');
  assert.equal(native.cacheState({ prefixTokens: 100, lastAt: now + 1 }, now, DEFAULTS.cache), 'unknown');
});

test('cache identity preserves model snapshots and separates efforts only where they split the cache', () => {
  const config = loadConfig({
    userFile: {
      models: { haiku: { id: 'claude-haiku-5-5-20260101' } },
      routes: { low: { model: 'sonnet', effort: null } },
    },
  });
  const split = (cfg) => ({ ...cfg, effortSplitsCache: true });
  const key = (cfg, tier, sent) => native.routeCacheKey(cfg, resolveRoute(cfg, tier), sent);
  for (const [cfg, tier, sent, shared, separate] of [
    [config, 'micro', 'xhigh', 'claude-haiku-5-5-20260101', 'claude-haiku-5-5-20260101@medium'],
    [DEFAULTS, 'low', 'medium', 'claude-haiku-5-5', 'claude-haiku-5-5@high'],
    [SONNET_MEDIUM, 'micro', 'xhigh', 'claude-haiku-4-5', 'claude-haiku-4-5'],
    [config, 'medium', 'low', 'claude-opus-5-5', 'claude-opus-5-5@medium'],
    [SONNET_MEDIUM, 'medium', 'low', 'claude-sonnet-5-5', 'claude-sonnet-5-5@xhigh'],
    [config, 'low', 'medium', 'claude-sonnet-5-5', 'claude-sonnet-5-5@medium'],
    [config, 'low', 2000, 'claude-sonnet-5-5', 'claude-sonnet-5-5@2000'],
  ]) {
    assert.equal(key(cfg, tier, sent), shared, `${tier} ${sent}`);
    assert.equal(key(split(cfg), tier, sent), separate, `${tier} ${sent} split`);
  }
});

test('only the models that keep one cache across efforts share it, and never where the provider splits it', () => {
  for (const [id, shares] of [
    ['claude-opus-5-5', true],
    ['claude-sonnet-5-5[1m]', true],
    ['claude-haiku-5-5-20260101', true],
    ['claude-fable-5-1', true],
    ['claude-fable-5-2', true],
    ['claude-haiku-4-5', false],
    ['claude-opus-5', false],
    [undefined, false],
  ]) {
    assert.equal(native.effortSharesCache(DEFAULTS, id), shares, String(id));
    assert.equal(native.effortSharesCache({ ...DEFAULTS, effortSplitsCache: true }, id), false, `${id} split`);
  }
  assert.equal(native.cacheKey(DEFAULTS, 'claude-haiku-4-5', 'high'), 'claude-haiku-4-5@high');
  assert.equal(native.cacheKey(DEFAULTS, 'claude-haiku-5-5', null), 'claude-haiku-5-5');
});

test('every default model is checked against the shared-cache list', () => {
  // A new default model needs a decision: add it to EFFORT_SHARED_CACHE when its docs say efforts share one cache.
  for (const [alias, { id }] of Object.entries(DEFAULTS.models))
    assert.equal(native.effortSharesCache(DEFAULTS, id), true, `${alias} ${id}`);
});

for (const [name, cache, id, shares] of [
  ['shared scope shares a model the list does not know', { effortScope: 'shared' }, 'claude-haiku-4-5', true],
  ['separate scope splits a model the list shares', { effortScope: 'separate' }, 'claude-opus-5-5', false],
  ['unknown scope splits a model the list shares', { effortScope: 'unknown' }, 'claude-opus-5-5', false],
  [
    'a disabled cache shares nothing, whatever the scope',
    { mode: 'disabled', effortScope: 'shared' },
    'claude-opus-5-5',
    false,
  ],
])
  test(`${name}`, () => {
    const config = { ...DEFAULTS, cache: { ...DEFAULTS.cache, ...cache } };
    assert.equal(native.effortSharesCache(config, id), shares);
  });

test('bounds distinguish observed cached prefix from generated and uncached tokens', () => {
  const bounds = native.inputBounds(SONNET_MEDIUM, resolveRoute(SONNET_MEDIUM, 'medium'), 151_500, facts, now);
  near(bounds.min, 0.0218);
  near(bounds.max, 0.0288);
  near(native.coldWriteUsd(SONNET_MEDIUM, 'tiny', 151_500), 0.303);
});

test('unknown TTL keeps an optimistic incumbent scenario and a cold candidate upper cost', () => {
  const later = now + 600_000;
  const [micro, medium] = ['micro', 'medium'].map((tier) => resolveRoute(SONNET_MEDIUM, tier));
  near(native.switchingTaxUsd(SONNET_MEDIUM, micro, medium, facts, later), 0.2812);
  near(native.downgradeTaxUsd(SONNET_MEDIUM, micro, medium, facts, later, 5), 0.2437);
  const estimate = native.switchEconomics(SONNET_MEDIUM, micro, medium, facts, later);
  near(estimate.nextTurnUsd, 0.2737);
  near(estimate.laterTurnUsd, -0.0075);
  assert.equal(estimate.paybackTurns, 37);
  assert.equal(native.cacheState(facts.models['claude-sonnet-5-5'], later, SONNET_MEDIUM.cache), 'unknown');
});

test('the default policy accounts for bounded native switching costs', () => {
  const advice = adviceOf('micro', { micro: 0.92, medium: 0.08 });
  const state = { ...initialState(), votes: [{ tier: 'micro', turn: 0 }] };
  // Low runs on the micro model too, so no tier between the choice and the incumbent takes the move.
  const config = loadConfig({
    userFile: {
      models: { tiny },
      routes: { medium: { model: 'sonnet', effort: 'xhigh' }, low: { model: 'tiny' }, micro: { model: 'tiny' } },
    },
  });
  const args = { config, facts, advice, state, baseline: 'medium', now };
  const original = decide(args);
  const bounded = decide({ ...args, costs: native });
  assert.deepEqual(original, bounded);
  assert.equal(bounded.tier, 'medium');
  assert.equal(bounded.reason, 'downgrade-pending');
  near(bounded.estimate.threshold, 0.9 + (0.08 * 0.2437) / 0.7437);
  assert.deepEqual(decide(args), original);
});

test('an all-credits policy with no plan fallback stays rather than returning an undefined tier', () => {
  const config = loadConfig({
    userFile: {
      models: { opus: { billing: 'credits' }, sonnet: { billing: 'credits' }, haiku: { billing: 'credits' } },
      policy: { cashCapUsd: 0 },
    },
  });
  const result = decide({
    config,
    facts,
    advice: adviceOf('high', { high: 1 }),
    state: { ...initialState(), votes: [{ tier: 'high', turn: 0 }] },
    baseline: 'medium',
    now,
    costs: native,
  });
  assert.equal(result.tier, 'medium');
  assert.equal(result.reason, 'cash-gate');
});

test('a long-context model bills every rate at its multiplier only for prompts over the threshold', () => {
  const haiku = DEFAULTS.models.haiku;
  for (const [tokens, k] of [
    [0, 1],
    [100_000, 1],
    [100_001, 5],
    [400_000, 5],
  ])
    assert.deepEqual(
      native.ratesAt(haiku, tokens),
      { input: 0.1 * k, cacheRead: 0.01 * k, output: 0.5 * k },
      `${tokens}`,
    );
  assert.deepEqual(native.ratesAt(DEFAULTS.models.opus, 400_000), { input: 4, cacheRead: 0.2, output: 20 });
  assert.equal(native.ratesAt({ input: 1, cacheRead: 0.1 }, 10).output, undefined);
});

test('a cold write to Haiku above 100K tokens is five times the short-prompt rate', () => {
  near(native.coldWriteUsd(DEFAULTS, 'haiku', 100_000), 0.02);
  near(native.coldWriteUsd(DEFAULTS, 'haiku', 200_000), 0.2);
});

test('effort clamping keeps supported levels and bounds unsupported levels', () => {
  for (const [wanted, supported, expected] of [
    ['xhigh', ['low', 'medium', 'high', 'max'], 'high'],
    ['max', ['low', 'medium', 'high', 'max'], 'max'],
    ['low', ['medium'], 'medium'],
    [undefined, ['low'], null],
    ['high', [], null],
  ])
    assert.equal(native.clampEffort(wanted, supported), expected);
});

test('context estimate uses both the previous output and the current measurement', () => {
  assert.equal(native.nextContextTokens({ lastRequest: { tokens: 100, outputTokens: 30 }, contextTokens: 120 }), 130);
  assert.equal(native.nextContextTokens({ lastRequest: { tokens: 100, outputTokens: 30 }, contextTokens: 160 }), 160);
  assert.equal(native.nextContextTokens({ contextTokens: 42 }), 42);
  assert.equal(native.nextContextTokens({}), 0);
});

test('a model is cheaper per turn by the price of a repeated prompt, then by its input price', () => {
  const m = (input, cacheRead) => ({ input, cacheRead });
  for (const [name, a, b, expected] of [
    ['lower cache read, higher input', m(0.255, 0.0051), m(0.12, 0.0232), true],
    ['higher cache read, lower input', m(0.12, 0.0232), m(0.255, 0.0051), false],
    ['equal cache read, lower input', m(1, 0.1), m(2, 0.1), true],
    ['equal cache read, equal input', m(2, 0.1), m(2, 0.1), false],
    ['equal cache read, higher input', m(2, 0.1), m(1, 0.1), false],
  ])
    assert.equal(native.cheaperPerTurn(DEFAULTS, a, b), expected, name);
  // A model that caches nothing pays the input price for the whole prompt on every turn.
  const { flash, opus } = MIXED.models;
  assert.equal(native.cheaperPerTurn(MIXED, flash, opus), true);
  assert.equal(native.cheaperPerTurn(UNCACHED_FLASH, flash, opus), false);
  assert.equal(native.cheaperPerTurn(UNCACHED_FLASH, opus, flash), true);
});

// Claude on an explicit cache beside a model whose provider caches on its own, as behind one proxy.
const MIXED = loadConfig({
  userFile: {
    models: {
      flash: {
        id: 'deepseek-flash[1m]',
        input: 0.3,
        output: 1.2,
        cacheRead: 0.006,
        contextWindow: 1_000_000,
        billing: 'credits',
        efforts: ['low', 'high'],
        cache: { mode: 'automatic' },
      },
    },
  },
});
const FLASH = { model: 'flash', effort: 'low' };
const OPUS = { model: 'opus', effort: 'medium' };
const UNCACHED_FLASH = {
  ...MIXED,
  models: { ...MIXED.models, flash: { ...MIXED.models.flash, cache: { mode: 'disabled' } } },
};

test('a model’s own cache policy prices it, and the other models keep the profile’s', () => {
  const empty = { models: {}, effort: 'high' };
  const flash = native.inputBounds(MIXED, FLASH, 100_000, empty, now);
  near(flash.min, 0.0006);
  near(flash.max, 0.03); // a full miss at the input price: no write premium
  near(native.inputBounds(MIXED, OPUS, 100_000, empty, now).max, 0.8); // a one-hour write at twice $4
  near(native.coldWriteUsd(MIXED, 'flash', 100_000, now), 0.03);
  near(native.coldWriteUsd(MIXED, 'opus', 100_000, now), 0.8);
});

test('a model’s own cache policy keeps the profile’s fields it does not set', () => {
  const config = loadConfig({
    userFile: { models: { opus: { cache: { writeMultiplier: { '1h': 3 }, effortScope: 'separate' } } } },
  });
  const policy = native.cachePolicy(config, 'claude-opus-5-5');
  assert.deepEqual(policy.writeMultiplier, { '5m': 1.25, '1h': 3 });
  assert.deepEqual([policy.mode, policy.ttlMs], ['explicit', DEFAULTS.cache.ttlMs]);
  assert.equal(native.effortSharesCache(config, 'claude-opus-5-5'), false);
  assert.equal(native.effortSharesCache(config, 'claude-sonnet-5-5'), true);
});

test('a cache policy follows the model, through a snapshot, a context suffix or a second alias', () => {
  const config = loadConfig({
    userFile: { models: { again: { ...MIXED.models.flash, cache: undefined }, flash: MIXED.models.flash } },
  });
  for (const id of ['deepseek-flash', 'deepseek-flash[1m]', 'deepseek-flash-20260101'])
    assert.equal(native.cachePolicy(config, id).mode, 'automatic', id);
  near(native.coldWriteUsd(config, 'again', 100_000, now), 0.03);
  assert.equal(native.cachePolicy(config, 'some-other-model'), config.cache);
  assert.equal(native.cachePolicy(config, undefined), config.cache);
});

test('an automatic cache is never assumed warm beside an explicit one that is', () => {
  const state = { prefixTokens: 100_000, lastAt: now };
  const fresh = (id) => native.cacheState(state, now, native.cachePolicy(MIXED, id));
  assert.deepEqual([fresh('claude-opus-5-5'), fresh('deepseek-flash')], ['fresh', 'unknown']);
});

test('a mixed switch compares the warm incumbent with one miss, then reads on both sides', () => {
  const tokens = 100_000;
  const warm = {
    effort: 'medium',
    lastRequest: { tokens, outputTokens: 0 },
    models: { 'claude-opus-5-5': { prefixTokens: tokens, lastAt: now } },
  };
  const economics = native.switchEconomics(MIXED, FLASH, OPUS, warm, now);
  near(economics.nextTurnUsd, 0.03 - 0.02);
  near(economics.laterTurnUsd, 0.0006 - 0.02);
  assert.equal(economics.paybackTurns, 1);
  // The other way, the automatic side can be warm on the first turn.
  const back = native.switchEconomics(MIXED, OPUS, FLASH, warm, now);
  near(back.laterTurnUsd, 0.02 - 0.0006);
  // Two automatic caches still give no payback: neither side's hits are known.
  const automatic = { ...MIXED, cache: { ...MIXED.cache, mode: 'automatic' } };
  assert.equal(native.switchEconomics(automatic, FLASH, OPUS, warm, now), null);
});

test('a switch to or from a model that caches nothing repeats its whole input on every later turn', () => {
  const tokens = 100_000;
  const facts = {
    effort: 'medium',
    lastRequest: { tokens, outputTokens: 0 },
    models: { 'claude-opus-5-5': { prefixTokens: tokens, lastAt: now } },
  };
  const down = native.switchEconomics(UNCACHED_FLASH, FLASH, OPUS, facts, now);
  near(down.nextTurnUsd, 0.03 - 0.02);
  near(down.laterTurnUsd, 0.03 - 0.02);
  assert.equal(down.paybackTurns, null);
  near(native.downgradeTaxUsd(UNCACHED_FLASH, FLASH, OPUS, facts, now, 5), 0.05);
  near(native.switchEconomics(UNCACHED_FLASH, OPUS, FLASH, facts, now).laterTurnUsd, 0.02 - 0.03);
  const off = { ...MIXED.cache, mode: 'disabled' };
  const both = { ...UNCACHED_FLASH, cache: off };
  near(native.switchEconomics(both, FLASH, OPUS, facts, now).laterTurnUsd, 0.03 - 0.4);
  const automatic = { ...UNCACHED_FLASH, cache: { ...off, mode: 'automatic' } };
  near(native.switchEconomics(automatic, FLASH, OPUS, facts, now).laterTurnUsd, 0.03 - 0.02);
});

test('the cold-write cap uses the write price of the model’s own cache', () => {
  const at = (tokens) => ({ effort: 'high', models: {}, lastRequest: { tokens, outputTokens: 0 } });
  const capped = { ...MIXED, policy: { ...MIXED.policy, cashCapUsd: 0.05 } };
  // $0.03 as a miss passes the cap; the profile's one-hour write would price it at $0.06.
  assert.equal(cashGate(capped, FLASH, at(100_000), now, native).blocked, false);
  assert.equal(cashGate(capped, FLASH, at(200_000), now, native).blocked, true);
});

test('a non-Claude model with no cache of its own is priced as automatic in a profile with Claude’s explicit cache', () => {
  const config = loadConfig({
    userFile: {
      models: {
        mine: { ...MIXED.models.flash, id: 'my-gateway-model', cache: undefined },
        glm: { ...MIXED.models.flash, id: 'glm-5.4[1m]', cache: undefined },
        gpt: { ...MIXED.models.flash, id: 'gpt-5.5', cache: undefined },
        kimi: { ...MIXED.models.flash, id: 'kimi-k3.1-pro[1m]', cache: { mode: 'explicit' } },
      },
    },
  });
  assert.equal(config.cache.mode, 'explicit');
  for (const id of ['glm-5.4[1m]', 'gpt-5.5', 'hf:deepseek-ai/DeepSeek-V4.1-Flash-1214'])
    assert.equal(native.cachePolicy(config, id).mode, 'automatic', id);
  // A cache the user wrote, a Claude ID with a gateway prefix and an alias that names no family keep the profile's.
  assert.equal(native.cachePolicy(config, 'kimi-k3.1-pro[1m]').mode, 'explicit');
  for (const id of ['anthropic.claude-opus-5-5-v1:0', 'claude-opus-5-5@20260101', 'my-gateway-model'])
    assert.equal(native.cachePolicy(config, id), config.cache, id);
  // A family matches at the start or after a separator, never inside another word. The config drops the kimi model
  // with its own cache, which would decide for every alias of `kimi-k3.1-pro`.
  const { kimi, ...rest } = config.models;
  const plain = { ...config, models: rest };
  for (const id of [
    'deepseek-flash[1m]',
    'hf:deepseek-ai/DeepSeek-V4.1-Flash-1214',
    'zai-org/GLM-5.3-Flash',
    'moonshotai/Kimi-K3.1-Pro-fast',
    'kimi-k3.1-pro',
    'gpt-6.2-sol',
    'MiniMax-M4',
    'mimo-v2.6-flash',
    'glm-5.3',
  ])
    assert.equal(native.cachePolicy(plain, id).mode, 'automatic', id);
  for (const id of ['mygptlike-model', 'ultramimo']) assert.equal(native.cachePolicy(plain, id), plain.cache, id);
  near(native.coldWriteUsd(config, 'glm', 100_000, now), 0.03);
});

test('equal non-zero input and creation count as one miss unless the cache is explicit', () => {
  const usage = (id, input, creation) => ({
    model: id,
    input_tokens: input,
    cache_read_input_tokens: 29_095,
    cache_creation_input_tokens: creation,
    output_tokens: 5,
  });
  const synthetic = usage('hf:deepseek-ai/DeepSeek-V4.1-Flash-1214', 517, 517);
  assert.deepEqual(native.reportedUsage(MIXED, synthetic), { ...synthetic, cache_creation_input_tokens: 0 });
  // A real write, a reply without a miss, and Claude's explicit cache stay as reported.
  for (const same of [
    usage('deepseek-flash', 517, 9000),
    usage('deepseek-flash', 0, 0),
    usage('claude-opus-5-5', 5, 5),
  ])
    assert.equal(native.reportedUsage(MIXED, same), same);
  assert.equal(native.reportedUsage(MIXED, undefined), undefined);
});

// Main-conversation replies through observeResponse, so the cache states are the ones the hook records.
const MIN = 60_000;
function replies(config, steps, ttl) {
  let loop = emptyLoop(config, 'claude-sonnet-5-5');
  for (const [model, at, tokens = 320_000] of steps)
    loop = observeResponse(config, loop, {
      usage: {
        model,
        input_tokens: 0,
        cache_read_input_tokens: tokens,
        cache_creation_input_tokens: 0,
        output_tokens: 10,
      },
      requestedModel: model,
      effort: 'medium',
      stopReason: 'end_turn',
      now: at,
      ttl,
    });
  return loop;
}
const warmAt = (config, loop, model, at) =>
  native.cacheState(
    loop.models[native.cacheKey(config, model, 'medium')],
    at,
    native.cachePolicy(config, model),
    loop.requests,
  );

test('a subscription session keeps a model warm for its hour, one request away', () => {
  const loop = replies(
    DEFAULTS,
    [
      ['claude-sonnet-5-5', now],
      ['claude-opus-5-5', now + 7 * MIN],
    ],
    '1h',
  );
  assert.equal(warmAt(DEFAULTS, loop, 'claude-sonnet-5-5', now + 8 * MIN), 'fresh');
  // The five-minute session of an API key does not.
  const api = replies(DEFAULTS, [['claude-sonnet-5-5', now]], '5m');
  assert.equal(warmAt(DEFAULTS, api, 'claude-sonnet-5-5', now + 8 * MIN), 'unknown');
});

test('an explicit cache is lost after more than six requests on other models, within its lifetime', () => {
  const away = (count) =>
    replies(
      DEFAULTS,
      [
        ['claude-sonnet-5-5', now],
        ...Array.from({ length: count }, (_, i) => ['claude-opus-5-5', now + (i + 1) * 15_000]),
      ],
      '1h',
    );
  assert.equal(warmAt(DEFAULTS, away(6), 'claude-sonnet-5-5', now + 4 * MIN), 'fresh');
  assert.equal(warmAt(DEFAULTS, away(15), 'claude-sonnet-5-5', now + 4 * MIN), 'unknown');
});

test('an automatic cache is priced the same after fifteen requests away', () => {
  const config = loadConfig({
    userFile: {
      models: {
        flash: { ...tiny, id: 'deepseek-v4-flash', cache: { mode: 'automatic', writeMultiplier: {}, ttlMs: {} } },
      },
      routes: { micro: { model: 'flash' } },
    },
  });
  const route = resolveRoute(config, 'micro');
  const state = { prefixTokens: 100_000, lastAt: now, requests: 1, ttl: '1h' };
  const bounds = (requests) =>
    native.inputBounds(
      config,
      route,
      120_000,
      { models: { [native.routeCacheKey(config, route, null)]: state }, effort: null, requests },
      now + MIN,
    );
  assert.deepEqual(bounds(16), bounds(2));
});
