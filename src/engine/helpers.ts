import { BUSINESS_SECTORS } from '../data/worldData';
import { SeededRng } from './rng';
import {
  ActiveVote,
  AlleyState,
  Character,
  GameState,
  House,
  MonthlyLedger,
  TalentTier,
  WizengamotBill,
} from './types';

export function getKnockturnOutlawBonus(knockturnPct: number): { maxOutlaws: number; discount: number; tierLabel: string } {
  if (knockturnPct >= 51) return { maxOutlaws: 120, discount: 0.35, tierLabel: '그림자 군주 (51%+)' };
  if (knockturnPct >= 31) return { maxOutlaws: 70, discount: 0.25, tierLabel: '암시장 거두 (31~50%)' };
  if (knockturnPct >= 16) return { maxOutlaws: 35, discount: 0.15, tierLabel: '어둠의 주주 (16~30%)' };
  if (knockturnPct >= 1) return { maxOutlaws: 15, discount: 0, tierLabel: '암시장 연줄 (1~15%)' };
  return { maxOutlaws: 5, discount: -0.5, tierLabel: '연줄 없음 (0% · 1.5배 할증)' };
}

/**
 * Fair DCF pricing (48~60 months future dividend payback) + hostile/control premium
 * so players can never cheaply snowball Alley shares in a few turns.
 */
export function calcAlleySharePrice(
  alley: AlleyState,
  buyerHouseId: string,
  amountPct: number,
  sellerHouseId: string
): number {
  const monthlyPerPct = alley.monthlyPool / 100;
  const basePaybackMonths = alley.id === 'diagon' ? 54 : 52;
  const buyerCurrent = alley.shares[buyerHouseId] ?? 0;

  let mult = 1.0;
  if (sellerHouseId !== 'neutral') {
    mult *= 1.45; // hostile / rival acquisition premium
  }
  if (buyerCurrent + amountPct >= 35) {
    mult *= 1.55; // anti-monopoly control premium
  }
  return Math.round(monthlyPerPct * basePaybackMonths * amountPct * mult);
}

export function getGringottsFeeRate(state: GameState, house: House): number {
  let rate = 0.015; // standard 1.5%
  if (house.goblinFavor >= 70) rate = 0.008;
  else if (house.goblinFavor <= 30) rate = 0.06;
  // Voldemort puppet regime adds +1%p across all houses while principal stays 100% safe
  if (state.ministry.incompetence >= 75) rate += 0.01;
  return rate;
}

export function getHouseCharacters(state: GameState, houseId: string, onlyAlive = true): Character[] {
  return Object.values(state.characters).filter(
    (c) => c.houseId === houseId && (!onlyAlive || c.isAlive)
  );
}

export function getHouseActiveAdults(state: GameState, houseId: string): Character[] {
  return getHouseCharacters(state, houseId, true).filter(
    (c) =>
      c.age >= 17 &&
      !c.inAzkaban &&
      !c.imprisonedByHouseId &&
      !c.traits.includes('disinherited')
  );
}

export function getHouseVassals(state: GameState, lordHouseId: string): House[] {
  return Object.values(state.houses).filter(
    (h) => !h.isDestroyed && h.vassalOfHouseId === lordHouseId
  );
}

export function getMaxGuardsForHouse(state: GameState, house: House): number {
  if (!house.isMajor) return 30;
  const vassals = getHouseVassals(state, house.id).length;
  const base = 60 + Math.floor(house.prestige * 0.6) + vassals * 15;
  return Math.min(180, base); // Hard realistic wizarding cap: 180 guards (+120 outlaws = 300 max)
}

export function getHouseTotalWealth(house: House): number {
  return house.manorCash + house.gringottsVault;
}

export function syncHouseCouncilAndPower(state: GameState, house: House): void {
  const activeAdults = getHouseActiveAdults(state, house.id).filter((c) => c.id !== house.headId);

  // Sort by role importance + stats to fill up to 5 Council seats (fewer if <5 available)
  const ranked = [...activeAdults].sort((a, b) => {
    const scoreA = (a.role !== 'none' ? 20 : 0) + a.stats.politics + a.stats.business + a.stats.duel;
    const scoreB = (b.role !== 'none' ? 20 : 0) + b.stats.politics + b.stats.business + b.stats.duel;
    return scoreB - scoreA;
  });
  house.councilIds = ranked.slice(0, 5).map((c) => c.id);

  // Regency check: if head is underage (<17), highest council member becomes regent & autocracy is locked <= 45%
  const head = state.characters[house.headId];
  if (head && head.age < 17) {
    house.regentId = house.councilIds[0];
    if (house.powerHead > 45) house.powerHead = 45;
  } else {
    house.regentId = undefined;
  }

  // Clamp and normalize tripartite 100% power bar
  const clampedHead = Math.max(10, Math.min(90, Math.round(house.powerHead)));
  const remaining = 100 - clampedHead;
  const councilWeight = house.councilIds.length > 0 ? Math.min(0.7, 0.35 + house.councilIds.length * 0.06) : 0;
  const powerCouncil = Math.round(remaining * councilWeight);
  const powerMembers = Math.max(0, remaining - powerCouncil);

  house.powerHead = clampedHead;
  house.powerCouncil = powerCouncil;
  house.powerMembers = powerMembers;
}

export function calculateHouseLedger(state: GameState, house: House): MonthlyLedger {
  const bills = state.wizengamot.bills;
  const activeBill = (id: string) => bills.some((b) => b.id === id && b.active);

  // 1. Business income
  let businessIncome = 0;
  if (!house.underground) {
    for (const biz of house.businesses) {
      if (biz.status !== 'active') {
        biz.monthlyProfit = 0;
        continue;
      }
      const def = BUSINESS_SECTORS[biz.sector];
      let base = def.baseProfit[biz.level - 1];
      const exec = biz.executiveId ? state.characters[biz.executiveId] : undefined;
      if (exec && exec.isAlive && !exec.inAzkaban && !exec.imprisonedByHouseId) {
        const statMult = 1 + (exec.stats.business - 8) * 0.04;
        base *= Math.max(0.75, statMult);
        if (exec.traits.includes('temporary_deputy')) base *= 0.8;
      } else {
        base *= 0.72; // vacant executive efficiency drop
      }

      // Market & seasonal multipliers
      base *= state.world.marketMultipliers[biz.sector] ?? 1.0;

      // House canon traits
      if (house.id === 'slughorn' && biz.sector === 'S3_POTIONS') base *= 1.2;
      if (house.id === 'longbottom' && biz.sector === 'S2_HERBOLOGY') base *= 1.25;

      // Bill effects
      if (biz.sector === 'S1_DRAGON' && activeBill('bill_dragon_control') && biz.level >= 2) base *= 1.35;
      if (biz.sector === 'S2_HERBOLOGY' && activeBill('bill_herb_tariff')) base *= 1.3;
      if (biz.sector === 'S3_POTIONS' && activeBill('bill_potion_patent')) base *= 1.25;
      if (biz.sector === 'S4_FLOO' && activeBill('bill_floo_monopoly')) base *= 1.3;
      if (biz.sector === 'S5_GOODS' && activeBill('bill_wartime_defense')) base *= 1.45;
      if ((biz.sector === 'S5_GOODS' || biz.sector === 'S2_HERBOLOGY') && biz.level >= 2 && activeBill('bill_hogwarts_tender')) {
        base *= 1.2;
      }

      // Legacy bonuses
      if (house.legacies.golden_guild >= 2) base *= 1.12;
      if (house.legacies.golden_guild >= 3 && biz.level >= 3) base *= 1.15;
      if (biz.patentedMonths > 0) base *= house.legacies.alchemy_lore >= 3 ? 1.35 : 1.2;

      // Treasury dept control bonus
      if ((state.ministry.departments.treasury.influenceByHouse[house.id] ?? 0) >= 65) base *= 1.15;

      biz.monthlyProfit = Math.round(base);
      businessIncome += biz.monthlyProfit;
    }
  }

  // 2. Alley dividends
  const diagonPct = state.alleys.diagon.shares[house.id] ?? 0;
  const knockturnPct = state.alleys.knockturn.shares[house.id] ?? 0;
  const diagonDiv = Math.round((state.alleys.diagon.monthlyPool * diagonPct) / 100);
  const knockturnDiv = Math.round((state.alleys.knockturn.monthlyPool * knockturnPct) / 100);
  const alleyDividend = diagonDiv + knockturnDiv;

  // 3. Vassal tribute (15% of vassal business+alley)
  const vassals = getHouseVassals(state, house.id);
  let vassalTribute = 0;
  for (const v of vassals) {
    vassalTribute += Math.round((v.recentLedger.businessIncome + v.recentLedger.alleyDividend) * 0.16);
  }
  const tributePaid = house.vassalOfHouseId ? Math.round((businessIncome + alleyDividend) * 0.16) : 0;

  // 4. Manor & family upkeep (House-Elves discount)
  const familyCount = getHouseCharacters(state, house.id, true).length;
  const elfDiscountPer = activeBill('bill_elf_welfare') ? 0.08 : house.elfTreatment === 'harsh' ? 0.15 : 0.12;
  const elfFactor = Math.max(0.55, 1 - house.houseElves * elfDiscountPer);
  const retainerSalary = getHouseCharacters(state, house.id, true)
    .filter((c) => c.isRetainer)
    .reduce((sum, c) => sum + c.salary, 0);
  const manorUpkeep = Math.round((300 + familyCount * 40 + house.prestige * 4) * elfFactor) + retainerSalary;

  // 5. Forces & Safe House upkeep
  const forcesUpkeep = house.guards * 25 + house.outlaws * 15 + house.safeHouses * 120;

  // 6. Gringotts Loan interest
  const loanInterest = house.loans.reduce((sum, l) => sum + Math.round(l.remaining * l.monthlyRate), 0);

  // 7. Wealth tax (Top 3 wealthiest houses pay 15% of gross income)
  let taxAndFees = tributePaid;
  if (activeBill('bill_wealth_tax')) {
    const top3Ids = Object.values(state.houses)
      .filter((h) => !h.isDestroyed)
      .sort((a, b) => getHouseTotalWealth(b) - getHouseTotalWealth(a))
      .slice(0, 3)
      .map((h) => h.id);
    if (top3Ids.includes(house.id)) {
      taxAndFees += Math.round((businessIncome + alleyDividend) * 0.15);
    }
  }

  // 8. Wolfsbane Potion upkeep for infected Werewolf family members
  const hasPotionsBiz = house.businesses.some((b) => b.sector === 'S3_POTIONS' && b.status === 'active');
  const wolfUnitCost = Math.round((hasPotionsBiz ? 60 : 180) * (house.legacies.alchemy_lore >= 2 ? 0.7 : 1.0));
  const infectedCount = getHouseCharacters(state, house.id, true).filter(
    (c) => c.traits.includes('werewolf') && !c.inAzkaban && !c.imprisonedByHouseId
  ).length;
  const wolfsbaneCost = house.wolfsbaneAuto ? infectedCount * wolfUnitCost : 0;

  const netChange =
    businessIncome +
    alleyDividend +
    vassalTribute -
    manorUpkeep -
    forcesUpkeep -
    loanInterest -
    taxAndFees -
    wolfsbaneCost;

  return {
    businessIncome,
    alleyDividend,
    vassalTribute,
    manorUpkeep,
    forcesUpkeep,
    loanInterest,
    taxAndFees,
    wolfsbaneCost,
    netChange,
  };
}

export function rollTalentTier(rng: SeededRng): TalentTier {
  const r = rng.next() * 100;
  if (r < 0.2) return 'S'; // 0.2% lotto tier
  if (r < 2.7) return 'A'; // 2.5% ultra rare
  if (r < 18.7) return 'B'; // 16% uncommon
  if (r < 76.7) return 'C'; // 58% standard
  if (r < 98.2) return 'D'; // 21.5% weak
  return 'Squib'; // 1.8%
}

export function rollStatsForTier(tier: TalentTier, rng: SeededRng) {
  const ranges: Record<TalentTier, [number, number]> = {
    S: [17, 20],
    A: [14, 17],
    B: [10, 14],
    C: [7, 11],
    D: [4, 8],
    Squib: [2, 6],
  };
  const [lo, hi] = ranges[tier];
  return {
    duel: tier === 'Squib' ? 1 : rng.int(lo, hi),
    politics: rng.int(lo, hi),
    business: rng.int(lo, hi),
    intrigue: rng.int(lo, hi),
    lore: tier === 'Squib' ? rng.int(3, 7) : rng.int(lo, hi),
  };
}

export function evaluateWizengamotVote(
  state: GameState,
  bill: WizengamotBill,
  isRepeal: boolean,
  playerChoice: 'yes' | 'no' | 'abstain' = 'yes',
  bribedSeats = 0
): ActiveVote {
  let yes = 0;
  let no = 0;
  let absent = 0;
  const voteReasons: ActiveVote['voteReasons'] = [];
  const playerHouse = state.houses[state.playerHouseId];

  for (const house of Object.values(state.houses)) {
    if (house.isDestroyed || house.seats <= 0) continue;
    const head = state.characters[house.headId];
    const headAbsent = !head || !head.isAlive || head.inAzkaban || Boolean(head.imprisonedByHouseId);

    const effectiveSeats =
      house.seats +
      (house.id === state.playerHouseId ? state.wizengamot.elderSeatSeatsHeldByPlayer : 0) +
      (house.legacies.wizengamot_blood >= 3 ? 2 : 0);

    if (headAbsent) {
      absent += effectiveSeats;
      voteReasons.push({
        houseName: house.name,
        seats: effectiveSeats,
        stance: 'absent',
        reason: head?.imprisonedByHouseId ? '가주 안전 가옥 억류로 부재(기권)' : '가주 수감/부재(기권)',
      });
      continue;
    }

    if (house.id === state.playerHouseId) {
      if (playerChoice === 'yes') yes += effectiveSeats;
      else if (playerChoice === 'no') no += effectiveSeats;
      else absent += effectiveSeats;
      voteReasons.push({
        houseName: `${house.name} (아군)`,
        seats: effectiveSeats,
        stance: playerChoice === 'abstain' ? 'absent' : playerChoice,
        reason: '플레이어 가주 결정',
      });
      continue;
    }

    // Vassal follows overlord!
    if (house.vassalOfHouseId === state.playerHouseId && playerChoice !== 'abstain') {
      if (playerChoice === 'yes') yes += effectiveSeats;
      else no += effectiveSeats;
      voteReasons.push({
        houseName: `${house.name} (가신)`,
        seats: effectiveSeats,
        stance: playerChoice,
        reason: '종주 가문 의결 추종',
      });
      continue;
    }

    // Strong Hook forces player stance
    if (playerHouse.hooks[house.id] === 'strong' && playerChoice !== 'abstain') {
      if (playerChoice === 'yes') yes += effectiveSeats;
      else no += effectiveSeats;
      voteReasons.push({
        houseName: house.name,
        seats: effectiveSeats,
        stance: playerChoice,
        reason: '강한 약점(Hook) 압박으로 동조',
      });
      continue;
    }

    let wantsBill = bill.proIdeologies.includes(house.ideology)
      ? true
      : bill.antiIdeologies.includes(house.ideology)
        ? false
        : (house.diplomacy[state.playerHouseId]?.score ?? 0) >= 25
          ? playerChoice === 'yes'
          : false;

    if (isRepeal) wantsBill = !wantsBill;
    if (wantsBill) {
      yes += effectiveSeats;
      voteReasons.push({
        houseName: house.name,
        seats: effectiveSeats,
        stance: 'yes',
        reason: isRepeal ? '기존 법안 폐지에 찬성' : `${house.ideology === 'pureblood' ? '순혈 보수' : house.ideology === 'reform' ? '개혁' : '실리'} 이해관계 일치`,
      });
    } else {
      no += effectiveSeats;
      voteReasons.push({
        houseName: house.name,
        seats: effectiveSeats,
        stance: 'no',
        reason: isRepeal ? '기존 법안 유지 선호' : '가문 사업·이념과 충돌',
      });
    }
  }

  // 10 Ministry ex-officio seats + 5 Elder seats
  const ministrySeats = 10;
  const ministryFavors =
    state.ministry.ministerFaction === 'player'
      ? playerChoice === 'yes'
      : state.ministry.incompetence >= 55
        ? bill.proIdeologies.includes('dark') || bill.proIdeologies.includes('pureblood')
        : bill.proIdeologies.includes('moderate');
  const minYes = (isRepeal ? !ministryFavors : ministryFavors) ? 7 : 3;
  yes += minYes;
  no += ministrySeats - minYes;

  const elderSeats = Math.max(0, 5 - state.wizengamot.elderSeatSeatsHeldByPlayer);
  const elderYes = playerHouse.standing >= 60 && playerChoice === 'yes' ? Math.ceil(elderSeats * 0.6) : Math.floor(elderSeats * 0.4);
  yes += elderYes;
  no += elderSeats - elderYes;

  // Apply bribed seats
  const shift = Math.min(bribedSeats, no);
  yes += shift;
  no -= shift;

  return {
    billId: bill.id,
    isRepeal,
    proposerHouseId: state.playerHouseId,
    playerChoice,
    bribedSeats,
    predictedYes: yes,
    predictedNo: no,
    absentSeats: absent,
    voteReasons,
  };
}

/**
 * Guarantees state invariants: Diagon & Knockturn Alley shares ALWAYS sum to 100%.
 */
export function enforceInvariants(state: GameState): void {
  for (const alley of [state.alleys.diagon, state.alleys.knockturn]) {
    let total = 0;
    for (const [k, v] of Object.entries(alley.shares)) {
      if (k === 'neutral') continue;
      const h = state.houses[k];
      if (!h || h.isDestroyed || v <= 0) {
        delete alley.shares[k];
      } else {
        const clean = Math.max(0, Math.min(100, Math.round(v)));
        alley.shares[k] = clean;
        total += clean;
      }
    }
    if (total > 100) {
      // Scale down proportionally if somehow over 100
      const excess = total - 100;
      const largest = Object.entries(alley.shares)
        .filter(([k]) => k !== 'neutral')
        .sort((a, b) => b[1] - a[1])[0];
      if (largest) alley.shares[largest[0]] = Math.max(0, largest[1] - excess);
      alley.shares['neutral'] = 0;
    } else {
      alley.shares['neutral'] = 100 - total;
    }
  }
}
