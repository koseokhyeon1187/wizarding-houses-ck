import { SeededRng } from './rng';
import { BattleReport, Character, EngagementRule, GameState, House } from './types';

export interface CombatInput {
  attackerHouse: House;
  defenderHouse: House;
  attackerSquad: Character[];
  defenderSquad: Character[];
  attackerGuards: number;
  attackerOutlaws: number;
  defenderGuards: number;
  defenderOutlaws: number;
  rule: EngagementRule;
  location: 'manor' | 'business' | 'alley' | 'field';
  useGiantBreach?: boolean;
  hasWerewolves?: boolean;
  hasDementors?: boolean;
  title: string;
}

export function calcWizardPower(ch: Character, house?: House): number {
  let base = ch.stats.duel * 6 + ch.stats.lore * 2;
  if (ch.tier === 'S') base += 120;
  else if (ch.tier === 'A') base += 35;
  else if (ch.tier === 'B') base += 10;

  if (ch.traits.includes('auror_veteran')) base += 18;
  if (ch.traits.includes('half_giant')) base += 15;
  if (ch.traits.includes('half_goblin')) base += 10;
  if (ch.traits.includes('werewolf')) base += 12;
  if (ch.injury === 'minor') base *= 0.8;
  if (ch.injury === 'severe') base *= 0.45;

  if (house) {
    const equipped = house.heirlooms.find((h) => h.location === 'equipped' && h.equippedByCharId === ch.id);
    if (equipped && equipped.bonusStat === 'duel') base += equipped.bonusValue * 10;
    if (house.legacies.wand_blood >= 1) base *= 1.15;
  }

  return Math.round(base);
}

function hasFamilySynergy(squad: Character[]): boolean {
  for (let i = 0; i < squad.length; i++) {
    for (let j = i + 1; j < squad.length; j++) {
      const a = squad[i];
      const b = squad[j];
      if (a.spouseId === b.id) return true;
      if (a.parentIds.length > 0 && a.parentIds.some((p) => b.parentIds.includes(p))) return true;
      if (a.parentIds.includes(b.id) || b.parentIds.includes(a.id)) return true;
    }
  }
  return false;
}

export function resolveBattle(state: GameState, input: CombatInput, rng: SeededRng): BattleReport {
  const {
    attackerHouse,
    defenderHouse,
    attackerSquad,
    defenderSquad,
    attackerGuards,
    attackerOutlaws,
    defenderGuards,
    defenderOutlaws,
    rule,
    location,
    useGiantBreach,
    hasWerewolves,
    hasDementors,
    title,
  } = input;

  const phases: string[] = [];
  const capturedNames: string[] = [];
  const injuredNames: string[] = [];
  const killedNames: string[] = [];

  // Phase 1: Ambush & Advantage
  const atkCommander = attackerSquad[0];
  const defCommander = defenderSquad[0];
  let atkAdv = (atkCommander ? atkCommander.stats.intrigue : 8) + rng.int(0, 10);
  let defAdv =
    (defCommander ? defCommander.stats.intrigue : 8) +
    (location === 'manor' ? 12 + defenderHouse.safeHouses * 2 : location === 'business' ? 6 : 0) +
    rng.int(0, 10);

  if (useGiantBreach && location === 'manor') {
    defAdv = Math.max(0, defAdv - 16);
    phases.push('Phase 1 (거인 공성 돌파): 북부 거인이 저택 외곽 결계와 방어선을 단숨에 분쇄했습니다!');
  } else {
    phases.push(
      `Phase 1 (기습 및 개전): ${attackerHouse.name} 우세도 ${atkAdv} vs ${defenderHouse.name} 방어 우세도 ${defAdv}`
    );
  }

  // Phase 2: Main Spell Exchange
  let atkNamedPower = attackerSquad.reduce((sum, c) => sum + calcWizardPower(c, attackerHouse), 0);
  let defNamedPower = defenderSquad.reduce((sum, c) => sum + calcWizardPower(c, defenderHouse), 0);

  if (hasFamilySynergy(attackerSquad)) {
    atkNamedPower = Math.round(atkNamedPower * 1.1);
    phases.push(`인연 협공 시너지: ${attackerHouse.name} 가족·형제 스쿼드가 협공(+10%)을 펼쳤습니다!`);
  }
  if (hasFamilySynergy(defenderSquad)) {
    defNamedPower = Math.round(defNamedPower * 1.1);
    phases.push(`인연 협공 시너지: ${defenderHouse.name} 수비 가족 스쿼드가 협공(+10%)으로 맞섰습니다!`);
  }

  const ruleMult = rule === 'unforgivable' ? 1.35 : rule === 'stun' ? 0.9 : 1.0;
  let atkRaw = (atkNamedPower + attackerGuards * 10 + attackerOutlaws * 5 + (useGiantBreach ? 50 : 0)) * ruleMult;
  let defRaw = defNamedPower + defenderGuards * 10 + defenderOutlaws * 5;

  // Dementor fear check (-20% unless Patronus trained or A/S elite present)
  if (hasDementors) {
    const defHasCounter =
      defenderHouse.patronusTrained ||
      defenderSquad.some((c) => c.tier === 'S' || c.tier === 'A' || c.traits.includes('auror_veteran'));
    if (!defHasCounter) {
      defRaw *= 0.8;
      phases.push('디멘터 공포 확산: 패트로누스 대응이 부족해 수비 측 사기와 전투력이 -20% 급락했습니다!');
    } else {
      phases.push('패트로누스 방어 성공: 정예 수호령과 훈련된 사병이 디멘터의 공포를 밀어냈습니다!');
    }
  }

  const attackerPower = Math.round(atkRaw * (1 + atkAdv / 50));
  const defenderPower = Math.round(defRaw * (1 + defAdv / 50));
  const winner: 'attacker' | 'defender' = attackerPower >= defenderPower ? 'attacker' : 'defender';

  const starAttacker = attackerSquad[0];
  const starDefender = defenderSquad[0];
  if (starAttacker) {
    phases.push(
      `Phase 2 (본교전): ${starAttacker.name}(${starAttacker.tier}급)이(가) ${
        rule === 'unforgivable' ? '[금지된 저주]' : '[주문 연사]'
      }로 전선을 압박했습니다. (공격 ${attackerPower} vs 수비 ${defenderPower})`
    );
  }
  if (starDefender) {
    phases.push(`${starDefender.name}(${starDefender.tier}급)이(가) 방어 주문으로 맞대응했습니다.`);
  }

  // Guard & outlaw casualties (realistic small Harry Potter scale!)
  const ratio = Math.min(2.2, Math.max(0.45, attackerPower / Math.max(1, defenderPower)));
  const atkGuardLoss = Math.min(attackerGuards, Math.max(0, Math.round((winner === 'attacker' ? 1 : 3) / Math.sqrt(ratio))));
  const defGuardLoss = Math.min(defenderGuards, Math.max(0, Math.round((winner === 'defender' ? 1 : 3) * Math.sqrt(ratio))));
  const atkOutlawLoss = Math.min(attackerOutlaws, Math.round(attackerOutlaws * (winner === 'attacker' ? 0.15 : 0.4)));
  const defOutlawLoss = Math.min(defenderOutlaws, Math.round(defenderOutlaws * (winner === 'defender' ? 0.15 : 0.4)));

  attackerHouse.guards = Math.max(0, attackerHouse.guards - atkGuardLoss);
  attackerHouse.outlaws = Math.max(0, attackerHouse.outlaws - atkOutlawLoss);
  defenderHouse.guards = Math.max(0, defenderHouse.guards - defGuardLoss);
  defenderHouse.outlaws = Math.max(0, defenderHouse.outlaws - defOutlawLoss);

  if (atkOutlawLoss > 0 || defOutlawLoss > 0) {
    phases.push(`불법 용병 피해·이탈: 공격 측 -${atkOutlawLoss}명, 수비 측 -${defOutlawLoss}명 (사병 손실 ${atkGuardLoss} vs ${defGuardLoss})`);
  }

  // Phase 3: Anti-Apparition Capture vs House-Elf Emergency Escape + Injuries/Werewolf infection
  const loserHouse = winner === 'attacker' ? defenderHouse : attackerHouse;
  const winnerHouse = winner === 'attacker' ? attackerHouse : defenderHouse;
  const loserSquad = winner === 'attacker' ? defenderSquad : attackerSquad;
  const winnerSquad = winner === 'attacker' ? attackerSquad : defenderSquad;

  const hasWardBreaker = winnerSquad.some((c) => c.traits.includes('ward_breaker') || c.stats.lore >= 13);
  const captureChanceBase =
    (rule === 'stun' ? 0.35 : 0.2) + (hasWardBreaker ? 0.15 : 0) + (winnerHouse.legacies.wand_blood >= 3 ? 0.2 : 0);
  const lethalMult = state.difficulty === 'story' ? 0.4 : state.difficulty === 'hardcore' ? 1.35 : 1.0;
  const injuryResist = loserHouse.legacies.wand_blood >= 2 ? 0.7 : 1.0;

  let elfUsedThisBattle = false;
  for (const ch of loserSquad) {
    if (!ch.isAlive) continue;
    const roll = rng.next();
    if (roll < 0.06 * lethalMult * injuryResist && rule === 'unforgivable' && ch.tier !== 'S') {
      // House-elf single-person emergency escape for Head/Heir
      if (
        !elfUsedThisBattle &&
        loserHouse.houseElves > 0 &&
        loserHouse.elfEscapeCooldown === 0 &&
        (ch.id === loserHouse.headId || ch.id === loserHouse.heirId)
      ) {
        elfUsedThisBattle = true;
        loserHouse.elfEscapeCooldown = 24;
        ch.injury = 'severe';
        ch.injuryMonths = 6;
        injuredNames.push(ch.name);
        phases.push(`Phase 3 (집요정 긴급 탈출!): 가문 집요정이 반순간이동 결계를 무시하고 ${ch.name}을(를) 사지에서 빼냈습니다! (24개월 쿨다운)`);
      } else {
        ch.isAlive = false;
        ch.health = 'dead';
        killedNames.push(ch.name);
        phases.push(`비보: ${ch.name}이(가) 금지된 저주에 맞아 전사했습니다!`);
      }
    } else if (roll < 0.28 * injuryResist) {
      const severe = rng.chance(0.45);
      ch.injury = severe ? 'severe' : 'minor';
      ch.injuryMonths = severe ? 6 : 2;
      injuredNames.push(ch.name);
      // Werewolf infection ONLY on severe injury against Greyback/werewolves (6% cap)
      if (severe && hasWerewolves && !ch.traits.includes('werewolf') && rng.chance(0.065)) {
        ch.traits.push('werewolf');
        phases.push(`불길한 상처: ${ch.name}이(가) 늑대인간에게 물려 [늑대인간](비밀 상태)에 감염되었습니다!`);
      }
    } else if (rng.chance(captureChanceBase) && ch.tier !== 'S') {
      if (
        !elfUsedThisBattle &&
        loserHouse.houseElves > 0 &&
        loserHouse.elfEscapeCooldown === 0 &&
        (ch.id === loserHouse.headId || ch.id === loserHouse.heirId)
      ) {
        elfUsedThisBattle = true;
        loserHouse.elfEscapeCooldown = 24;
        phases.push(`Phase 3 (집요정 탈출): 집요정이 반순간이동 결계를 뚫고 ${ch.name}의 생포를 저지했습니다!`);
      } else if (winnerHouse.safeHouses > 0) {
        ch.imprisonedByHouseId = winnerHouse.id;
        ch.imprisonedMonths = 0;
        capturedNames.push(ch.name);
        phases.push(`Phase 3 (순간이동 차단·생포!): ${ch.name}이(가) 탈출에 실패해 ${winnerHouse.name}의 안전 가옥에 수감되었습니다!`);
      }
    }
  }

  if (capturedNames.length === 0) {
    phases.push(`Phase 3 (순간이동 후퇴): 패배한 ${loserHouse.name} 잔여 인원이 순간이동으로 전장을 이탈했습니다.`);
  }

  // Loot manor cash ONLY (Gringotts Vault is 100% immune!)
  let lootGold = 0;
  if (winner === 'attacker' && location === 'manor') {
    const pct = 0.2 + rng.next() * 0.15;
    lootGold = Math.round(defenderHouse.manorCash * pct);
    defenderHouse.manorCash = Math.max(0, defenderHouse.manorCash - lootGold);
    attackerHouse.manorCash += lootGold;
    phases.push(`저택 약탈: 저택 현금 ${lootGold.toLocaleString()}G 탈취 (그린고트 금고 자금은 100% 안전)`);
  }

  // Heat & Head personal command bonus
  const honorDuelActive = state.wizengamot.bills.some((b) => b.id === 'bill_honor_duel' && b.active);
  const heatBase = rule === 'unforgivable' ? 22 : rule === 'stun' ? 6 : 12;
  const heatGained = Math.round(heatBase * (honorDuelActive ? 0.5 : 1.0));
  attackerHouse.heat = Math.min(100, attackerHouse.heat + heatGained);

  const isRival = attackerHouse.diplomacy[defenderHouse.id]?.state === 'rival' || attackerHouse.diplomacy[defenderHouse.id]?.state === 'blood_feud';
  const prestigeGain = Math.round((honorDuelActive ? 12 : 8) * (isRival ? 2 : 1));
  winnerHouse.prestige = Math.min(100, winnerHouse.prestige + prestigeGain);
  winnerHouse.renown += prestigeGain * 2;
  loserHouse.prestige = Math.max(0, loserHouse.prestige - 6);

  // Head personal command bonus
  if (winner === 'attacker' && attackerSquad.some((c) => c.id === attackerHouse.headId)) {
    attackerHouse.powerHead = Math.min(90, attackerHouse.powerHead + 6);
    phases.push(`가주 친정 승리: ${attackerHouse.name} 가주 영향력 +6% 상승!`);
  } else if (winner === 'defender' && defenderSquad.some((c) => c.id === defenderHouse.headId)) {
    defenderHouse.powerHead = Math.min(90, defenderHouse.powerHead + 6);
    phases.push(`가주 친정 방어: ${defenderHouse.name} 가주 영향력 +6% 상승!`);
  }

  // Raid cooldown (6mo normal, 4mo if incompetence >= 25)
  const rel = attackerHouse.diplomacy[defenderHouse.id];
  const rev = defenderHouse.diplomacy[attackerHouse.id];
  const cd = state.ministry.incompetence >= 25 ? 4 : 6;
  if (rel) {
    rel.raidCooldownMonths = cd;
    rel.score = Math.max(-100, rel.score - 25);
    if (killedNames.length > 0 || rel.score <= -70) rel.state = 'blood_feud';
    else if (rel.state !== 'blood_feud') rel.state = 'rival';
  }
  if (rev) {
    rev.raidCooldownMonths = cd;
    rev.score = Math.max(-100, rev.score - 25);
    if (killedNames.length > 0 || rev.score <= -70) rev.state = 'blood_feud';
    else if (rev.state !== 'blood_feud') rev.state = 'rival';
  }

  return {
    id: `battle_${state.turn}_${rng.int(1000, 9999)}`,
    turn: state.turn,
    title,
    attackerName: attackerHouse.name,
    defenderName: defenderHouse.name,
    attackerPower,
    defenderPower,
    winner,
    phases,
    capturedNames,
    injuredNames,
    killedNames,
    lootGold,
    heatGained,
  };
}
