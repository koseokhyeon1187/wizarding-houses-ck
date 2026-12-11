import { describe, expect, it } from 'vitest';
import { createNewGameState } from '../data/worldData';
import {
  buyAlleyShare,
  gringottsTransfer,
  launchRaidOperation,
  switchHouseFaction,
} from './actions';
import { calcAlleySharePrice, rollTalentTier } from './helpers';
import { SeededRng } from './rng';
import { advanceOneMonth, advanceThreeMonths } from './simulation';

describe('Wizarding Houses CK Simulation Engine (Design Freeze v1.1)', () => {
  it('initializes 24 houses without Potter family and enforces 100% Alley share & Tripartite Power invariants', () => {
    const state = createNewGameState('malfoy', 'balanced', false, 12345);
    const houseIds = Object.keys(state.houses);
    expect(houseIds).toHaveLength(24);
    expect(houseIds).not.toContain('potter');

    const diagonTotal = Object.values(state.alleys.diagon.shares).reduce((a, b) => a + b, 0);
    const knockturnTotal = Object.values(state.alleys.knockturn.shares).reduce((a, b) => a + b, 0);
    expect(diagonTotal).toBe(100);
    expect(knockturnTotal).toBe(100);

    for (const h of Object.values(state.houses)) {
      expect(h.powerHead + h.powerCouncil + h.powerMembers).toBe(100);
    }
    // Exclusive Snape double-agent check
    const doubleAgents = Object.values(state.characters).filter((c) => c.traits.includes('snape_double_agent'));
    expect(doubleAgents.map((c) => c.id)).toEqual(['severus_snape']);
  });

  it('enforces fair DCF Alley pricing (48-60 months payback, cannot buy cheaply in a few turns)', () => {
    const state = createNewGameState('malfoy', 'balanced', false, 42);
    const priceFor5Pct = calcAlleySharePrice(state.alleys.diagon, 'malfoy', 5, 'neutral');
    const monthlyDivFor5Pct = (state.alleys.diagon.monthlyPool * 5) / 100;
    expect(priceFor5Pct / monthlyDivFor5Pct).toBeGreaterThanOrEqual(48);

    const after = buyAlleyShare(state, 'diagon', 'neutral', 1);
    expect(after.alleys.diagon.shares['malfoy']).toBe(19);
    const total = Object.values(after.alleys.diagon.shares).reduce((a, b) => a + b, 0);
    expect(total).toBe(100);
  });

  it('blocks radical faction switch unless Head influence > 50% (Autocracy), and drops Head power on forced flip', () => {
    const state = createNewGameState('weasley', 'balanced', false, 99);
    expect(state.houses.weasley.powerHead).toBeLessThanOrEqual(50);

    const blocked = switchHouseFaction(state, 'voldemort');
    expect(blocked.houses.weasley.faction).toBe('order');

    state.houses.weasley.powerHead = 62;
    const forced = switchHouseFaction(state, 'voldemort');
    expect(forced.houses.weasley.faction).toBe('voldemort');
    expect(forced.houses.weasley.powerHead).toBeLessThan(40);
  });

  it('protects Gringotts Vault 100% during raids and never freezes principal even when Goblin Favor <= 30', () => {
    const state = createNewGameState('malfoy', 'balanced', false, 77);
    const deposited = gringottsTransfer(state, 'deposit', 2000);
    expect(deposited.houses.malfoy.gringottsVault).toBe(14000);

    deposited.houses.malfoy.goblinFavor = 20; // hostile
    const withdrawn = gringottsTransfer(deposited, 'withdraw', 1000);
    expect(withdrawn.houses.malfoy.gringottsVault).toBe(13000); // still withdrawable at 6% fee, never frozen!

    const afterRaid = launchRaidOperation(deposited, 'weasley', 'manor', 'standard', false);
    expect(afterRaid.houses.weasley.gringottsVault).toBe(600); // Gringotts untouched!
  });

  it('maintains lotto-rare S-tier and rare A-tier talent gacha probabilities', () => {
    const rng = new SeededRng(2026);
    const counts = { S: 0, A: 0, B: 0, C: 0, D: 0, Squib: 0 };
    const N = 10000;
    for (let i = 0; i < N; i++) {
      counts[rollTalentTier(rng)] += 1;
    }
    expect(counts.S / N).toBeLessThan(0.008); // ~0.2%
    expect(counts.A / N).toBeLessThan(0.04); // ~2.5%
    expect(counts.B / N).toBeGreaterThan(0.12);
    expect(counts.C / N).toBeGreaterThan(0.5);
  });

  it('runs 24 monthly turns rapidly (< 30ms/turn), triggers Voldemort countdown, and Auto-Pauses on urgent events', () => {
    let state = createNewGameState('bones', 'balanced', false, 555);
    const t0 = performance.now();
    for (let i = 0; i < 24; i++) {
      state = advanceOneMonth(state);
    }
    const elapsed = performance.now() - t0;
    expect(elapsed / 24).toBeLessThan(30);
    expect(state.year).toBe(1993);
    expect(state.world.voldemortProgress).toBeGreaterThan(50);

    // Test 3-month skip with Auto-Pause when Semi-Annual Wizengamot session hits (month 12)
    state.month = 11;
    state.wizengamot.activeVote = undefined;
    const skipped = advanceThreeMonths(state);
    expect(skipped.monthsPassed).toBe(1);
    expect(skipped.state.wizengamot.activeVote).toBeDefined();
  });
});
