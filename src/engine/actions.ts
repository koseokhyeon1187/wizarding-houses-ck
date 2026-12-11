import { BUSINESS_SECTORS, FOREIGN_MINISTRIES, LEGACY_TRACKS, SCHEMA_VERSION } from '../data/worldData';
import { resolveBattle } from './combat';
import {
  calcAlleySharePrice,
  calculateHouseLedger,
  enforceInvariants,
  evaluateWizengamotVote,
  getGringottsFeeRate,
  getHouseActiveAdults,
  getHouseTotalWealth,
  getHouseVassals,
  getKnockturnOutlawBonus,
  getMaxGuardsForHouse,
  rollStatsForTier,
  rollTalentTier,
  syncHouseCouncilAndPower,
} from './helpers';
import { hashTurnSeed, SeededRng } from './rng';
import {
  BusinessSectorId,
  Character,
  EngagementRule,
  FactionId,
  ForeignMinistryId,
  GameState,
  LegacyTrackId,
  MinistryDeptId,
  RoleType,
  SuccessionLaw,
} from './types';

function clone(s: GameState): GameState {
  const next: GameState = JSON.parse(JSON.stringify(s));
  next.lastToast = undefined;
  return next;
}

function toast(s: GameState, msg: string): GameState {
  s.lastToast = msg;
  return s;
}

function addNews(s: GameState, headline: string, summary: string, type: GameState['news'][0]['type']) {
  const item = {
    id: `news_act_${s.turn}_${s.chronicle.length + 1}`,
    turn: s.turn,
    year: s.year,
    month: s.month,
    headline,
    summary,
    type,
  };
  s.news = [item, ...s.news].slice(0, 12);
  s.chronicle = [item, ...s.chronicle].slice(0, 200);
}

// ============================================================
// 1. HOUSE TAB ACTIONS (Autocracy, Roles, Family, Elves, Legacies)
// ============================================================

export function assignCharacterRole(
  prev: GameState,
  charId: string,
  role: RoleType,
  targetId?: string
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const ch = s.characters[charId];
  if (!ch || !ch.isAlive || ch.houseId !== p.id || ch.age < 17) return toast(s, '임명할 수 없는 인물입니다.');
  if (ch.id === p.headId && role !== 'none') return toast(s, '가주 본인은 대국을 총괄하며 실무 직책을 겸직할 수 없습니다.');
  if (ch.inAzkaban || ch.imprisonedByHouseId) return toast(s, '수감 중인 인물은 임명할 수 없습니다.');
  if (ch.traits.includes('werewolf_exposed') && s.wizengamot.bills.some((b) => b.id === 'bill_werewolf_reg' && b.active)) {
    return toast(s, '늑대인간 규제법으로 폭로된 늑대인간은 공직/직책에 임명할 수 없습니다.');
  }

  // Sudden vacancy cooldown waiver if previous holder is dead/imprisoned/missing
  const prevTargetVacated = (() => {
    if (role === 'business_exec' && targetId) {
      const biz = p.businesses.find((b) => b.id === targetId);
      const old = biz?.executiveId ? s.characters[biz.executiveId] : undefined;
      return !old || !old.isAlive || old.inAzkaban || Boolean(old.imprisonedByHouseId);
    }
    if (role === 'combat_marshal') {
      const old = p.combatMarshalId ? s.characters[p.combatMarshalId] : undefined;
      return !old || !old.isAlive || old.inAzkaban || Boolean(old.imprisonedByHouseId);
    }
    return false;
  })();

  if (ch.roleCooldown > 0 && !prevTargetVacated) {
    return toast(s, `인수인계 쿨다운(${ch.roleCooldown}개월)이 남아 있습니다.`);
  }

  // Clear previous assignment of this character (1-office-per-character rule)
  if (ch.role === 'business_exec' && ch.roleTargetId) {
    const oldBiz = p.businesses.find((b) => b.id === ch.roleTargetId);
    if (oldBiz && oldBiz.executiveId === ch.id) oldBiz.executiveId = undefined;
  }
  if (ch.role === 'ministry_envoy' && ch.roleTargetId) {
    const oldDept = s.ministry.departments[ch.roleTargetId as MinistryDeptId];
    if (oldDept && oldDept.playerEnvoyId === ch.id) oldDept.playerEnvoyId = undefined;
  }
  if (p.combatMarshalId === ch.id) p.combatMarshalId = undefined;
  if (p.spymasterId === ch.id) p.spymasterId = undefined;

  // Clear target's old holder
  if (role === 'business_exec' && targetId) {
    const biz = p.businesses.find((b) => b.id === targetId);
    if (biz) {
      if (biz.executiveId && s.characters[biz.executiveId]) {
        s.characters[biz.executiveId].role = 'none';
        s.characters[biz.executiveId].roleTargetId = undefined;
      }
      biz.executiveId = ch.id;
    }
  } else if (role === 'combat_marshal') {
    if (p.combatMarshalId && s.characters[p.combatMarshalId]) {
      s.characters[p.combatMarshalId].role = 'none';
    }
    p.combatMarshalId = ch.id;
  } else if (role === 'political_spymaster') {
    if (p.spymasterId && s.characters[p.spymasterId]) {
      s.characters[p.spymasterId].role = 'none';
    }
    p.spymasterId = ch.id;
  } else if (role === 'ministry_envoy' && targetId) {
    const dept = s.ministry.departments[targetId as MinistryDeptId];
    if (dept) {
      if (dept.playerEnvoyId && s.characters[dept.playerEnvoyId]) {
        s.characters[dept.playerEnvoyId].role = 'none';
        s.characters[dept.playerEnvoyId].roleTargetId = undefined;
      }
      dept.playerEnvoyId = ch.id;
      if (ch.ministryRank === 0) ch.ministryRank = 1;
    }
  }

  ch.role = role;
  ch.roleTargetId = targetId;
  ch.roleCooldown = 3;
  ch.loyalty = Math.min(100, ch.loyalty + 8);
  ch.loyaltyReasons = [...ch.loyaltyReasons.slice(-4), { label: '핵심 직책 위임', delta: 8 }];
  syncHouseCouncilAndPower(s, p);
  return toast(s, `${ch.name}을(를) 새 직책에 임명했습니다. (1인 1직책 · 3개월 인수인계)`);
}

export function hireTemporaryDeputy(prev: GameState, targetBizId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const biz = p.businesses.find((b) => b.id === targetBizId);
  if (!biz) return s;
  if (p.manorCash < 300) return toast(s, '임시 가신 대리인 계약금(300G)이 부족합니다.');
  p.manorCash -= 300;
  const id = `deputy_${s.turn}_${Math.floor(Math.random() * 999)}`;
  s.characters[id] = {
    id,
    name: '임시 가신 대리인',
    enName: 'Temporary Steward',
    houseId: p.id,
    gender: 'M',
    birthYear: s.year - 35,
    age: 35,
    tier: 'C',
    stats: { duel: 6, politics: 7, business: 8, intrigue: 6, lore: 7 },
    role: 'business_exec',
    roleTargetId: biz.id,
    roleCooldown: 0,
    loyalty: 75,
    loyaltyReasons: [{ label: '임시 고용 계약', delta: 75 }],
    health: 'healthy',
    injury: 'none',
    injuryMonths: 0,
    imprisonedMonths: 0,
    inAzkaban: false,
    traits: ['temporary_deputy'],
    isCanon: false,
    isHeadCandidate: false,
    parentIds: [],
    childrenCount: 0,
    birthCooldown: 0,
    isAlive: true,
    recruitStep: 0,
    recruitCooldown: 0,
    ideology: p.ideology,
    merit: 0,
    ministryRank: 0,
    salary: 90,
    isRetainer: true,
  };
  biz.executiveId = id;
  return toast(s, `${biz.name}에 임시 가신 대리인(효율 -20%)을 긴급 배치했습니다.`);
}

export function switchHouseFaction(prev: GameState, targetFaction: FactionId): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.faction === targetFaction) return toast(s, '이미 해당 진영 노선입니다.');

  const isRadicalFlip =
    (p.ideology === 'reform' && (targetFaction === 'voldemort' || targetFaction === 'grindelwald')) ||
    (p.ideology === 'dark' && targetFaction === 'order');

  if (isRadicalFlip) {
    if (p.regentId) return toast(s, '미성년 가주 섭정 기간 중에는 가주 독재 강행이 봉인되어 있습니다!');
    if (p.powerHead <= 50) {
      return toast(s, '가문 전통에 반하는 진영 전향은 원로원·가문원 전원 반대! 가주 영향력 51% 이상(독재)에서만 강행 가능합니다.');
    }
    p.powerHead = Math.max(15, p.powerHead - 28);
    for (const ch of getHouseActiveAdults(s, p.id)) {
      if (ch.id === p.headId) continue;
      ch.loyalty = Math.max(-100, ch.loyalty - 30);
      ch.loyaltyReasons = [...ch.loyaltyReasons.slice(-4), { label: '독재 전향 강행 반발', delta: -30 }];
    }
    addNews(
      s,
      `[충격 전향] ${p.name}, 가주 독재로 ${targetFaction === 'voldemort' ? '볼드모트' : targetFaction === 'order' ? '불사조 기사단' : '그린델왈드'} 측 전격 가담!`,
      '가문 원로원과 가족들이 극렬 반발하며 가주 영향력이 -28% 급락했습니다!',
      'breaking'
    );
  } else {
    p.powerHead = Math.max(20, p.powerHead - 8);
  }

  // Leaving Voldemort triggers Post-War/Defection Wizengamot Tribunal if Dark Mark present!
  const head = s.characters[p.headId];
  if (p.faction === 'voldemort' && targetFaction !== 'voldemort' && head?.traits.includes('dark_mark')) {
    s.inbox.unshift({
      id: `tribunal_${s.turn}`,
      turn: s.turn,
      category: 'tribunal',
      urgent: true,
      title: '[위즌가모트 전후/이탈 청문회] 어둠의 표식 변론 결재',
      body: '볼드모트 진영에서 이탈했으나 [어둠의 표식] 낙인이 남아 있습니다. 원작 말포이처럼 막대한 배상금과 "임페리우스 피해자였다" 변론으로 아즈카반 수감을 피하십시오.',
      options: [
        { id: 'tribunal_bribe', label: '배상금 4,000G + 임페리우스 피해자 변론 (면죄)', preview: '현금 -4,000G · 아즈카반 회피 · 여론 -8', tone: 'gold' },
        { id: 'tribunal_resist', label: '변론 거부 (강경 버티기)', preview: 'Heat +30 · 위신 -15 · 오러 감시 폭증', tone: 'crimson' },
      ],
    });
  }

  if (targetFaction === 'voldemort' && head && !head.traits.includes('dark_mark')) {
    head.traits.push('dark_mark');
  }

  p.faction = targetFaction;
  syncHouseCouncilAndPower(s, p);
  return toast(s, `가문 진영을 [${targetFaction.toUpperCase()}] 노선으로 변경했습니다.`);
}

export function holdHouseFeast(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.feastCooldown > 0) return toast(s, `연회는 ${p.feastCooldown}개월 후에 다시 열 수 있습니다.`);
  if (p.manorCash < 800) return toast(s, '가문 연회 비용(800G)이 부족합니다.');
  p.manorCash -= 800;
  p.feastCooldown = 12;
  p.powerHead = Math.min(90, p.powerHead + 5);
  for (const ch of getHouseActiveAdults(s, p.id)) {
    ch.loyalty = Math.min(100, ch.loyalty + 10);
    ch.loyaltyReasons = [...ch.loyaltyReasons.slice(-4), { label: '가문 연회 개최', delta: 10 }];
  }
  syncHouseCouncilAndPower(s, p);
  return toast(s, '성대한 가문 연회를 개최했습니다! (가문 전체 충성 +10 · 가주 영향력 +5%)');
}

export function grantAllowance(prev: GameState, charId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const ch = s.characters[charId];
  if (!ch || ch.houseId !== p.id) return s;
  if (p.manorCash < 300) return toast(s, '용돈 하사 자금(300G)이 부족합니다.');
  p.manorCash -= 300;
  ch.loyalty = Math.min(100, ch.loyalty + 12);
  ch.loyaltyReasons = [...ch.loyaltyReasons.slice(-4), { label: '가주 용돈 하사', delta: 12 }];
  p.powerHead = Math.min(90, p.powerHead + 2);
  syncHouseCouncilAndPower(s, p);
  return toast(s, `${ch.name}에게 300G를 하사했습니다. (충성 +12 · 가주 영향력 +2%)`);
}

export function disinheritCharacter(prev: GameState, charId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const ch = s.characters[charId];
  if (!ch || ch.houseId !== p.id || ch.id === p.headId) return toast(s, '제명할 수 없는 인물입니다.');
  if (!ch.traits.includes('disinherited')) ch.traits.push('disinherited');
  ch.role = 'none';
  ch.roleTargetId = undefined;
  if (p.heirId === ch.id) p.heirId = undefined;
  p.standing = Math.min(100, p.standing + 4);
  p.powerHead = Math.min(90, p.powerHead + 4);
  for (const other of getHouseActiveAdults(s, p.id)) {
    if (other.id !== p.headId) {
      other.loyalty = Math.max(-100, other.loyalty - 8);
      other.loyaltyReasons = [...other.loyaltyReasons.slice(-4), { label: '태피스트리 제명 충격', delta: -8 }];
    }
  }
  syncHouseCouncilAndPower(s, p);
  addNews(s, `[태피스트리 소각] ${p.name}, ${ch.name} 가문 제명 단행`, '승계권이 박탈되고 가문 계보에서 이름이 불태워졌습니다.', 'dynasty');
  return toast(s, `${ch.name}을(를) 가문 태피스트리에서 제명했습니다.`);
}

export function adoptDistantHeir(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.prestige < 20 || p.manorCash < 1200) return toast(s, '원거리 방계/외손 입양에는 위신 20과 1,200G가 필요합니다.');
  p.prestige -= 20;
  p.manorCash -= 1200;
  const rng = new SeededRng(hashTurnSeed(s.turnSeed, s.turn + 77));
  const tier = rollTalentTier(rng);
  const id = `adopted_${p.id}_${s.turn}`;
  const surname = p.name.replace(' 가문', '');
  s.characters[id] = {
    id,
    name: `세드릭 ${surname} (입양 방계)`,
    enName: `Cedric ${p.enName.replace('House ', '')}`,
    houseId: p.id,
    gender: 'M',
    birthYear: s.year - 18,
    age: 18,
    tier,
    stats: rollStatsForTier(tier, rng),
    role: 'none',
    roleCooldown: 0,
    loyalty: 85,
    loyaltyReasons: [{ label: '가문 성씨 계승 입양', delta: 85 }],
    health: 'healthy',
    injury: 'none',
    injuryMonths: 0,
    imprisonedMonths: 0,
    inAzkaban: false,
    traits: [],
    isCanon: false,
    isHeadCandidate: true,
    parentIds: [],
    childrenCount: 0,
    birthCooldown: 0,
    isAlive: true,
    recruitStep: 0,
    recruitCooldown: 0,
    ideology: p.ideology,
    merit: 0,
    ministryRank: 0,
    salary: 0,
  };
  p.heirId = id;
  syncHouseCouncilAndPower(s, p);
  return toast(s, `방계 후계자(${tier}급)를 입양하여 혈통 단절 위기를 해소했습니다!`);
}

export function setSuccessionLaw(prev: GameState, law: SuccessionLaw): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.successionLaw === law) return s;
  if (p.prestige < 15) return toast(s, '승계법 변경에는 위신 15가 필요합니다.');
  p.prestige -= 15;
  p.successionLaw = law;
  return toast(s, `승계법을 [${law === 'primogeniture' ? '장자 상속' : law === 'partition' ? '분할 상속' : '가주 지명'}]으로 변경했습니다.`);
}

export function designateHeir(prev: GameState, charId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.successionLaw !== 'designation') return toast(s, '가주 지명 승계법일 때만 후계자를 직접 지명할 수 있습니다.');
  const ch = s.characters[charId];
  if (!ch || ch.houseId !== p.id || ch.id === p.headId || ch.isRetainer) return s;
  p.heirId = ch.id;
  return toast(s, `${ch.name}을(를) 공식 후계자로 지명했습니다.`);
}

export function toggleElfTreatment(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  p.elfTreatment = p.elfTreatment === 'harsh' ? 'respectful' : 'harsh';
  return toast(s, `집요정 대우를 [${p.elfTreatment === 'harsh' ? '가혹 (효율↑ · 배신 위험)' : '존중 (충성 안정)'}]으로 변경했습니다.`);
}

export function toggleWolfsbaneAuto(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  p.wolfsbaneAuto = !p.wolfsbaneAuto;
  return toast(s, `울프스베인 마법약 자동 공급: ${p.wolfsbaneAuto ? 'ON' : 'OFF'}`);
}

export function investigateImperius(prev: GameState, charId: string, action: 'cure' | 'counterintel'): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const ch = s.characters[charId];
  if (!ch || !ch.traits.includes('imperiused')) return toast(s, '임페리우스 세뇌 징후가 없습니다.');
  if (action === 'cure') {
    if (p.manorCash < 600) return toast(s, '성 뭉고 치료비(600G)가 부족합니다.');
    p.manorCash -= 600;
    ch.traits = ch.traits.filter((t) => t !== 'imperiused' && t !== 'imperius_suspected');
    ch.injury = 'minor';
    ch.injuryMonths = 3;
    return toast(s, `${ch.name}의 임페리우스 저주를 성 뭉고에서 해제했습니다! (3개월 요양)`);
  }
  ch.traits = ch.traits.filter((t) => t !== 'imperius_suspected');
  s.world.voldemortProgress = Math.max(0, s.world.voldemortProgress - 10);
  p.prestige = Math.min(100, p.prestige + 6);
  return toast(s, `역정보 공작 성공! 볼드모트 측 공작을 교란했습니다.`);
}

export function healAtStMungos(prev: GameState, charId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const ch = s.characters[charId];
  if (!ch || ch.injury === 'none') return toast(s, '치료가 필요한 부상이 없습니다.');
  const cost = Math.round(600 * (p.legacies.alchemy_lore >= 2 ? 0.7 : 1.0));
  if (p.manorCash < cost) return toast(s, `성 뭉고 특실 치료비(${cost}G)가 부족합니다.`);
  p.manorCash -= cost;
  ch.injuryMonths = Math.max(1, Math.floor(ch.injuryMonths / 2));
  if (ch.injury === 'severe') ch.injury = 'minor';
  return toast(s, `${ch.name}에게 성 뭉고 특실 치료를 지원했습니다. (회복 기간 단축 · 영구 후유증 방지)`);
}

export function unlockLegacy(prev: GameState, trackId: LegacyTrackId): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const level = p.legacies[trackId];
  if (level >= 3) return toast(s, '이미 마스터리(3단계)를 달성한 유산입니다.');
  const cost = LEGACY_TRACKS[trackId].costs[level];
  if (p.renown < cost) return toast(s, `가문 명성(${cost})이 부족합니다. (현재 ${p.renown})`);
  p.renown -= cost;
  p.legacies[trackId] = level + 1;
  return toast(s, `[가문 유산] ${LEGACY_TRACKS[trackId].name} ${level + 1}단계 해금!`);
}

// ============================================================
// 2. BUSINESS, ALLEYS & GRINGOTTS BANK ACTIONS
// ============================================================

export function openNewBusiness(prev: GameState, sector: BusinessSectorId): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const maxBiz = p.prestige >= 85 ? 4 : p.prestige >= 70 ? 3 : 2;
  if (p.businesses.length >= maxBiz) return toast(s, `현재 가문 위신 기준 사업 본부 상한(${maxBiz}개)에 도달했습니다.`);
  if (p.businesses.some((b) => b.sector === sector)) return toast(s, '이미 해당 부문 사업 본부를 운영 중입니다.');
  const def = BUSINESS_SECTORS[sector];
  if (def.needsPermit) {
    const deptId: MinistryDeptId = sector === 'S1_DRAGON' ? 'drcmc' : 'transport';
    if ((s.ministry.departments[deptId].influenceByHouse[p.id] ?? 0) < 35) {
      return toast(s, `${def.shortName} 개설에는 ${s.ministry.departments[deptId].shortName} 영향력 35% 이상 인허가가 필요합니다.`);
    }
  }
  const cost = Math.round(def.upgradeCost[0] * (p.legacies.golden_guild >= 1 ? 0.85 : 1.0));
  if (p.manorCash < cost) return toast(s, `개설 자금(${cost.toLocaleString()}G)이 부족합니다.`);
  p.manorCash -= cost;
  p.businesses.push({
    id: `${p.id}_biz_${s.turn}_${p.businesses.length + 1}`,
    sector,
    name: `${p.name.replace(' 가문', '')} ${def.shortName} 본부`,
    level: 1,
    expansionMode: 'balanced',
    growthProgress: 0,
    status: 'active',
    damagedMonths: 0,
    monthlyProfit: def.baseProfit[0],
    patentedMonths: 0,
  });
  return toast(s, `${def.name} Lv.1 본부를 신설했습니다! 경영인을 임명하십시오.`);
}

export function upgradeBusiness(prev: GameState, bizId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const biz = p.businesses.find((b) => b.id === bizId);
  if (!biz || biz.level >= 4) return toast(s, '최고 단계(Lv.4)이거나 찾을 수 없는 사업입니다.');
  if (biz.growthProgress < 100) return toast(s, `경영인의 자율 확장 진행도가 100%가 되어야 승급 결재가 가능합니다. (현재 ${biz.growthProgress}%)`);
  const def = BUSINESS_SECTORS[biz.sector];
  const disc = (p.legacies.golden_guild >= 1 ? 0.85 : 1.0) * ((s.ministry.departments.treasury.influenceByHouse[p.id] ?? 0) >= 65 ? 0.85 : 1.0);
  const cost = Math.round(def.upgradeCost[biz.level as 1 | 2 | 3] * disc);
  if (p.manorCash < cost) return toast(s, `승급 투자금(${cost.toLocaleString()}G)이 부족합니다.`);
  p.manorCash -= cost;
  biz.level = (biz.level + 1) as 1 | 2 | 3 | 4;
  biz.growthProgress = 0;
  if (biz.level === 3) biz.patentedMonths = 36;
  p.renown += 25;
  return toast(s, `${biz.name}이(가) Lv.${biz.level}로 승급했습니다!`);
}

export function setBusinessDirective(
  prev: GameState,
  bizId: string,
  mode: 'conservative' | 'balanced' | 'aggressive',
  injectFund = false
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const biz = p.businesses.find((b) => b.id === bizId);
  if (!biz) return s;
  biz.expansionMode = mode;
  if (injectFund) {
    if (p.manorCash < 1000) return toast(s, '추가 투자 자금(1,000G)이 부족합니다.');
    p.manorCash -= 1000;
    biz.growthProgress = Math.min(100, biz.growthProgress + 28);
    return toast(s, `${biz.name}에 1,000G 증자 완료! (성장 진행도 ${biz.growthProgress}%)`);
  }
  return toast(s, `${biz.name} 경영 방향을 [${mode === 'aggressive' ? '공격 확장' : mode === 'balanced' ? '균형 성장' : '안정 배당'}]으로 지시했습니다.`);
}

export function buyAlleyShare(
  prev: GameState,
  alleyId: 'diagon' | 'knockturn',
  sellerHouseId: string,
  amountPct: number
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const alley = s.alleys[alleyId];
  const available = alley.shares[sellerHouseId] ?? 0;
  if (available < amountPct) return toast(s, '해당 판매자의 지분이 부족합니다.');
  if (alley.quarterlyBought + amountPct > 10) return toast(s, '분기당 지분 매입 상한(10%)을 초과할 수 없습니다.');

  const price = calcAlleySharePrice(alley, p.id, amountPct, sellerHouseId);
  if (p.manorCash < price) return toast(s, `공정 가치 매입가(${price.toLocaleString()}G · 48~60개월 회수 기준)가 부족합니다.`);

  p.manorCash -= price;
  if (sellerHouseId !== 'neutral' && s.houses[sellerHouseId]) {
    s.houses[sellerHouseId].manorCash += price;
  }
  alley.shares[sellerHouseId] = available - amountPct;
  alley.shares[p.id] = (alley.shares[p.id] ?? 0) + amountPct;
  alley.quarterlyBought += amountPct;
  enforceInvariants(s);
  return toast(s, `${alley.name} 지분 ${amountPct}%를 ${price.toLocaleString()}G에 매입했습니다! (보유 ${alley.shares[p.id]}%)`);
}

export function seizeAlleyShare(
  prev: GameState,
  alleyId: 'diagon' | 'knockturn',
  targetHouseId: string
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const alley = s.alleys[alleyId];
  const target = s.houses[targetHouseId];
  if (!target || target.isDestroyed) return s;
  if (alley.seizeCooldown > 0) return toast(s, `지분 무력 강탈 쿨다운(${alley.seizeCooldown}개월)이 남아 있습니다.`);
  if (s.world.warTension < 50 && s.ministry.incompetence < 50) {
    return toast(s, '평시에는 무력 강탈 불가! 전쟁 긴장도 50+ 또는 마법부 무능도 50%+에서 가능합니다.');
  }
  const available = alley.shares[targetHouseId] ?? 0;
  if (available < 3) return toast(s, '대상 가문의 지분이 3% 미만입니다.');

  const rng = new SeededRng(hashTurnSeed(s.turnSeed, s.turn + 19));
  const pSquad = p.defensePresetIds.map((id) => s.characters[id]).filter((c): c is Character => Boolean(c?.isAlive));
  const tSquad = getHouseActiveAdults(s, target.id).slice(0, 3);
  const report = resolveBattle(
    s,
    {
      attackerHouse: p,
      defenderHouse: target,
      attackerSquad: pSquad,
      defenderSquad: tSquad,
      attackerGuards: p.guards,
      attackerOutlaws: p.outlaws,
      defenderGuards: target.guards,
      defenderOutlaws: target.outlaws,
      rule: 'standard',
      location: 'alley',
      title: `[지분 강탈전] ${alley.name} — ${target.name} 상권 점거`,
    },
    rng
  );
  s.battleReports = [report, ...s.battleReports].slice(0, 20);
  alley.seizeCooldown = 12;
  p.heat = Math.min(100, p.heat + 25);
  p.standing = Math.max(0, p.standing - 15);
  if (report.winner === 'attacker') {
    const take = Math.min(5, available);
    alley.shares[targetHouseId] -= take;
    alley.shares[p.id] = (alley.shares[p.id] ?? 0) + take;
    enforceInvariants(s);
    addNews(s, `[무력 강탈] ${p.name}, ${target.name}의 ${alley.name} 지분 ${take}% 강탈!`, '상권 전체가 충격에 빠졌으며 오러국이 주시하고 있습니다.', 'war');
    return toast(s, `강탈 성공! ${alley.name} 지분 ${take}% 획득 (Heat +25 · 12개월 쿨다운)`);
  }
  return toast(s, `지분 강탈전 패배! (전투 보고서 확인)`);
}

export function gringottsTransfer(prev: GameState, direction: 'deposit' | 'withdraw', amount: number): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (amount <= 0) return s;
  if (direction === 'deposit') {
    const actual = Math.min(p.manorCash, amount);
    if (actual <= 0) return toast(s, '예치할 저택 현금이 없습니다.');
    p.manorCash -= actual;
    p.gringottsVault += actual;
    return toast(s, `그린고트 안전 금고에 ${actual.toLocaleString()}G 예치 완료 (습격 약탈 100% 면역)`);
  }
  // Withdraw (principal is NEVER frozen even at low Goblin Favor!)
  const maxWithdraw = p.goblinFavor <= 30 ? Math.min(p.gringottsVault, 4000) : p.gringottsVault;
  const actual = Math.min(maxWithdraw, amount);
  if (actual <= 0) return toast(s, '인출 가능한 금고 잔액이 없습니다.');
  const feeRate = getGringottsFeeRate(s, p);
  const fee = Math.max(30, Math.round(actual * feeRate));
  p.gringottsVault -= actual;
  p.manorCash += Math.max(0, actual - fee);
  return toast(s, `금고에서 ${actual.toLocaleString()}G 인출 (도깨비 수수료 ${(feeRate * 100).toFixed(1)}%: ${fee}G)`);
}

export function takeGringottsLoan(prev: GameState, type: 'credit' | 'collateral', amount: number): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.goblinFavor <= 30) return toast(s, '도깨비 우호도 30 이하로 신규 대출이 거절되었습니다. 화해 협상을 먼저 진행하십시오.');
  if (p.loans.length >= 2) return toast(s, '동시 대출 한도(2건)에 도달했습니다.');
  if (s.ministry.incompetence >= 75 && p.faction !== 'voldemort' && amount > 5000) {
    return toast(s, '볼드모트 집권기 그린고트 심사 강화로 비어둠 가문은 최대 5,000G까지만 대출 가능합니다.');
  }
  const baseLimit = Math.round((p.prestige * 60 + getHouseTotalWealth(p) * 0.25) * (p.goblinFavor >= 70 ? 1.2 : 1.0));
  if (type === 'credit' && amount > baseLimit) {
    return toast(s, `신용 대출 한도(${baseLimit.toLocaleString()}G)를 초과했습니다.`);
  }
  const rate = p.heat < 30 && p.prestige >= 70 ? 0.006 : 0.011;
  p.loans.push({
    id: `loan_${s.turn}_${p.loans.length + 1}`,
    type,
    principal: amount,
    remaining: amount,
    monthlyRate: rate,
    monthsLeft: 24,
    missedMonths: 0,
    collateralAlley: type === 'collateral' ? 'diagon' : undefined,
    collateralPct: type === 'collateral' ? 4 : undefined,
  });
  p.manorCash += amount;
  return toast(s, `그린고트 ${type === 'credit' ? '신용' : '담보'} 대출 ${amount.toLocaleString()}G 실행 (월 이자 ${(rate * 100).toFixed(1)}%)`);
}

export function reconcileGoblins(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.manorCash < 1500) return toast(s, '도깨비 화해 배상금(1,500G)이 부족합니다.');
  p.manorCash -= 1500;
  p.goblinFavor = Math.min(100, p.goblinFavor + 28);
  return toast(s, `그린고트 도깨비 장로와 화해 협상 완료! (도깨비 우호도 ${Math.round(p.goblinFavor)})`);
}

export function buyGoblinHeirloom(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.goblinFavor < 70) return toast(s, '도깨비 우호도 70 이상에서만 도깨비 세공 가보를 매입할 수 있습니다.');
  if (p.heirlooms.length >= 3) return toast(s, '가보 슬롯(최대 3칸)이 가득 찼습니다.');
  if (p.manorCash < 3200) return toast(s, '도깨비 세공 가보 매입가(3,200G)가 부족합니다.');
  p.manorCash -= 3200;
  p.heirlooms.push({
    id: `goblin_hl_${s.turn}`,
    name: '도깨비 세공 은빛 티아라',
    desc: '도깨비 대장장이가 벼려낸 최상급 위신·경영 보물',
    location: 'vault',
    bonusStat: 'business',
    bonusValue: 2,
    prestigeBonus: 8,
  });
  p.prestige = Math.min(100, p.prestige + 8);
  return toast(s, '도깨비 세공 가보를 획득해 그린고트 금고에 보관했습니다!');
}

export function toggleHeirloomLocation(prev: GameState, heirloomId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const hl = p.heirlooms.find((h) => h.id === heirloomId);
  if (!hl) return s;
  if (hl.location === 'vault') {
    hl.location = 'equipped';
    hl.equippedByCharId = p.headId;
    return toast(s, `${hl.name}을(를) 착용했습니다! (스탯 버프 활성 · 단, 패배 시 약탈 위험)`);
  }
  hl.location = 'vault';
  hl.equippedByCharId = undefined;
  return toast(s, `${hl.name}을(를) 그린고트 금고에 안전 보관했습니다.`);
}

// ============================================================
// 3. FORCES TAB ACTIONS (Guards, Outlaws, Safe Houses, Patronus, Raids)
// ============================================================

export function setTargetGuards(prev: GameState, target: number): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const cap = getMaxGuardsForHouse(s, p);
  p.targetGuards = Math.max(0, Math.min(cap, target));
  return toast(s, `전투 관리인 사병 자동 유지 목표를 ${p.targetGuards}명으로 설정했습니다.`);
}

export function hireOutlaws(prev: GameState, count: number): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const knockPct = s.alleys.knockturn.shares[p.id] ?? 0;
  const { maxOutlaws, discount } = getKnockturnOutlawBonus(knockPct);
  if (p.outlaws + count > maxOutlaws) {
    return toast(s, `현재 녹턴 앨리 지분(${knockPct}%) 기준 최대 범죄자 한도(${maxOutlaws}명)를 초과합니다.`);
  }
  const unitCost = Math.round(90 * (1 - discount));
  const total = unitCost * count;
  if (p.manorCash < total) return toast(s, `고용 자금(${total.toLocaleString()}G)이 부족합니다.`);
  p.manorCash -= total;
  p.outlaws += count;
  p.heat = Math.min(100, p.heat + Math.ceil(count / 3));
  return toast(s, `녹턴 앨리 범죄자 ${count}명 고용 완료 (${total.toLocaleString()}G · Heat↑)`);
}

export function disbandOutlaws(prev: GameState, count: number): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  p.outlaws = Math.max(0, p.outlaws - count);
  return toast(s, `불법 용병 ${count}명을 해산했습니다. (유지비 & Heat 부담 경감)`);
}

export function buySafeHouse(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.safeHouses >= 5) return toast(s, '안전 가옥은 최대 5채까지 보유 가능합니다.');
  if (p.manorCash < 3500) return toast(s, '안전 가옥 매입가(3,500G)가 부족합니다.');
  p.manorCash -= 3500;
  p.safeHouses += 1;
  return toast(s, `새 안전 가옥을 매입했습니다! (보유 ${p.safeHouses}/5채 · 방어 & 포로 수감 확대)`);
}

export function startPatronusTraining(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.patronusTrained || p.patronusTrainingMonths > 0) return toast(s, '이미 패트로누스 훈련이 완료되었거나 진행 중입니다.');
  if (p.manorCash < 1800) return toast(s, '사병 패트로누스 집중 훈련비(1,800G)가 부족합니다.');
  p.manorCash -= 1800;
  p.patronusTrainingMonths = 3;
  return toast(s, '가문 사병 패트로누스 집중 훈련 개시! (3개월 후 디멘터 페널티 완전 무효화)');
}

export function contractVampires(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const knock = s.alleys.knockturn.shares[p.id] ?? 0;
  if (knock < 16 && s.ministry.foreignCooldowns.romania === 0) {
    return toast(s, '뱀파이어 야간 계약은 녹턴 지분 16%+ 또는 루마니아 외교 후 해금됩니다.');
  }
  if (p.manorCash < 1200) return toast(s, '뱀파이어 계약금(1,200G)이 부족합니다.');
  p.manorCash -= 1200;
  p.vampireReady = true;
  p.heat = Math.min(100, p.heat + 10);
  return toast(s, '뱀파이어 야간 계약 체결! 다음 습격/첩보 작전 성공률 대폭 상승 (Heat +10)');
}

export function updateDefensePreset(prev: GameState, charId: string, rule?: EngagementRule, headInCombat?: boolean): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (rule) p.defenseRule = rule;
  if (typeof headInCombat === 'boolean') p.headInCombat = headInCombat;
  if (charId) {
    if (p.defensePresetIds.includes(charId)) {
      p.defensePresetIds = p.defensePresetIds.filter((id) => id !== charId);
    } else if (p.defensePresetIds.length < 5) {
      p.defensePresetIds.push(charId);
    }
  }
  return s;
}

export function launchRaidOperation(
  prev: GameState,
  targetHouseId: string,
  targetType: 'manor' | 'business',
  rule: EngagementRule,
  useGiant = false
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const target = s.houses[targetHouseId];
  if (!target || target.isDestroyed) return s;
  const rel = p.diplomacy[targetHouseId];
  if (rel?.truceMonths && rel.truceMonths > 0) {
    // Breaking truce carries heavy CK penalty!
    p.prestige = Math.max(0, p.prestige - 40);
    p.standing = Math.max(0, p.standing - 30);
    rel.truceMonths = 0;
    addNews(s, `[휴전 파기!] ${p.name}, ${target.name}과의 불가침 휴전을 기습 파기!`, '영국 귀족 사회의 신뢰가 바닥으로 추락했습니다. (위신 -40, 여론 -30)', 'war');
  }
  if (rel?.raidCooldownMonths && rel.raidCooldownMonths > 0) {
    return toast(s, `해당 가문은 습격 보호 쿨다운(${rel.raidCooldownMonths}개월) 중입니다.`);
  }
  if (useGiant) {
    if (p.giantCharges <= 0) return toast(s, '보유한 거인 공성 지원이 없습니다.');
    if (targetType !== 'manor') return toast(s, '거인은 국제 비밀법상 도심/사업장 투입 불가! 저택 공성에만 투입 가능합니다.');
    p.giantCharges -= 1;
    p.heat = Math.min(100, p.heat + 12);
    p.standing = Math.max(0, p.standing - 12);
  }

  const rng = new SeededRng(hashTurnSeed(s.turnSeed, s.turn + 31));
  const atkSquad = p.defensePresetIds
    .map((id) => s.characters[id])
    .filter((c): c is Character => Boolean(c && c.isAlive && !c.inAzkaban && !c.imprisonedByHouseId));
  if (p.headInCombat && s.characters[p.headId]?.isAlive) atkSquad.unshift(s.characters[p.headId]);
  if (atkSquad.length === 0) return toast(s, '출격할 방어/작전 스쿼드 네임드를 최소 1명 이상 편성하십시오.');

  const defSquad = getHouseActiveAdults(s, target.id).slice(0, 3);
  const report = resolveBattle(
    s,
    {
      attackerHouse: p,
      defenderHouse: target,
      attackerSquad: atkSquad,
      defenderSquad: defSquad,
      attackerGuards: p.guards + (p.vampireReady ? 6 : 0),
      attackerOutlaws: p.outlaws,
      defenderGuards: target.guards,
      defenderOutlaws: target.outlaws,
      rule,
      location: targetType,
      useGiantBreach: useGiant,
      title: `[공세 작전] ${target.name} ${targetType === 'manor' ? '본가 습격' : '사업장 타격'}`,
    },
    rng
  );
  p.vampireReady = false;
  s.battleReports = [report, ...s.battleReports].slice(0, 20);
  if (report.winner === 'attacker' && targetType === 'business' && target.businesses[0]) {
    target.businesses[0].status = 'damaged';
    target.businesses[0].damagedMonths = 3;
  }
  addNews(
    s,
    report.winner === 'attacker' ? `[작전 승리] ${p.name}, ${target.name} 습격 성공!` : `[작전 패배] ${p.name}, ${target.name} 방어선에 격퇴`,
    report.phases[report.phases.length - 1] ?? '',
    'war'
  );
  return toast(s, report.winner === 'attacker' ? `승리! 약탈 ${report.lootGold.toLocaleString()}G · 생포 ${report.capturedNames.length}명` : '작전 패배 — 전투 보고서를 확인하십시오.');
}

export function reclaimUndergroundManor(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (!p.underground) return s;
  if (p.guards + p.outlaws < 18) return toast(s, '본가 역습 탈환에는 사병+용병 합계 18명 이상이 필요합니다.');
  p.underground = false;
  p.prestige = Math.min(100, p.prestige + 15);
  addNews(s, `[본가 탈환!] ${p.name}, 지하 항전 끝에 저택과 영지 완전 수복!`, '동결되었던 가문 합법 사업이 모두 재가동됩니다.', 'breaking');
  return toast(s, '본가 저택을 탈환하고 합법 사업을 복구했습니다!');
}

export function disposePrisoner(
  prev: GameState,
  charId: string,
  action: 'ransom' | 'hook' | 'auror' | 'execute'
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const ch = s.characters[charId];
  if (!ch || ch.imprisonedByHouseId !== p.id) return s;
  const originHouse = s.houses[ch.houseId];

  ch.imprisonedByHouseId = undefined;
  ch.imprisonedMonths = 0;

  if (action === 'ransom') {
    p.manorCash += 2500;
    if (originHouse) originHouse.manorCash = Math.max(0, originHouse.manorCash - 2000);
    return toast(s, `${ch.name}의 몸값 2,500G를 받고 석방했습니다.`);
  }
  if (action === 'hook') {
    if (originHouse) p.hooks[originHouse.id] = 'strong';
    return toast(s, `${ch.name}에게 강한 약점(Strong Hook) 서약을 받아내고 석방했습니다!`);
  }
  if (action === 'auror') {
    ch.inAzkaban = true;
    p.heat = Math.max(0, p.heat - 15);
    p.prestige = Math.min(100, p.prestige + 8);
    return toast(s, `${ch.name}을(를) 오러국에 인계해 아즈카반에 수감시켰습니다! (Heat -15 · 위신 +8)`);
  }
  // Execute
  ch.isAlive = false;
  ch.health = 'dead';
  p.heat = Math.min(100, p.heat + 35);
  if (originHouse && p.diplomacy[originHouse.id]) {
    p.diplomacy[originHouse.id].state = 'blood_feud';
    p.diplomacy[originHouse.id].score = -100;
  }
  addNews(s, `[비밀 처형 의혹] ${ch.name} 실종 및 사망 확인`, `${originHouse?.name ?? '유족'}이(가) ${p.name}에 영구 혈통 원한을 선포했습니다!`, 'war');
  return toast(s, `${ch.name}을(를) 비밀 처형했습니다. (Heat +35 · 혈통 원한)`);
}

// ============================================================
// 4. POLITICS, WIZENGAMOT, DIPLOMACY, VASSAL, RECRUITMENT
// ============================================================

export function proposeWizengamotBill(prev: GameState, billId: string): GameState {
  const s = clone(prev);
  if (s.wizengamot.activeVote) return toast(s, '이미 상정된 표결 안건이 있습니다.');
  const bill = s.wizengamot.bills.find((b) => b.id === billId);
  if (!bill) return s;
  if (bill.cooldown > 0) return toast(s, `해당 법안은 24개월 재상정 금지 쿨다운(${bill.cooldown}개월) 중입니다.`);
  const isRepeal = bill.active;
  s.wizengamot.activeVote = evaluateWizengamotVote(s, bill, isRepeal, 'yes', 0);
  return toast(s, `"${bill.name}" ${isRepeal ? '폐지안' : '제정안'}을 위즌가모트에 상정했습니다.`);
}

export function updateVoteStanceOrBribe(
  prev: GameState,
  stance?: 'yes' | 'no' | 'abstain',
  addBribeSeat = false
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const vote = s.wizengamot.activeVote;
  if (!vote) return s;
  const bill = s.wizengamot.bills.find((b) => b.id === vote.billId);
  if (!bill) return s;

  let bribed = vote.bribedSeats;
  if (addBribeSeat) {
    const cost = Math.round(900 * (p.legacies.wizengamot_blood >= 1 ? 0.8 : 1.0) * (p.id === 'malfoy' ? 0.75 : 1.0));
    if (p.manorCash < cost) return toast(s, `소수 가문 표 매수 비용(${cost}G)이 부족합니다.`);
    p.manorCash -= cost;
    p.heat = Math.min(100, p.heat + 3);
    bribed += 1;
  }
  s.wizengamot.activeVote = evaluateWizengamotVote(s, bill, vote.isRepeal, stance ?? vote.playerChoice ?? 'yes', bribed);
  return addBribeSeat ? toast(s, '위즌가모트 표 1석을 매수했습니다!') : s;
}

export function finalizeWizengamotVote(prev: GameState): GameState {
  const s = clone(prev);
  const vote = s.wizengamot.activeVote;
  if (!vote) return s;
  const bill = s.wizengamot.bills.find((b) => b.id === vote.billId);
  if (!bill) return s;

  const passed = vote.predictedYes > vote.predictedNo;
  if (passed) {
    bill.active = !vote.isRepeal;
    // Apply immediate species bill effects
    if (bill.id === 'bill_goblin_pact' && bill.active) {
      for (const h of Object.values(s.houses)) h.goblinFavor = Math.min(100, h.goblinFavor + 15);
    }
    if (bill.id === 'bill_elf_welfare' && bill.active) {
      s.houses[s.playerHouseId].standing = Math.min(100, s.houses[s.playerHouseId].standing + 8);
    }
  }
  bill.cooldown = 24;
  s.wizengamot.lastCategoryVoted = bill.category;
  s.wizengamot.activeVote = undefined;

  addNews(
    s,
    `[위즌가모트 표결 결과] "${bill.name}" ${vote.isRepeal ? '폐지안' : '제정안'} ${passed ? '가결!' : '부결'}`,
    `찬성 ${vote.predictedYes}석 vs 반대 ${vote.predictedNo}석 (부재 기권 ${vote.absentSeats}석 · 24개월 쿨다운)`,
    'politics'
  );
  return toast(s, `표결 완료: ${passed ? '가결' : '부결'} (${vote.predictedYes} vs ${vote.predictedNo})`);
}

export function runElderSeatVote(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (!s.wizengamot.elderSeatVoteOpen) return s;
  if (p.manorCash < 2500) return toast(s, '원로위원 설득 로비 자금(2,500G)이 부족합니다.');
  p.manorCash -= 2500;
  s.wizengamot.elderSeatVoteOpen = false;
  const score = p.prestige + p.standing * 0.5 + p.seats * 6;
  if (score >= 120) {
    s.wizengamot.elderSeatSeatsHeldByPlayer += 1;
    if (s.wizengamot.elderSeatCandidateId && s.characters[s.wizengamot.elderSeatCandidateId]) {
      s.characters[s.wizengamot.elderSeatCandidateId].traits.push('elder_senator');
    }
    p.prestige = Math.min(100, p.prestige + 15);
    addNews(s, `[역사적 선출] ${p.name}, 위즌가모트 종신 원로위원 당선!`, '영구 의석 +1석과 최고 정치 권위를 확보했습니다.', 'politics');
    return toast(s, '위즌가모트 종신 원로위원 투표 통과! (영구 의석 +1)');
  }
  return toast(s, '경쟁 가문들의 방해로 원로위원 투표에서 아쉽게 낙선했습니다.');
}

export function negotiateTruce(prev: GameState, targetHouseId: string, payGold: number): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const target = s.houses[targetHouseId];
  if (!target) return s;
  if (p.manorCash < payGold) return toast(s, `휴전 배상금(${payGold.toLocaleString()}G)이 부족합니다.`);
  p.manorCash -= payGold;
  target.manorCash += payGold;

  // Mutual prisoner exchange
  let exchanged = 0;
  for (const ch of Object.values(s.characters)) {
    if (
      (ch.imprisonedByHouseId === p.id && ch.houseId === target.id) ||
      (ch.imprisonedByHouseId === target.id && ch.houseId === p.id)
    ) {
      ch.imprisonedByHouseId = undefined;
      ch.imprisonedMonths = 0;
      exchanged += 1;
    }
  }

  if (p.diplomacy[target.id]) {
    p.diplomacy[target.id].truceMonths = 24;
    p.diplomacy[target.id].state = 'neutral';
    p.diplomacy[target.id].score = Math.max(-10, p.diplomacy[target.id].score + 40);
  }
  if (target.diplomacy[p.id]) {
    target.diplomacy[p.id].truceMonths = 24;
    target.diplomacy[p.id].state = 'neutral';
    target.diplomacy[p.id].score = Math.max(-10, target.diplomacy[p.id].score + 40);
  }
  addNews(s, `[휴전 협정 체결] ${p.name} ↔ ${target.name} (24개월 불가침)`, `배상금 ${payGold.toLocaleString()}G 정산 및 생포 포로 ${exchanged}명 맞교환 완료.`, 'politics');
  return toast(s, `${target.name}과 24개월 휴전 및 포로 맞교환을 체결했습니다.`);
}

export function demandVassalization(prev: GameState, targetHouseId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const target = s.houses[targetHouseId];
  if (!target || target.isDestroyed || target.vassalOfHouseId) return toast(s, '가신 서약을 요구할 수 없는 가문입니다.');
  const maxVassals = p.prestige >= 90 ? 4 : 2;
  if (getHouseVassals(s, p.id).length >= maxVassals) return toast(s, `가신 가문 보유 상한(${maxVassals}개)에 도달했습니다.`);

  const wealthRatio = getHouseTotalWealth(p) / Math.max(500, getHouseTotalWealth(target));
  const guardRatio = (p.guards + 1) / Math.max(1, target.guards);
  const isNearExtinction = target.manorCash < 600 || target.guards <= 2;
  const hasDominance = wealthRatio >= 2.8 && guardRatio >= 2.5 && (p.diplomacy[target.id]?.score >= 30 || p.hooks[target.id] === 'strong');

  if (!isNearExtinction && !hasDominance) {
    return toast(s, '극고난이도 조건 미충족! (상대 멸문 직전 구원 OR 자산·병력 3배 우세 + 우호/강한 약점 필요)');
  }

  target.vassalOfHouseId = p.id;
  target.vassalLoyalty = isNearExtinction ? 80 : 55;
  p.prestige = Math.min(100, p.prestige + 10);
  p.renown += 45;
  addNews(s, `[가신 서약] ${target.name}, ${p.name}의 가신 가문으로 편입!`, '위즌가모트 의석 추종 · 월 수익 16% 상납 · 전시 파병 의무가 발효됩니다.', 'breaking');
  return toast(s, `${target.name}을(를) 가신 가문으로 복속시켰습니다!`);
}

export function startIntelOp(prev: GameState, targetHouseId: string, type: 'intel' | 'hook'): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (s.world.activeIntelOps.length >= 2) return toast(s, '동시 첩보 작전 슬롯(최대 2건)이 모두 사용 중입니다.');
  const cost = Math.round((type === 'intel' ? 450 : 800) * (p.legacies.shadow_vein >= 1 ? 0.8 : 1.0));
  if (p.manorCash < cost) return toast(s, `첩보 작전 비용(${cost}G)이 부족합니다.`);
  p.manorCash -= cost;
  s.world.activeIntelOps.push({ targetHouseId, monthsLeft: type === 'intel' ? 2 : 4, type });
  return toast(s, `${s.houses[targetHouseId]?.name ?? ''} 대상 ${type === 'intel' ? '첩보 수집(2개월)' : '약점 탐색(4개월)'} 개시!`);
}

export function runPressCampaign(prev: GameState, targetHouseId?: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (s.world.pressCooldown > 0) return toast(s, `언론전 쿨다운(${s.world.pressCooldown}개월)이 남아 있습니다.`);
  const censorActive = s.wizengamot.bills.some((b) => b.id === 'bill_prophet_censor' && b.active);
  const discount = (s.world.ritaBlackmailed ? 0.6 : 1.0) * (censorActive && s.ministry.ministerHouseId === p.id ? 0.5 : 1.0);
  const cost = Math.round(1400 * discount);
  if (p.manorCash < cost) return toast(s, `예언자 일보 언론전 비용(${cost}G)이 부족합니다.`);
  p.manorCash -= cost;
  s.world.pressCooldown = 6;
  if (targetHouseId && s.houses[targetHouseId]) {
    const t = s.houses[targetHouseId];
    t.standing = Math.max(0, t.standing - 14);
    t.heat = Math.min(100, t.heat + 10);
    addNews(s, `[예언자 일보 특종] ${t.name}의 은밀한 비리 의혹 폭로!`, '리타 스키터의 속기 깃펜이 여론을 뒤흔듭니다. (대상 여론 -14, Heat +10)', 'politics');
    return toast(s, `${t.name} 대상 스캔들 언론전 성공!`);
  }
  p.standing = Math.min(100, p.standing + 12);
  p.heat = Math.max(0, p.heat - 8);
  addNews(s, `[예언자 일보 미담] ${p.name}, 성 뭉고와 호그와트에 통 큰 자선 후원`, `${p.name}의 대중 평판이 크게 상승했습니다. (여론 +12, Heat -8)`, 'politics');
  return toast(s, '가문 이미지 홍보 언론전 완료! (여론 +12 · Heat -8)');
}

export function blackmailRitaSkeeter(prev: GameState): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (s.world.ritaBlackmailed) return toast(s, '이미 리타 스키터의 불법 애니마구스 비밀을 쥐고 있습니다.');
  if (p.manorCash < 1000) return toast(s, '조사 비용(1,000G)이 부족합니다.');
  p.manorCash -= 1000;
  s.world.ritaBlackmailed = true;
  return toast(s, '리타 스키터의 [불법 애니마구스(딱정벌레)] 비밀 확보! 향후 언론전 비용 영구 -40%!');
}

export function recruitIndependentStep(prev: GameState, charId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const ch = s.characters[charId];
  if (!ch || !ch.isAlive || ch.houseId !== 'independent') return toast(s, '등용 가능한 외부 인물이 아닙니다.');
  if (ch.tier === 'S' || ch.traits.includes('snape_double_agent')) {
    return toast(s, 'S급 전설 인물 및 스네이프는 가문 소속으로 영구 등용할 수 없습니다.');
  }
  if (ch.inAzkaban) return toast(s, '아즈카반 수감 중인 인물은 등용할 수 없습니다.');
  if (ch.recruitCooldown > 0) return toast(s, `등용 실패 쿨다운(${ch.recruitCooldown}개월) 중입니다.`);

  // Ideological hard wall (ROTK-style!)
  if (ch.ideology === 'reform' && p.faction === 'voldemort') {
    return toast(s, `${ch.name}은(는) 이념 차이(볼드모트 적대)로 영입 확률 0%입니다!`);
  }
  if (ch.ideology === 'dark' && p.faction === 'order') {
    return toast(s, `${ch.name}은(는) 불사조 기사단 진영에 절대 합류하지 않습니다! (0%)`);
  }

  // Retainer slot cap (2..4)
  const curRetainers = Object.values(s.characters).filter((c) => c.houseId === p.id && c.isRetainer && c.isAlive).length;
  const maxRetainers = p.prestige >= 85 ? 4 : 2;
  if (curRetainers >= maxRetainers) return toast(s, `외부 가신(Retainer) 상한(${maxRetainers}명)에 도달했습니다.`);

  const stepCost = ch.tier === 'A' ? 1800 : ch.tier === 'B' ? 1000 : 600;
  if (p.manorCash < stepCost) return toast(s, `삼국지식 등용 교섭 자금(${stepCost.toLocaleString()}G)이 부족합니다.`);
  p.manorCash -= stepCost;

  // 3-step ROTK recruitment (Slughorn gets bonus progress!)
  const gain = p.id === 'slughorn' ? 2 : 1;
  ch.recruitStep += gain;
  if (ch.recruitStep >= 3) {
    ch.houseId = p.id;
    ch.isRetainer = true;
    ch.loyalty = 65;
    ch.loyaltyReasons = [{ label: '삼국지식 다단계 등용 성사', delta: 65 }];
    if (ch.id === 'fenrir_greyback') {
      p.standing = Math.max(0, p.standing - 18);
      p.heat = Math.min(100, p.heat + 15);
    }
    syncHouseCouncilAndPower(s, p);
    addNews(s, `[인재 등용] ${ch.name}(${ch.tier}급), ${p.name}의 가신으로 합류!`, `삼고초려 끝에 영입이 성사되었습니다. (월 연봉 ${ch.salary}G)`, 'dynasty');
    return toast(s, `${ch.name}(${ch.tier}급) 영입 성공!`);
  }
  return toast(s, `${ch.name} 등용 교섭 진전 (${ch.recruitStep}/3 단계 · 설득 성공)`);
}

// ============================================================
// 5. MINISTRY OF MAGIC & FOREIGN MINISTRIES & HORCRUXES
// ============================================================

export function supportMinistryDepartment(
  prev: GameState,
  deptId: MinistryDeptId,
  method: 'merit' | 'fudge_donation'
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const dept = s.ministry.departments[deptId];
  const malfoyDisc = p.id === 'malfoy' ? 0.75 : 1.0;
  const cost = Math.round((method === 'merit' ? 1500 : 2200) * malfoyDisc);
  if (p.manorCash < cost) return toast(s, `마법부 공로/후원 자금(${cost.toLocaleString()}G)이 부족합니다.`);
  p.manorCash -= cost;

  const cur = dept.influenceByHouse[p.id] ?? 0;
  const gain = method === 'merit' ? 14 : 18;
  dept.influenceByHouse[p.id] = Math.min(100, cur + gain);
  if (method === 'fudge_donation') dept.fudgePushback = Math.max(10, dept.fudgePushback - 12);

  if (dept.playerEnvoyId && s.characters[dept.playerEnvoyId]) {
    const envoy = s.characters[dept.playerEnvoyId];
    const inf = dept.influenceByHouse[p.id];
    envoy.ministryRank = inf >= 75 ? 4 : inf >= 50 ? 3 : inf >= 25 ? 2 : 1;
    if (envoy.ministryRank === 4) {
      dept.headName = envoy.name;
      dept.headHouseId = p.id;
    }
  }
  return toast(s, `${dept.shortName} 영향력 +${gain}% (현재 ${dept.influenceByHouse[p.id]}%)`);
}

export function useDepartmentPrivilege(prev: GameState, deptId: MinistryDeptId, targetHouseId?: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const dept = s.ministry.departments[deptId];
  if ((dept.influenceByHouse[p.id] ?? 0) < 65) return toast(s, '부서 특권은 영향력 65% 이상(또는 국장 취임) 시 해금됩니다.');
  if (dept.actionCooldown > 0) return toast(s, `부서 특권 쿨다운(${dept.actionCooldown}개월)이 남아 있습니다.`);
  dept.actionCooldown = 6;

  if (deptId === 'dmle') {
    p.heat = Math.max(0, p.heat - 18);
    if (targetHouseId && s.houses[targetHouseId]) {
      s.houses[targetHouseId].heat = Math.min(100, s.houses[targetHouseId].heat + 20);
      return toast(s, `오러국 특권 발동: 아군 Heat -18 & ${s.houses[targetHouseId].name} 표적 압수수색 개시!`);
    }
    return toast(s, '오러국 특권 발동: 아군 Heat -18 경감!');
  }
  if (deptId === 'drcmc') {
    p.manorCash += 1400;
    return toast(s, '마법생물 규제부 특권: 용·약초·종족 인허가 특별 배당 +1,400G!');
  }
  if (deptId === 'transport') {
    p.manorCash += 1200;
    return toast(s, '마법 교통부 특권: 플루·포트키 통행 면세 환급 +1,200G!');
  }
  if (deptId === 'international') {
    for (const k of Object.keys(s.ministry.foreignCooldowns) as ForeignMinistryId[]) {
      s.ministry.foreignCooldowns[k] = Math.max(0, s.ministry.foreignCooldowns[k] - 6);
    }
    return toast(s, '국제마법협력부 특권: 모든 해외 마법부 지원 쿨다운 6개월 단축!');
  }
  p.manorCash += 1600;
  return toast(s, '재무·특허국 특권: 관급 조달 우선 배당 +1,600G!');
}

export function requestForeignSupport(prev: GameState, foreignId: ForeignMinistryId): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (s.ministry.foreignCooldowns[foreignId] > 0) {
    return toast(s, `해외 지원 쿨다운(${s.ministry.foreignCooldowns[foreignId]}개월) 중입니다.`);
  }
  const intlBonus = (s.ministry.departments.international.influenceByHouse[p.id] ?? 0) >= 65 ? 0.7 : 1.0;

  if (foreignId === 'france') {
    if (p.prestige < 65 && p.ideology !== 'pureblood') return toast(s, '요구 신분 미달: 위신 65+ 또는 순수혈통 명가 필요');
    p.manorCash += 2500;
    p.heat = Math.max(0, p.heat - 20);
  } else if (foreignId === 'germany') {
    const intl = s.ministry.departments.international.influenceByHouse[p.id] ?? 0;
    if (intl < 25 && !p.businesses.some((b) => b.sector === 'S5_GOODS')) {
      return toast(s, '요구 신분 미달: 국제마법협력부 25%+ 또는 S5 물품 사업 필요');
    }
    p.guards = Math.min(getMaxGuardsForHouse(s, p), p.guards + 8);
    for (const biz of p.businesses) biz.growthProgress = Math.min(100, biz.growthProgress + 25);
  } else if (foreignId === 'romania') {
    if (p.prestige < 55 && !p.businesses.some((b) => b.sector === 'S1_DRAGON' || b.sector === 'S2_HERBOLOGY')) {
      return toast(s, '요구 신분 미달: 용·약초 사업 또는 위신 55+ 필요');
    }
    p.manorCash += 1800;
    s.world.marketMultipliers.S1_DRAGON = 1.3;
    s.world.marketMultipliers.S2_HERBOLOGY = 1.3;
  } else if (foreignId === 'macusa') {
    if (p.standing < 60 || p.heat >= 30) return toast(s, '요구 신분 미달: 여론 60+ & Heat 30 미만(청결 신분) 필요');
    p.gringottsVault += 3000;
    p.standing = Math.min(100, p.standing + 8);
  }

  s.ministry.foreignCooldowns[foreignId] = Math.round(FOREIGN_MINISTRIES[foreignId].cooldown * intlBonus);
  addNews(s, `[해외 외교] ${FOREIGN_MINISTRIES[foreignId].name}, ${p.name}의 신분 기반 지원 요청 수락`, FOREIGN_MINISTRIES[foreignId].effectText, 'politics');
  return toast(s, `${FOREIGN_MINISTRIES[foreignId].name} 지원 성사!`);
}

export function interveneVoldemortPlot(prev: GameState, mode: 'delay' | 'accelerate' | 'horcrux' | 'final_battle'): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (mode === 'delay') {
    if (s.world.voldemortResurrected) return toast(s, '볼드모트가 이미 부활했습니다.');
    if (p.manorCash < 1800) return toast(s, '방해 공작 자금(1,800G)이 부족합니다.');
    p.manorCash -= 1800;
    s.world.voldemortProgress = Math.max(0, s.world.voldemortProgress - 16);
    p.standing = Math.min(100, p.standing + 5);
    return toast(s, `볼드모트 부활 음모 저지! 부활 진행도 -16% (약 8개월 지연)`);
  }
  if (mode === 'accelerate') {
    if (s.world.voldemortResurrected) return toast(s, '볼드모트가 이미 부활했습니다.');
    if (p.manorCash < 1500) return toast(s, '비밀 지원 자금(1,500G)이 부족합니다.');
    p.manorCash -= 1500;
    s.world.voldemortProgress = Math.min(100, s.world.voldemortProgress + 20);
    p.heat = Math.min(100, p.heat + 10);
    return toast(s, '어둠의 비밀 지원 완료! 볼드모트 부활 진행도 +20%');
  }
  if (mode === 'horcrux') {
    if (!s.world.voldemortResurrected) return toast(s, '볼드모트 부활 이후 호크룩스 추적이 개방됩니다.');
    if (s.world.horcruxesDestroyed >= 4) return toast(s, '모든 호크룩스 약화 단계(4/4)가 완료되었습니다!');
    if (p.manorCash < 2500) return toast(s, '호크룩스 추적·파괴 작전 자금(2,500G)이 부족합니다.');
    p.manorCash -= 2500;
    s.world.horcruxesDestroyed += 1;
    p.prestige = Math.min(100, p.prestige + 10);
    addNews(s, `[호크룩스 파괴 (${s.world.horcruxesDestroyed}/4)] 어둠의 마왕의 불사 보정이 흔들립니다!`, `${p.name}의 비밀 공작으로 볼드모트의 치명적 약점이 드러났습니다.`, 'breaking');
    return toast(s, `호크룩스 약화 ${s.world.horcruxesDestroyed}/4 달성!`);
  }
  // Final Showdown vs Voldemort (and/or Grindelwald)
  if (!s.world.voldemortResurrected) return toast(s, '아직 볼드모트가 부활하지 않았습니다.');
  if (s.world.horcruxesDestroyed < 4) return toast(s, `최후 결전 전 호크룩스 4단계 약화가 필요합니다. (현재 ${s.world.horcruxesDestroyed}/4)`);
  const myPower =
    p.guards * 10 +
    p.outlaws * 5 +
    p.defensePresetIds.reduce((sum, id) => sum + ((s.characters[id]?.stats.duel ?? 8) * 10), 0) +
    (p.patronusTrained ? 80 : 0);
  if (myPower < 480) {
    return toast(s, `전력이 부족합니다! (현재 ${myPower} / 권장 480+ — 사병 확충·패트로누스 훈련·정예 편성 필요)`);
  }
  s.world.voldemortDefeated = true;
  if (s.world.grindelwaldTriggered) s.world.grindelwaldDefeated = true;
  p.underground = false;
  p.prestige = 100;
  p.renown += 200;
  addNews(s, `[대승리 호외!] ${p.name}, 최후 결전에서 어둠의 마왕을 격퇴하다!`, '영국 마법계에 새로운 평화와 패권의 시대가 열렸습니다!', 'breaking');
  return toast(s, '최후 결전 승리! 어둠의 시대를 종결지었습니다!');
}

// ============================================================
// 6. INBOX RESOLUTION & CHEAT CONSOLE (6 FUNCTIONS)
// ============================================================

export function resolveInboxItem(prev: GameState, inboxId: string, optionId: string): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const idx = s.inbox.findIndex((i) => i.id === inboxId);
  if (idx === -1) return s;
  const item = s.inbox[idx];
  s.inbox.splice(idx, 1);

  switch (optionId) {
    case 'biz_fund': {
      const biz = p.businesses.find((b) => b.id === item.relatedBusinessId) ?? p.businesses[0];
      if (biz && p.manorCash >= 1000) {
        p.manorCash -= 1000;
        biz.growthProgress = Math.min(100, biz.growthProgress + 25);
        return toast(s, `${biz.name}에 1,000G 추가 투입 완료!`);
      }
      return toast(s, '자금이 부족해 현 기조를 유지합니다.');
    }
    case 'biz_dividend': {
      const biz = p.businesses.find((b) => b.id === item.relatedBusinessId) ?? p.businesses[0];
      p.manorCash += 700;
      if (biz) biz.growthProgress = Math.max(0, biz.growthProgress - 10);
      return toast(s, '분기 특별 배당 +700G 회수 완료.');
    }
    case 'centaur_respect':
      p.manorCash += 600;
      p.standing = Math.min(100, p.standing + 5);
      return toast(s, '켄타우로스 영역 존중 — 희귀 약초 수익 +600G & 여론 +5');
    case 'centaur_push':
      p.manorCash += 1400;
      p.standing = Math.max(0, p.standing - 6);
      return toast(s, '강행 채집으로 +1,400G 확보 (여론 -6)');
    case 'marriage_accept': {
      const ch = item.relatedCharId ? s.characters[item.relatedCharId] : undefined;
      const partner = item.relatedHouseId ? s.houses[item.relatedHouseId] : undefined;
      if (ch && partner) {
        const spId = `spouse_${ch.id}_${s.turn}`;
        const rng = new SeededRng(hashTurnSeed(s.turnSeed, s.turn + 55));
        const tier = rollTalentTier(rng);
        s.characters[spId] = {
          id: spId,
          name: `${partner.name.replace(' 가문', '')} 혼맥 배우자`,
          enName: `Spouse of ${ch.enName}`,
          houseId: p.id,
          originHouseId: partner.id,
          inLawHouseId: partner.id,
          gender: ch.gender === 'M' ? 'F' : 'M',
          birthYear: s.year - Math.max(19, ch.age - 1),
          age: Math.max(19, ch.age - 1),
          tier,
          stats: rollStatsForTier(tier, rng),
          role: 'none',
          roleCooldown: 0,
          loyalty: 72,
          loyaltyReasons: [{ label: '정략결혼 이적 합류', delta: 72 }],
          health: 'healthy',
          injury: 'none',
          injuryMonths: 0,
          imprisonedMonths: 0,
          inAzkaban: false,
          traits: partner.id === 'rosier' ? ['veela_blood'] : [],
          isCanon: false,
          isHeadCandidate: false,
          spouseId: ch.id,
          parentIds: [],
          childrenCount: 0,
          birthCooldown: 0,
          isAlive: true,
          recruitStep: 0,
          recruitCooldown: 0,
          ideology: partner.ideology,
          merit: 0,
          ministryRank: 0,
          salary: 0,
        };
        ch.spouseId = spId;
        p.manorCash += 1200;
        if (p.diplomacy[partner.id]) {
          p.diplomacy[partner.id].score = Math.min(100, p.diplomacy[partner.id].score + 35);
          p.diplomacy[partner.id].state = 'allied';
        }
        syncHouseCouncilAndPower(s, p);
        return toast(s, `${partner.name}과 정략결혼 성사! (지참금 +1,200G · 혼맥 동맹 체결)`);
      }
      return s;
    }
    case 'giant_bribe':
      if (p.manorCash < 5000) return toast(s, '사절단 선물 자금(5,000G)이 부족합니다.');
      p.manorCash -= 5000;
      p.giantCharges += 2;
      s.world.giantAlignedTo = 'player';
      return toast(s, '북부 거인 부족 포섭 성공! (저택 공성 돌파 지원 2회 확보)');
    case 'vold_join':
      return switchHouseFaction(s, 'voldemort');
    case 'vold_resist':
      p.standing = Math.min(100, p.standing + 8);
      return toast(s, '볼드모트의 회유를 거절했습니다! (여론 +8)');
    case 'grind_fight':
      s.ministry.foreignCooldowns.france = 0;
      s.ministry.foreignCooldowns.germany = 0;
      p.prestige = Math.min(100, p.prestige + 10);
      return toast(s, '국제 연합 항전 결의! 프랑스·독일 지원 쿨다운 즉시 초기화!');
    case 'grind_ally':
      return switchHouseFaction(s, 'grindelwald');
    case 'grind_profit':
      p.manorCash += 4000;
      p.standing = Math.max(0, p.standing - 10);
      return toast(s, '양 진영에 전시 장비 고가 매각 (+4,000G · 여론 -10)');
    case 'minister_run': {
      if (p.manorCash < 3000) return toast(s, '선거 자금(3,000G)이 부족합니다.');
      p.manorCash -= 3000;
      if (p.standing + p.seats * 10 >= 80) {
        const star = getHouseActiveAdults(s, p.id).sort((a, b) => b.stats.politics - a.stats.politics)[0] ?? s.characters[p.headId];
        s.ministry.ministerName = star.name;
        s.ministry.ministerHouseId = p.id;
        s.ministry.ministerFaction = 'player';
        p.prestige = Math.min(100, p.prestige + 20);
        addNews(s, `[역사적 당선!] ${star.name}(${p.name}), 신임 영국 마법부 장관 취임!`, '마법부 무능도 매월 -2% 억제! 단, Heat 50+ 시 탄핵에 주의하십시오.', 'breaking');
        return toast(s, `${star.name} 영국 마법부 장관 당선!`);
      }
      return toast(s, '선거에서 아쉽게 낙선했습니다.');
    }
    case 'tribunal_bribe':
      p.manorCash = Math.max(0, p.manorCash - 4000);
      p.standing = Math.max(0, p.standing - 8);
      return toast(s, '배상금과 임페리우스 피해자 변론으로 청문회 면죄 통과!');
    case 'tribunal_resist':
      p.heat = Math.min(100, p.heat + 30);
      p.prestige = Math.max(0, p.prestige - 15);
      return toast(s, '청문회 강경 저항 — Heat +30 · 위신 -15');
    case 'deficit_withdraw':
      return gringottsTransfer(s, 'withdraw', 2000);
    case 'deficit_disband':
      p.guards = Math.floor(p.guards / 2);
      p.outlaws = 0;
      p.targetGuards = p.guards;
      return toast(s, '긴축 조치: 병력 감축으로 월 유지비를 절감했습니다.');
    case 'deficit_sell_alley': {
      const alley = (s.alleys.diagon.shares[p.id] ?? 0) >= 2 ? s.alleys.diagon : s.alleys.knockturn;
      if ((alley.shares[p.id] ?? 0) >= 2) {
        alley.shares[p.id] -= 2;
        alley.shares['neutral'] = (alley.shares['neutral'] ?? 0) + 2;
        p.manorCash += 2600;
        enforceInvariants(s);
        return toast(s, `${alley.name} 지분 2% 급매로 +2,600G 확보!`);
      }
      return toast(s, '매각할 앨리 지분이 부족합니다.');
    }
    case 'prisoner_ransom':
      return item.relatedCharId ? disposePrisoner(s, item.relatedCharId, 'ransom') : s;
    case 'prisoner_hook':
      return item.relatedCharId ? disposePrisoner(s, item.relatedCharId, 'hook') : s;
    case 'prisoner_auror':
      return item.relatedCharId ? disposePrisoner(s, item.relatedCharId, 'auror') : s;
    case 'prisoner_execute':
      return item.relatedCharId ? disposePrisoner(s, item.relatedCharId, 'execute') : s;
    default:
      return toast(s, '보고서 결재를 완료했습니다.');
  }
}

export function applyCheat(
  prev: GameState,
  action: 'gold_prestige' | 'clear_heat' | 'autocracy_100' | 'heal_boost_chars' | 'trigger_crisis' | 'reveal_intel'
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  s.cheatUsed = true;

  if (action === 'gold_prestige') {
    p.manorCash += 10000;
    p.prestige = Math.min(100, p.prestige + 50);
    p.renown += 150;
    return toast(s, '[치트] 갈레온 +10,000G · 위신 +50 · 명성 +150');
  }
  if (action === 'clear_heat') {
    p.heat = 0;
    return toast(s, '[치트] Heat 0 초기화 완료');
  }
  if (action === 'autocracy_100') {
    p.powerHead = 90;
    syncHouseCouncilAndPower(s, p);
    return toast(s, '[치트] 가주 영향력 최대치(즉시 독재) 설정');
  }
  if (action === 'heal_boost_chars') {
    for (const ch of Object.values(s.characters)) {
      if (ch.houseId === p.id && ch.isAlive) {
        ch.injury = 'none';
        ch.injuryMonths = 0;
        ch.health = 'healthy';
        ch.traits = ch.traits.filter((t) => t !== 'imperiused' && t !== 'imperius_suspected');
        ch.stats.duel = Math.min(20, ch.stats.duel + 2);
        ch.stats.politics = Math.min(20, ch.stats.politics + 2);
        ch.stats.business = Math.min(20, ch.stats.business + 2);
      }
    }
    return toast(s, '[치트] 아군 전원 부상·저주 치유 & 핵심 스탯 +2');
  }
  if (action === 'trigger_crisis') {
    if (!s.world.voldemortResurrected) {
      s.world.voldemortProgress = 99;
      return toast(s, '[치트] 다음 달 볼드모트 부활 직전으로 설정');
    }
    s.world.grindelwaldTriggered = false;
    s.ministry.incompetence = 75;
    s.world.warTension = 85;
    return toast(s, '[치트] 다음 달 그린델왈드 뉴멘가드 탈옥 트리거 조건 충족');
  }
  for (const hId of Object.keys(s.houses)) p.intelLevels[hId] = 3;
  return toast(s, '[치트] 영국 전역 24개 가문 첩보 Intel Lv.3 전면 개방');
}

// ============================================================
// 6.5 HOI4 BALANCE OF POWER & CK3 MINISTER INTERACTIONS
// ============================================================

export function shiftHouseBop(
  prev: GameState,
  decision: 'centralize_edict' | 'purge_dissent' | 'concede_council' | 'share_dividend'
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (decision === 'centralize_edict') {
    if (p.prestige < 8) return toast(s, '가주 칙령 선포에는 위신 8이 필요합니다.');
    p.prestige -= 8;
    p.powerHead = Math.min(90, p.powerHead + 12);
    syncHouseCouncilAndPower(s, p);
    return toast(s, '[힘의 균형] 가주 칙령 선포! 가주 권력 ◀ +12%');
  }
  if (decision === 'purge_dissent') {
    if (p.manorCash < 1000) return toast(s, '원로 견제 공작 자금(1,000G)이 부족합니다.');
    p.manorCash -= 1000;
    p.powerHead = Math.min(90, p.powerHead + 16);
    for (const cid of p.councilIds) {
      if (s.characters[cid]) s.characters[cid].loyalty = Math.max(-100, s.characters[cid].loyalty - 8);
    }
    syncHouseCouncilAndPower(s, p);
    return toast(s, '[힘의 균형] 원로원 견제 공작! 가주 권력 ◀ +16% (원로 충성 -8)');
  }
  if (decision === 'concede_council') {
    p.powerHead = Math.max(15, p.powerHead - 12);
    p.standing = Math.min(100, p.standing + 6);
    for (const cid of p.councilIds) {
      if (s.characters[cid]) {
        s.characters[cid].loyalty = Math.min(100, s.characters[cid].loyalty + 14);
        s.characters[cid].loyaltyReasons = [...s.characters[cid].loyaltyReasons.slice(-4), { label: '원로원 권한 양보', delta: 14 }];
      }
    }
    syncHouseCouncilAndPower(s, p);
    return toast(s, '[힘의 균형] 원로원에 권한 양보 ▶ 원로 충성 +14 · 여론 +6');
  }
  if (p.manorCash < 900) return toast(s, '가문 배당 공유 자금(900G)이 부족합니다.');
  p.manorCash -= 900;
  p.powerHead = Math.max(15, p.powerHead - 8);
  p.renown += 20;
  for (const ch of getHouseActiveAdults(s, p.id)) {
    ch.loyalty = Math.min(100, ch.loyalty + 10);
  }
  syncHouseCouncilAndPower(s, p);
  return toast(s, '[힘의 균형] 가문원 특별 배당 ▶ 가족 충성 +10 · 가문 명성 +20');
}

export function shiftPoliticsBop(prev: GameState, side: 'pureblood' | 'reform'): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  if (p.manorCash < 1200) return toast(s, '의회 파벌 결집 로비 자금(1,200G)이 부족합니다.');
  p.manorCash -= 1200;
  if (side === 'pureblood') {
    s.ministry.factions.purebloods = Math.min(75, s.ministry.factions.purebloods + 9);
    s.ministry.factions.reformers = Math.max(10, s.ministry.factions.reformers - 6);
    s.ministry.factions.bureaucrats = Math.max(10, 100 - s.ministry.factions.purebloods - s.ministry.factions.reformers);
    p.prestige = Math.min(100, p.prestige + 4);
    return toast(s, '[의회 균형] 순혈 보수 연대 후원 ◀ 순혈파 세력 +9%');
  }
  s.ministry.factions.reformers = Math.min(75, s.ministry.factions.reformers + 9);
  s.ministry.factions.purebloods = Math.max(10, s.ministry.factions.purebloods - 6);
  s.ministry.factions.bureaucrats = Math.max(10, 100 - s.ministry.factions.purebloods - s.ministry.factions.reformers);
  p.standing = Math.min(100, p.standing + 5);
  return toast(s, '[의회 균형] 개혁·기사단 연대 후원 ▶ 개혁파 세력 +9%');
}

export function interactWithMinister(
  prev: GameState,
  action: 'send_gift' | 'suppress_heat' | 'lobby_dept' | 'impeach',
  deptId?: MinistryDeptId
): GameState {
  const s = clone(prev);
  const p = s.houses[s.playerHouseId];
  const malfoyDisc = p.id === 'malfoy' ? 0.75 : 1.0;

  if (action === 'send_gift') {
    const cost = Math.round(1800 * malfoyDisc);
    if (p.manorCash < cost) return toast(s, `장관 선물 갈레온(${cost.toLocaleString()}G)이 부족합니다.`);
    p.manorCash -= cost;
    for (const d of Object.values(s.ministry.departments)) {
      d.fudgePushback = Math.max(5, d.fudgePushback - 10);
    }
    p.prestige = Math.min(100, p.prestige + 4);
    return toast(s, `${s.ministry.ministerName} 장관에게 ${cost.toLocaleString()}G 후원 전달! 전 부서 파벌 견제 -10`);
  }

  if (action === 'suppress_heat') {
    const cost = Math.round(1600 * malfoyDisc);
    if (p.manorCash < cost) return toast(s, `수사 무마 뇌물(${cost.toLocaleString()}G)이 부족합니다.`);
    p.manorCash -= cost;
    p.heat = Math.max(0, p.heat - 22);
    return toast(s, `장관 직권으로 오러국 감찰 무마! Heat -22 즉시 경감`);
  }

  if (action === 'lobby_dept') {
    const target = deptId ?? 'treasury';
    const cost = Math.round(2000 * malfoyDisc);
    if (p.manorCash < cost) return toast(s, `인사 청탁 자금(${cost.toLocaleString()}G)이 부족합니다.`);
    p.manorCash -= cost;
    const dept = s.ministry.departments[target];
    dept.influenceByHouse[p.id] = Math.min(100, (dept.influenceByHouse[p.id] ?? 0) + 20);
    dept.fudgePushback = Math.max(5, dept.fudgePushback - 8);
    return toast(s, `장관 인사 청탁 성사! ${dept.shortName} 영향력 +20%`);
  }

  // Impeach current Minister (CK3 Acceptance Score check!)
  if (s.ministry.ministerHouseId === p.id) return toast(s, '아군 가문원 장관은 탄핵할 수 없습니다.');
  const cost = Math.round(2500 * malfoyDisc);
  if (p.manorCash < cost) return toast(s, `불신임 탄핵 공작 자금(${cost.toLocaleString()}G)이 부족합니다.`);
  p.manorCash -= cost;

  const score =
    p.seats * 8 +
    Math.round(p.standing * 0.45) +
    Math.round(s.ministry.incompetence * 0.7) +
    (s.world.ritaBlackmailed ? 18 : 0) -
    75;

  if (score >= 0) {
    const star =
      getHouseActiveAdults(s, p.id).sort((a, b) => b.stats.politics - a.stats.politics)[0] ??
      s.characters[p.headId];
    const oldName = s.ministry.ministerName;
    s.ministry.ministerName = star.name;
    s.ministry.ministerHouseId = p.id;
    s.ministry.ministerFaction = 'player';
    s.ministry.monthsToElection = 48;
    s.ministry.incompetence = Math.max(10, s.ministry.incompetence - 15);
    p.prestige = Math.min(100, p.prestige + 18);
    addNews(
      s,
      `[긴급 탄핵 가결!] ${oldName} 장관 실각 — ${star.name}(${p.name}) 신임 장관 취임!`,
      `위즌가모트 불신임안 통과(수락 점수 +${score})로 마법부 정권이 교체되었습니다!`,
      'breaking'
    );
    return toast(s, `탄핵 성공 (+${score})! ${star.name} 신임 마법부 장관 취임!`);
  }
  p.heat = Math.min(100, p.heat + 12);
  addNews(s, `[탄핵 부결] ${s.ministry.ministerName} 장관 불신임안 부결`, `${p.name}의 탄핵 시도가 실패해 장관 파벌의 경계가 커졌습니다.`, 'politics');
  return toast(s, `탄핵 부결 (점수 ${score}) — 무능도 상승·여론·의석 확보 후 재시도하십시오.`);
}

// ============================================================
// 7. SAVE / LOAD / JSON BACKUP / SCHEMA MIGRATION
// ============================================================

export interface SaveSlotMeta {
  slot: string;
  houseName: string;
  year: number;
  month: number;
  savedAt: string;
  cheatUsed: boolean;
}

const STORAGE_PREFIX = 'wizarding_houses_ck_save_';

export function saveGameToSlot(state: GameState, slot: string): void {
  try {
    const payload = JSON.stringify({
      meta: {
        slot,
        houseName: state.houses[state.playerHouseId]?.name ?? '',
        year: state.year,
        month: state.month,
        savedAt: new Date().toLocaleString('ko-KR'),
        cheatUsed: state.cheatUsed,
      },
      state,
    });
    localStorage.setItem(`${STORAGE_PREFIX}${slot}`, payload);
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadGameFromSlot(slot: string): GameState | null {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${slot}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return migrateGameState(parsed.state ?? parsed);
  } catch {
    return null;
  }
}

export function listSaveSlots(): Record<string, SaveSlotMeta | null> {
  const slots = ['autosave', 'undo', 'slot1', 'slot2', 'slot3', 'slot4', 'slot5'];
  const out: Record<string, SaveSlotMeta | null> = {};
  for (const slot of slots) {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${slot}`);
      if (!raw) {
        out[slot] = null;
      } else {
        const parsed = JSON.parse(raw);
        out[slot] = parsed.meta ?? null;
      }
    } catch {
      out[slot] = null;
    }
  }
  return out;
}

export function migrateGameState(raw: GameState): GameState | null {
  if (!raw || !raw.houses || !raw.playerHouseId || !raw.houses[raw.playerHouseId]) return null;
  raw.schemaVersion = SCHEMA_VERSION;
  for (const h of Object.values(raw.houses)) {
    if (!h.recentLedger) h.recentLedger = calculateHouseLedger(raw, h);
    if (typeof h.goblinFavor !== 'number') h.goblinFavor = 50;
    if (typeof h.wolfsbaneAuto !== 'boolean') h.wolfsbaneAuto = true;
  }
  enforceInvariants(raw);
  return raw;
}
