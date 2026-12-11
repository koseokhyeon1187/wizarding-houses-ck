import { BUSINESS_SECTORS } from '../data/worldData';
import { resolveBattle } from './combat';
import {
  calculateHouseLedger,
  enforceInvariants,
  evaluateWizengamotVote,
  getHouseActiveAdults,
  getHouseCharacters,
  getMaxGuardsForHouse,
  rollStatsForTier,
  rollTalentTier,
  syncHouseCouncilAndPower,
} from './helpers';
import { hashTurnSeed, SeededRng } from './rng';
import {
  Character,
  GameState,
  House,
  InboxItem,
  MinistryDeptId,
  NewsItem,
} from './types';

const PROCEDURAL_MALE_NAMES = ['에드워드', '세바스찬', '알렉산더', '카시안', '올리버', '율리우스', '시어도어', '아드리안', '로렌스', '가브리엘'];
const PROCEDURAL_FEMALE_NAMES = ['빅토리아', '엘리노어', '셀레스트', '비비안', '로잘린드', '클라리사', '이사벨라', '오필리아', '마거릿', '에블린'];

function pushNews(state: GameState, headline: string, summary: string, type: NewsItem['type']): void {
  const item: NewsItem = {
    id: `news_${state.turn}_${state.chronicle.length + 1}`,
    turn: state.turn,
    year: state.year,
    month: state.month,
    headline,
    summary,
    type,
  };
  state.news = [item, ...state.news].slice(0, 12);
  state.chronicle = [item, ...state.chronicle].slice(0, 200);
}

function pushInbox(state: GameState, item: Omit<InboxItem, 'id' | 'turn'>): void {
  // Avoid duplicating identical title in same turn
  if (state.inbox.some((i) => i.title === item.title && i.turn === state.turn)) return;
  state.inbox.unshift({
    ...item,
    id: `inbox_${state.turn}_${state.inbox.length + 1}_${Math.floor(Math.random() * 999)}`,
    turn: state.turn,
  });
}

function handleSuccessionIfNeeded(state: GameState, house: House, rng: SeededRng): void {
  const head = state.characters[house.headId];
  if (head && head.isAlive) return;

  const candidates = getHouseCharacters(state, house.id, true).filter(
    (c) => !c.traits.includes('disinherited') && !c.isRetainer
  );
  if (candidates.length === 0) {
    if (house.id === state.playerHouseId && !state.ending) {
      state.ending = {
        id: 'tragic_fall',
        title: '혈통의 단절 — 가문의 몰락',
        subtitle: `${house.name}의 마지막 직계·방계 후계자가 세상을 떠났습니다.`,
        summary: `${state.year}년 ${state.month}월, ${house.name}의 이름은 역사 속으로 사라졌습니다.`,
        canContinueSandbox: false,
      };
    } else if (house.id !== state.playerHouseId) {
      destroyHouse(state, house);
    }
    return;
  }

  let nextHead = house.heirId ? state.characters[house.heirId] : undefined;
  if (!nextHead || !nextHead.isAlive || nextHead.houseId !== house.id) {
    nextHead = [...candidates].sort((a, b) => b.age - a.age)[0];
  }

  house.headId = nextHead.id;
  house.shortReignMonths = 12;
  house.powerHead = Math.max(25, house.powerHead - 15);
  nextHead.role = 'none';
  nextHead.roleTargetId = undefined;

  // Partition succession splits 25% manorCash to younger siblings
  if (house.successionLaw === 'partition' && candidates.length > 1) {
    const splitCost = Math.round(house.manorCash * 0.25);
    house.manorCash = Math.max(0, house.manorCash - splitCost);
  }

  const nextHeir = candidates.find((c) => c.id !== nextHead!.id);
  house.heirId = nextHeir?.id;
  syncHouseCouncilAndPower(state, house);

  if (house.id === state.playerHouseId) {
    pushNews(
      state,
      `${house.name} 세대 교체 — ${nextHead.name} 신임 가주 취임`,
      nextHead.age < 17
        ? `미성년 가주 취임으로 원로원 섭정 체제가 개시되었습니다. (12개월 신임 적응기 적용)`
        : `신임 가주 적응기(12개월, 영향력 -15%)가 시작됩니다. 원로원 단속에 유의하십시오.`,
      'dynasty'
    );
    state.lastPauseReason = `${nextHead.name} 신임 가주 취임`;
  } else {
    void rng;
  }
}

export function destroyHouse(state: GameState, house: House): void {
  if (house.isDestroyed) return;
  house.isDestroyed = true;
  // Return Alley shares to neutral Gringotts auction pool (100% invariant)
  for (const alley of [state.alleys.diagon, state.alleys.knockturn]) {
    if (alley.shares[house.id]) {
      alley.shares['neutral'] = (alley.shares['neutral'] ?? 0) + alley.shares[house.id];
      delete alley.shares[house.id];
    }
  }
  // Reassign Wizengamot seats to allied/strongest house so 50-seat total persists
  if (house.seats > 0) {
    const recipient = Object.values(state.houses).find((h) => !h.isDestroyed && h.id !== house.id && h.isMajor);
    if (recipient) recipient.seats += house.seats;
    house.seats = 0;
  }
  pushNews(
    state,
    `[멸문 호외] ${house.name}, 역사 속으로 사라지다`,
    `${house.name}의 영지와 앨리 지분이 그린고트 공개 경매로 환원되었습니다.`,
    'breaking'
  );
  enforceInvariants(state);
}

function checkAmbitions(state: GameState, house: House): void {
  for (const amb of house.ambitions) {
    if (amb.completed) continue;
    let done = false;
    if (amb.id === 'm_1') {
      done =
        (state.ministry.departments.international.influenceByHouse[house.id] ?? 0) >= 50 ||
        (state.ministry.departments.treasury.influenceByHouse[house.id] ?? 0) >= 50;
    } else if (amb.id === 'm_2') {
      done = (state.alleys.diagon.shares[house.id] ?? 0) >= 25;
    } else if (amb.id === 'm_3') {
      done = house.powerHead >= 55;
    } else if (amb.id === 'b_1') {
      done = house.powerHead >= 50;
    } else if (amb.id === 'b_2') {
      done = (state.alleys.knockturn.shares[house.id] ?? 0) >= 25;
    } else if (amb.id === 'b_3') {
      done = house.standing >= 65;
    } else if (amb.id === 's_1') {
      done = house.businesses.some((b) => b.sector === 'S3_POTIONS' && b.level >= 3);
    } else if (amb.id === 's_2') {
      done = getHouseActiveAdults(state, house.id).length >= 5;
    } else if (amb.id === 's_3') {
      done = house.goblinFavor >= 70;
    } else if (amb.id === 'l_1') {
      done = (state.alleys.knockturn.shares[house.id] ?? 0) >= 35;
    } else if (amb.id === 'l_2') {
      done = !state.characters['bellatrix_lestrange']?.inAzkaban;
    } else if (amb.id === 'l_3') {
      done = house.guards + house.outlaws >= 45;
    } else if (amb.id === 'lo_1') {
      done = house.businesses.some((b) => b.sector === 'S2_HERBOLOGY' && b.level >= 3);
    } else if (amb.id === 'lo_2') {
      done = house.guards >= 20;
    } else if (amb.id === 'lo_3') {
      done = state.wizengamot.bills.some((b) => b.id === 'bill_herb_tariff' && b.active);
    } else if (amb.id === 'c_1') {
      done = Object.values(state.ministry.departments).some((d) => (d.influenceByHouse[house.id] ?? 0) >= 65);
    } else if (amb.id === 'c_2') {
      done = Object.values(state.ministry.foreignCooldowns).filter((c) => c > 0).length >= 1;
    } else if (amb.id === 'c_3') {
      done = state.year >= 1995 && house.heat <= 35;
    } else if (amb.id === 'bo_1') {
      done = state.year >= 1996 && Boolean(state.characters['amelia_bones']?.isAlive) && state.ministry.incompetence <= 50;
    } else if (amb.id === 'bo_2') {
      done = house.safeHouses >= 2 && house.patronusTrained;
    } else if (amb.id === 'bo_3') {
      done = state.ministry.ministerHouseId === house.id || house.seats >= 5;
    } else if (amb.id === 'w_1') {
      done = house.gringottsVault >= 5000;
    } else if (amb.id === 'w_2') {
      done = house.businesses.some((b) => b.sector === 'S5_GOODS' && b.level >= 2);
    } else if (amb.id === 'w_3') {
      done = house.guards >= 20 && (state.alleys.diagon.shares[house.id] ?? 0) >= 10;
    }

    if (done) {
      amb.completed = true;
      house.prestige = Math.min(100, house.prestige + 12);
      house.renown += 40;
      house.manorCash += 1500;
      pushNews(
        state,
        `[가문 목표 달성] ${house.name}: "${amb.title}" 완수!`,
        `보상 획득 (${amb.rewardText}) 및 명성 +40`,
        'dynasty'
      );
    }
  }
}

export function advanceOneMonth(prevState: GameState): GameState {
  const state: GameState = JSON.parse(JSON.stringify(prevState));
  state.lastPauseReason = undefined;
  state.lastToast = undefined;

  // Increment calendar
  state.turn += 1;
  state.month += 1;
  if (state.month > 12) {
    state.month = 1;
    state.year += 1;
  }

  const rng = new SeededRng(hashTurnSeed(state.turnSeed, state.turn));
  const playerHouse = state.houses[state.playerHouseId];
  const isQuarterEnd = state.month === 3 || state.month === 6 || state.month === 9 || state.month === 12;
  const isSemiAnnual = state.month === 6 || state.month === 12;

  // 1. Seasonal Market & Alley Pool adjustments
  state.alleys.diagon.monthlyPool = state.month === 9 ? 4800 : 4000;
  const darkBanActive = state.wizengamot.bills.some((b) => b.id === 'bill_dark_ban' && b.active);
  state.alleys.knockturn.monthlyPool = Math.round(
    (2500 + state.world.warTension * 25) * (darkBanActive ? 1.35 : 1.0)
  );
  if (isQuarterEnd) {
    state.alleys.diagon.quarterlyBought = 0;
    state.alleys.knockturn.quarterlyBought = 0;
  }
  if (state.alleys.diagon.seizeCooldown > 0) state.alleys.diagon.seizeCooldown -= 1;
  if (state.alleys.knockturn.seizeCooldown > 0) state.alleys.knockturn.seizeCooldown -= 1;

  for (const sector of Object.keys(state.world.marketMultipliers) as Array<keyof typeof state.world.marketMultipliers>) {
    const baseTarget =
      sector === 'S5_GOODS' && (state.month === 9 || state.world.warTension >= 60)
        ? 1.25
        : sector === 'S6_COMMERCE' && state.world.warTension >= 60
          ? 1.3
          : 1.0;
    const drift = (rng.next() - 0.5) * 0.14;
    state.world.marketMultipliers[sector] = Math.max(0.7, Math.min(1.65, Number((baseTarget + drift).toFixed(2))));
  }

  // 2. Per-House Economy, Businesses, Forces, Cooldowns, Species
  for (const house of Object.values(state.houses)) {
    if (house.isDestroyed) continue;

    // Cooldowns
    if (house.shortReignMonths > 0) house.shortReignMonths -= 1;
    if (house.feastCooldown > 0) house.feastCooldown -= 1;
    if (house.elfEscapeCooldown > 0) house.elfEscapeCooldown -= 1;

    // Patronus Guard Training countdown
    if (house.patronusTrainingMonths > 0) {
      house.patronusTrainingMonths -= 1;
      if (house.patronusTrainingMonths === 0) {
        house.patronusTrained = true;
        if (house.id === state.playerHouseId) {
          pushNews(state, '가문 사병 패트로누스 집중 훈련 완료!', '이제 디멘터 출몰 시에도 사병 전투력 페널티를 완전히 상쇄합니다.', 'species');
        }
      }
    }

    // Diplomacy cooldowns
    for (const rel of Object.values(house.diplomacy)) {
      if (rel.truceMonths > 0) rel.truceMonths -= 1;
      if (rel.raidCooldownMonths > 0) rel.raidCooldownMonths -= 1;
    }

    // Business Executive autonomous growth & damage repair
    for (const biz of house.businesses) {
      if (biz.patentedMonths > 0) biz.patentedMonths -= 1;
      if (biz.status === 'damaged') {
        biz.damagedMonths -= 1;
        if (biz.damagedMonths <= 0) {
          biz.status = 'active';
          biz.damagedMonths = 0;
        }
        continue;
      }
      if (biz.status === 'active' && biz.level < 4) {
        const exec = biz.executiveId ? state.characters[biz.executiveId] : undefined;
        const speedBase = biz.expansionMode === 'aggressive' ? 7 : biz.expansionMode === 'balanced' ? 4.5 : 2.5;
        const statBonus = exec ? Math.max(0, (exec.stats.business - 8) * 0.5) : 0;
        const legacyMult = house.legacies.alchemy_lore >= 1 ? 1.2 : 1.0;
        biz.growthProgress = Math.min(100, Math.round(biz.growthProgress + (speedBase + statBonus) * legacyMult));
      }
    }

    // Auto-maintain House Guards up to targetGuards (realistic slow recruitment: max 2/mo)
    if (house.guards < house.targetGuards && house.guards < getMaxGuardsForHouse(state, house)) {
      const recruitable = Math.min(2, house.targetGuards - house.guards);
      const cost = recruitable * 180;
      if (house.manorCash >= cost + 300) {
        house.manorCash -= cost;
        house.guards += recruitable;
      }
    }

    // Calculate & apply monthly ledger
    const ledger = calculateHouseLedger(state, house);
    house.recentLedger = ledger;
    house.manorCash += ledger.netChange;

    // Loan repayment & overdue checks
    for (const loan of house.loans) {
      loan.monthsLeft -= 1;
      const principalPay = Math.min(loan.remaining, Math.round(loan.principal / 24));
      if (house.manorCash >= principalPay) {
        house.manorCash -= principalPay;
        loan.remaining -= principalPay;
        loan.missedMonths = 0;
        house.goblinFavor = Math.min(100, house.goblinFavor + 0.5);
      } else {
        loan.missedMonths += 1;
        house.goblinFavor = Math.max(0, house.goblinFavor - 8);
        if (loan.missedMonths >= 3 && loan.collateralAlley && loan.collateralPct) {
          const alley = state.alleys[loan.collateralAlley];
          const seized = Math.min(alley.shares[house.id] ?? 0, loan.collateralPct);
          if (seized > 0) {
            alley.shares[house.id] = (alley.shares[house.id] ?? 0) - seized;
            alley.shares['neutral'] = (alley.shares['neutral'] ?? 0) + seized;
            loan.remaining = 0;
            if (house.id === state.playerHouseId) {
              pushNews(state, '그린고트 담보 압류 집행!', `3개월 연체로 ${alley.name} 지분 ${seized}%가 회수되었습니다.`, 'economy');
            }
          }
        }
      }
    }
    house.loans = house.loans.filter((l) => l.remaining > 0 && l.monthsLeft > 0);

    // 0G Cash Deficit Emergency Auto-Liquidation (Prevents Zombie Turn!)
    if (house.manorCash < 0) {
      if (house.id === state.playerHouseId) {
        // Auto-release excess outlaws first to stop bleeding
        if (house.outlaws > 0) {
          const cut = Math.min(house.outlaws, 5);
          house.outlaws -= cut;
        }
        pushInbox(state, {
          category: 'deficit',
          urgent: true,
          title: '긴급 재정 적자 경보 — 비상 회생 조치 필요',
          body: `저택 현금이 적자(${house.manorCash.toLocaleString()}G)에 빠졌습니다. 그린고트 안전 금고(${house.gringottsVault.toLocaleString()}G)에서 인출하거나 긴축 조치를 선택하십시오.`,
          options: [
            { id: 'deficit_withdraw', label: '그린고트 금고에서 2,000G 긴급 인출', preview: '저택 현금 보전 (수수료 적용)', tone: 'gold' },
            { id: 'deficit_disband', label: '사병·용병 절반 감축 및 긴축', preview: '월 유지비 즉시 대폭 절감', tone: 'neutral' },
            { id: 'deficit_sell_alley', label: '보유 앨리 지분 2% 급매 (중립 풀)', preview: '즉시 현금 +2,600G 확보', tone: 'crimson' },
          ],
        });
        state.lastPauseReason = '저택 재정 적자 경보';
      } else {
        // AI pulls from Gringotts automatically
        const need = Math.min(house.gringottsVault, Math.abs(house.manorCash) + 800);
        house.gringottsVault -= need;
        house.manorCash += need;
      }
    }

    // Heat natural decay + Outlaw Heat generation
    const outlawHeat = Math.floor(house.outlaws / 10) * 1.5;
    const dmleBonus = (state.ministry.departments.dmle.influenceByHouse[house.id] ?? 0) >= 65 ? 3 : 0;
    const legacyHeatDecay = house.legacies.shadow_vein >= 2 ? 2 : 0;
    const ministryBias =
      state.ministry.incompetence >= 50 && house.faction === 'voldemort' ? 0.6 : 1.0;
    const heatDelta = outlawHeat * ministryBias - (2 + dmleBonus + legacyHeatDecay);
    house.heat = Math.max(0, Math.min(100, Math.round(house.heat + heatDelta)));

    // House-Elf harsh treatment leak risk (unless Elf Welfare bill active)
    const elfBill = state.wizengamot.bills.some((b) => b.id === 'bill_elf_welfare' && b.active);
    if (house.id === state.playerHouseId && house.houseElves > 0 && house.elfTreatment === 'harsh' && !elfBill && rng.chance(0.04)) {
      house.standing = Math.max(0, house.standing - 5);
      house.heat = Math.min(100, house.heat + 6);
      pushNews(state, `${house.name} 집요정 비밀 유출 스캔들!`, '가혹한 대우에 반발한 집요정이 가문 내부 정보를 흘렸습니다. (여론 -5, Heat +6)', 'species');
    }

    // Renown passive drip
    house.renown += house.isMajor ? 2 : 1;
    syncHouseCouncilAndPower(state, house);
  }

  // 3. Character Aging, Coming of Age (17yo), Marriage, Birth Caps, Elder 4-Stage Health, Injuries, Werewolf
  for (const ch of Object.values(state.characters)) {
    if (!ch.isAlive) continue;

    if (ch.roleCooldown > 0) ch.roleCooldown -= 1;
    if (ch.birthCooldown > 0) ch.birthCooldown -= 1;
    if (ch.recruitCooldown > 0) ch.recruitCooldown -= 1;

    // Injury recovery
    if (ch.injury !== 'none') {
      ch.injuryMonths -= 1;
      if (ch.injuryMonths <= 0) {
        ch.injury = 'none';
        ch.injuryMonths = 0;
      }
    }

    // Prisoner long-term hoarding penalty (anti-exploit every 6 months!)
    if (ch.imprisonedByHouseId) {
      ch.imprisonedMonths += 1;
      if (ch.imprisonedMonths > 0 && ch.imprisonedMonths % 6 === 0 && ch.imprisonedByHouseId === state.playerHouseId) {
        playerHouse.heat = Math.min(100, playerHouse.heat + 8);
        pushInbox(state, {
          category: 'prisoner',
          urgent: true,
          relatedCharId: ch.id,
          relatedHouseId: ch.houseId,
          title: `[전투 관리인 보고] 장기 포로 ${ch.name} 억류 위험 (${ch.imprisonedMonths}개월)`,
          body: `${ch.name}의 가문이 구출 작전과 오러국 수색 청원을 준비 중입니다! 안전 가옥 위치 노출과 Heat 상승을 막으려면 처분을 결재하십시오.`,
          options: [
            { id: 'prisoner_ransom', label: '몸값 2,500G 받고 석방', preview: '현금 +2,500G · 안전 가옥 부담 해소', tone: 'gold' },
            { id: 'prisoner_hook', label: '강한 약점(Strong Hook) 서약 후 석방', preview: '상대 가문 의석 표결 강제 가능', tone: 'emerald' },
            { id: 'prisoner_auror', label: '마법부 오러국(아즈카반) 인계', preview: 'Heat -15 · 위신 +8 · 아즈카반 수감', tone: 'neutral' },
            { id: 'prisoner_execute', label: '비밀 처형 (영구 제거)', preview: 'Heat +35 · 상대 가문 영구 혈통 원한!', tone: 'crimson' },
          ],
        });
      }
    }

    // Werewolf full moon check if wolfsbaneAuto is OFF
    if (
      ch.houseId === state.playerHouseId &&
      ch.traits.includes('werewolf') &&
      !ch.inAzkaban &&
      !ch.imprisonedByHouseId &&
      !playerHouse.wolfsbaneAuto &&
      rng.chance(0.3)
    ) {
      if (!ch.traits.includes('werewolf_exposed')) ch.traits.push('werewolf_exposed');
      playerHouse.standing = Math.max(0, playerHouse.standing - 10);
      pushNews(state, `[보름달 사고] ${ch.name}의 늑대인간 정체 노출!`, '울프스베인 마법약 미공급으로 사고가 발생해 비밀이 폭로되었습니다.', 'species');
    }

    // Annual birthday in September
    if (state.month === 9) {
      ch.age += 1;
      // Coming of Age at 17 (Automatic — NO child-rearing micro!)
      if (ch.age === 17 && ch.houseId === state.playerHouseId) {
        pushNews(
          state,
          `[성인 합류] ${ch.name}(${ch.tier}급)이 호그와트를 마치고 가문에 합류했습니다`,
          `결투 ${ch.stats.duel} · 정치 ${ch.stats.politics} · 경영 ${ch.stats.business} — 이제 위임 직책과 전투에 투입할 수 있습니다.`,
          'dynasty'
        );
      }

      // Elder 4-stage Health Progression (healthy -> frail -> critical -> dead)
      if (ch.age >= 70 && ch.health === 'healthy' && rng.chance(0.28)) {
        ch.health = 'frail';
        if (ch.houseId === state.playerHouseId) {
          pushNews(state, `[건강 예고] ${ch.name} (${ch.age}세) — 건강 '쇠약' 단계 진입`, '후계자와 원로원 직책을 미리 점검하십시오.', 'dynasty');
        }
      } else if (ch.health === 'frail' && ch.age >= 74 && rng.chance(0.32)) {
        ch.health = 'critical';
        if (ch.houseId === state.playerHouseId) {
          pushNews(state, `[위독 경보] ${ch.name} (${ch.age}세) — 임종이 가까워졌습니다`, '후계 승계 및 금고 정리를 준비하십시오.', 'dynasty');
          if (ch.id === playerHouse.headId) state.lastPauseReason = `가주 ${ch.name} 위독`;
        }
      } else if (ch.health === 'critical' && rng.chance(0.45)) {
        ch.isAlive = false;
        ch.health = 'dead';
        if (ch.houseId === state.playerHouseId) {
          pushNews(state, `[부고] ${ch.name} (${ch.age}세) 노환으로 별세`, `${playerHouse.name}에 깊은 애도가 이어집니다.`, 'dynasty');
        }
        // Post-1998 key independent NPC auto-succession (never leaves empty shell!)
        if (ch.houseId === 'independent') {
          replaceFallenKeyNpc(state, ch, rng);
        }
      }

      // Probabilistic Marriage Proposal (Medieval Total War style — NOT mandatory!)
      if (
        ch.houseId === state.playerHouseId &&
        ch.age >= 20 &&
        ch.age <= 34 &&
        !ch.spouseId &&
        !ch.inAzkaban &&
        !ch.imprisonedByHouseId &&
        !ch.isRetainer &&
        rng.chance(0.14)
      ) {
        const partnerHouse = rng.pick(
          Object.values(state.houses).filter((h) => !h.isDestroyed && h.id !== state.playerHouseId)
        );
        if (partnerHouse) {
          pushInbox(state, {
            category: 'marriage',
            urgent: false,
            relatedCharId: ch.id,
            relatedHouseId: partnerHouse.id,
            title: `[혼담 제의] ${partnerHouse.name}에서 ${ch.name}에게 혼담을 청했습니다`,
            body: `${partnerHouse.name}(${partnerHouse.regionName})의 방계 인물이 정략결혼과 지참금 1,200G를 제안했습니다. 승낙 시 양 가문 우호도와 동맹 기반이 크게 상승합니다.`,
            options: [
              { id: 'marriage_accept', label: '혼담 승낙 (지참금 +1,200G · 관계 +35)', preview: '동맹 강화 · 향후 후계 출산 가능', tone: 'gold' },
              { id: 'marriage_decline', label: '정중히 거절 (독신 유지)', preview: '현재 가문 활동 집중', tone: 'neutral' },
            ],
          });
        }
      }
    }

    // Controlled Births (Hard Cap: 1-3 kids per couple [Weasley 5], 24-36mo cooldown, 10-12 active house cap)
    if (
      ch.gender === 'F' &&
      ch.spouseId &&
      ch.age >= 20 &&
      ch.age <= 39 &&
      ch.birthCooldown === 0 &&
      !ch.inAzkaban &&
      !ch.imprisonedByHouseId &&
      state.houses[ch.houseId]
    ) {
      const h = state.houses[ch.houseId];
      const maxKids = h.id === 'weasley' ? 5 : 3;
      const houseAlive = getHouseCharacters(state, h.id, true).length;
      const maxPop = h.id === 'weasley' ? 14 : 11;
      if (ch.childrenCount < maxKids && houseAlive < maxPop && rng.chance(0.035)) {
        const childGender = rng.chance(0.5) ? 'M' : 'F';
        const childTier = rollTalentTier(rng);
        const childStats = rollStatsForTier(childTier, rng);
        const childFirst = rng.pick(childGender === 'M' ? PROCEDURAL_MALE_NAMES : PROCEDURAL_FEMALE_NAMES);
        const surname = h.name.replace(' 가문', '');
        const childId = `gen_${h.id}_${state.turn}_${rng.int(100, 999)}`;
        state.characters[childId] = {
          id: childId,
          name: `${childFirst} ${surname}`,
          enName: `${childFirst} ${h.enName.replace('House ', '')}`,
          houseId: h.id,
          gender: childGender,
          birthYear: state.year,
          age: 0,
          tier: childTier,
          stats: childStats,
          role: 'none',
          roleCooldown: 0,
          loyalty: 85,
          loyaltyReasons: [{ label: '가문 직계 혈통', delta: 85 }],
          health: 'healthy',
          injury: 'none',
          injuryMonths: 0,
          imprisonedMonths: 0,
          inAzkaban: false,
          traits: ch.traits.includes('veela_blood') ? ['veela_blood'] : [],
          isCanon: false,
          isHeadCandidate: true,
          parentIds: [ch.id, ch.spouseId],
          childrenCount: 0,
          birthCooldown: 0,
          isAlive: true,
          recruitStep: 0,
          recruitCooldown: 0,
          ideology: h.ideology,
          merit: 0,
          ministryRank: 0,
          salary: 0,
        };
        ch.childrenCount += 1;
        ch.birthCooldown = rng.int(24, 36);
        if (h.id === state.playerHouseId) {
          pushNews(state, `[경사] ${h.name}에 새 후손 ${childFirst} ${surname} 탄생!`, `타고난 잠재 등급: ${childTier}급 (17세에 자동 성인 합류)`, 'dynasty');
        }
      }
    }
  }

  // Check succession for all houses
  for (const house of Object.values(state.houses)) {
    if (!house.isDestroyed) handleSuccessionIfNeeded(state, house, rng);
  }

  // 4. Quarterly Business Executive Reports & Centaur Herbology Event
  if (isQuarterEnd && !playerHouse.underground) {
    const leadBiz = playerHouse.businesses[0];
    if (leadBiz) {
      const exec = leadBiz.executiveId ? state.characters[leadBiz.executiveId] : undefined;
      pushInbox(state, {
        category: 'business_report',
        urgent: false,
        relatedBusinessId: leadBiz.id,
        title: `[분기 실적 보고] ${leadBiz.name} (Lv.${leadBiz.level})`,
        body: `경영인 ${exec?.name ?? '임시 대리인'}이(가) 분기 보고를 올렸습니다. 현재 월 순수익 +${leadBiz.monthlyProfit.toLocaleString()}G, 자율 확장 진행도 ${leadBiz.growthProgress}%. 향후 방향을 지시하십시오.`,
        options: [
          { id: 'biz_fund', label: '확장 자금 1,000G 추가 투입 (성장 +25%)', preview: '현금 -1,000G · 다음 단계 승급 가속', tone: 'gold' },
          { id: 'biz_dividend', label: '분기 특별 배당 회수 (+700G)', preview: '현금 +700G · 성장 -10%', tone: 'emerald' },
          { id: 'biz_steady', label: '현 기조 유지 (보고 승인)', preview: '비용 없음 · 안정 운영', tone: 'neutral' },
        ],
      });
    }

    // Centaur boundary event for Herbology houses
    if (playerHouse.businesses.some((b) => b.sector === 'S2_HERBOLOGY' && b.status === 'active') && rng.chance(0.22)) {
      pushInbox(state, {
        category: 'species',
        urgent: false,
        title: '[종족 이벤트] 금지된 숲 외곽 켄타우로스 무리와 마찰',
        body: '약초 재배지를 확장하던 경영인이 켄타우로스 영역과 충돌했습니다. 영역을 존중할지, 강행 채집할지 결재하십시오.',
        options: [
          { id: 'centaur_respect', label: '영역 존중 & 천문학 교류 (희귀 약초 확보)', preview: '현금 +600G · 여론 +5 · 위기 예언 힌트', tone: 'emerald' },
          { id: 'centaur_push', label: '사병 동원 강행 채집', preview: '현금 +1,400G · 단, 농장 습격 위험 & 여론 -6', tone: 'crimson' },
        ],
      });
    }
  }

  // 5. Ministry of Magic: Fudge Pushback, Incompetence, 4-year Election, Heat Impeachment, Auror Raid
  for (const k of Object.keys(state.ministry.foreignCooldowns) as Array<keyof typeof state.ministry.foreignCooldowns>) {
    if (state.ministry.foreignCooldowns[k] > 0) state.ministry.foreignCooldowns[k] -= 1;
  }
  for (const dept of Object.values(state.ministry.departments)) {
    if (dept.actionCooldown > 0) dept.actionCooldown -= 1;
    const pInf = dept.influenceByHouse[state.playerHouseId] ?? 0;
    // Fudge & rival faction steady erosion at Lv.2+
    if (pInf >= 25) {
      const legacyShield = playerHouse.legacies.wizengamot_blood >= 2 ? 0.75 : 1.0;
      const erosion = Math.round((dept.fudgePushback / 25) * legacyShield);
      dept.influenceByHouse[state.playerHouseId] = Math.max(10, pInf - (isQuarterEnd ? erosion : 0));
    }
    if (dept.playerEnvoyId) {
      const envoy = state.characters[dept.playerEnvoyId];
      if (!envoy || !envoy.isAlive || envoy.inAzkaban || envoy.imprisonedByHouseId) {
        dept.playerEnvoyId = undefined;
      } else {
        envoy.merit = Math.min(100, envoy.merit + 3);
      }
    }
  }

  // Ministry Incompetence progression
  const incGain = state.world.voldemortResurrected ? (isQuarterEnd ? 6 : 1) : isQuarterEnd ? 1 : 0;
  const ministerSuppression = state.ministry.ministerHouseId === state.playerHouseId ? 2 : 0;
  state.ministry.incompetence = Math.max(0, Math.min(100, state.ministry.incompetence + incGain - ministerSuppression));

  // Dementors defect at Incompetence >= 55%
  if (!state.world.dementorsDefected && state.ministry.incompetence >= 55 && state.world.voldemortResurrected) {
    state.world.dementorsDefected = true;
    pushNews(
      state,
      '[종족 호외] 아즈카반 디멘터 대거 이탈 — 볼드모트 진영 합류!',
      '영국 전역에 음산한 안개가 깔립니다. 패트로누스 훈련이나 A/B급 정예 없이 교전 시 전투력이 -20% 하락합니다.',
      'species'
    );
  }

  // Player Minister Heat >= 50 impeachment check
  if (state.ministry.ministerHouseId === state.playerHouseId && playerHouse.heat >= 50) {
    state.ministry.ministerHouseId = 'independent';
    state.ministry.ministerName = '루퍼스 스크림저';
    state.ministry.ministerFaction = 'bureaucrats';
    playerHouse.standing = Math.max(0, playerHouse.standing - 15);
    pushNews(
      state,
      `[긴급 탄핵] ${playerHouse.name} 마법부 장관 불신임 가결!`,
      '가문의 높은 Heat(50+)와 불법 의혹이 폭로되어 야당 연합이 장관 탄핵을 통과시켰습니다.',
      'politics'
    );
  }

  // 4-year Minister election countdown
  state.ministry.monthsToElection -= 1;
  if (state.ministry.monthsToElection <= 0) {
    state.ministry.monthsToElection = 48;
    const playerEligible =
      Object.values(state.ministry.departments).some((d) => (d.influenceByHouse[state.playerHouseId] ?? 0) >= 65) ||
      state.wizengamot.elderSeatSeatsHeldByPlayer > 0;
    if (playerEligible && playerHouse.heat < 45) {
      pushInbox(state, {
        category: 'ministry',
        urgent: true,
        title: '[4년 정기 선거] 영국 마법부 장관 선거 출마 결재',
        body: `아군 가문이 차기 마법부 장관 후보 자격을 갖췄습니다! 당선 시 법안 우선권·무능도 매월 -2% 억제 특권을 얻지만, 볼드모트 암살 최우선 표적이 됩니다.`,
        options: [
          { id: 'minister_run', label: '장관 선거 출마 (선거 자금 3,000G)', preview: '여론+의석 합산 투표로 당선 도전', tone: 'gold' },
          { id: 'minister_skip', label: '출마 포기 (실리 보존)', preview: '기존 체제파/개혁파 장관 선출', tone: 'neutral' },
        ],
      });
      state.lastPauseReason = '영국 마법부 장관 정기 선거';
    } else {
      state.ministry.ministerName = state.ministry.incompetence >= 70 ? '파이어스 시크니스' : '루퍼스 스크림저';
      state.ministry.ministerFaction = state.ministry.incompetence >= 70 ? 'purebloods' : 'bureaucrats';
      pushNews(state, `[마법부 선거] ${state.ministry.ministerName}, 신임 영국 마법부 장관 취임`, '위즌가모트와 관료파 표결로 차기 장관이 확정되었습니다.', 'politics');
    }
  }

  // Auror Raid check if Heat >= threshold (75 normal, 60 with Auror Warrant bill)
  const aurorThreshold = state.wizengamot.bills.some((b) => b.id === 'bill_auror_warrant' && b.active) ? 60 : 75;
  state.ministry.aurorRaidAlert = playerHouse.heat >= aurorThreshold - 10;
  if (playerHouse.heat >= aurorThreshold && state.turn - state.world.lastMajorCrisisTurn >= 3) {
    state.world.lastMajorCrisisTurn = state.turn;
    const fine = Math.round(playerHouse.manorCash * 0.25) + 1200;
    playerHouse.manorCash = Math.max(0, playerHouse.manorCash - fine);
    playerHouse.outlaws = Math.floor(playerHouse.outlaws * 0.5);
    playerHouse.heat = Math.max(20, playerHouse.heat - 25);
    pushNews(
      state,
      `[오러국 압수수색] ${playerHouse.name} 저택·불법 용병 전격 단속!`,
      `높은 Heat로 오러국이 급습해 벌금 ${fine.toLocaleString()}G 부과 및 불법 용병 절반이 해산되었습니다.`,
      'war'
    );
    state.lastPauseReason = '마법부 오러국 압수수색 발동';
  }

  // 6. Wizengamot Semi-Annual Session (June & December) + Anti-Clustering Rotation
  for (const bill of state.wizengamot.bills) {
    if (bill.cooldown > 0) bill.cooldown -= 1;
  }
  if (isSemiAnnual && !state.wizengamot.activeVote) {
    const eligible = state.wizengamot.bills.filter(
      (b) =>
        b.cooldown === 0 &&
        !(b.category === 'species' && state.wizengamot.lastCategoryVoted === 'species')
    );
    if (eligible.length > 0) {
      const picked = rng.pick(eligible);
      const isRepeal = picked.active;
      state.wizengamot.activeVote = evaluateWizengamotVote(state, picked, isRepeal, 'yes', 0);
      state.lastPauseReason = `위즌가모트 정기 회기 표결: ${picked.name}`;
      pushNews(
        state,
        `[위즌가모트 회기] "${picked.name}" ${isRepeal ? '폐지안' : '제정안'} 상정`,
        `${picked.effectSummary} — [정치] 탭에서 찬반 투표와 로비를 진행하십시오.`,
        'politics'
      );
    }
  }

  // Rare Wizengamot Elder Seat Special Election (high prestige/merit feat)
  if (!state.wizengamot.elderSeatVoteOpen && state.wizengamot.elderSeatSeatsHeldByPlayer === 0 && playerHouse.prestige >= 88 && state.turn >= 24 && rng.chance(0.05)) {
    const star = getHouseActiveAdults(state, state.playerHouseId).sort((a, b) => b.stats.politics - a.stats.politics)[0];
    if (star) {
      state.wizengamot.elderSeatVoteOpen = true;
      state.wizengamot.elderSeatCandidateId = star.id;
      pushNews(state, `[극희박 영예] ${star.name}, 위즌가모트 종신 원로위원 후보 추천!`, '[정치] 탭에서 위원 설득 투표를 통과하면 영구 의석 +1을 획득합니다.', 'politics');
    }
  }

  // 7. Intel Ops Resolution & Press Cooldown
  if (state.world.pressCooldown > 0) state.world.pressCooldown -= 1;
  const remainingOps = [];
  for (const op of state.world.activeIntelOps) {
    op.monthsLeft -= 1;
    if (op.monthsLeft <= 0) {
      const target = state.houses[op.targetHouseId];
      if (target) {
        if (op.type === 'intel') {
          const cur = playerHouse.intelLevels[target.id] ?? 0;
          playerHouse.intelLevels[target.id] = Math.min(3, cur + 1) as 0 | 1 | 2 | 3;
          pushNews(state, `[첩보 완료] ${target.name} 정보 수준 Lv.${playerHouse.intelLevels[target.id]} 달성`, '이제 상대의 자산·병력·비밀을 더 정밀하게 열람할 수 있습니다.', 'politics');
        } else if (op.type === 'hook') {
          playerHouse.hooks[target.id] = rng.chance(0.4) ? 'strong' : 'weak';
          pushNews(state, `[약점 확보] ${target.name}의 치명적 비밀(${playerHouse.hooks[target.id] === 'strong' ? '강한 약점' : '약한 약점'}) 입수!`, '위즌가모트 표결 강제나 외교 협상에 활용할 수 있습니다.', 'politics');
        }
      }
    } else {
      remainingOps.push(op);
    }
  }
  state.world.activeIntelOps = remainingOps;

  // 8. Canon Timeline Events (1993 Sirius, 1994 Quidditch World Cup, 1994-95 Triwizard, Voldemort Resurrection, Grindelwald)
  runWorldTimelineEvents(state, rng);

  // 9. Incoming Threats Resolution & AI Rival Raid Warnings (after 12-month Grace Year!)
  processIncomingThreats(state, rng);

  // 10. Check Ambitions & 4 Endings
  checkAmbitions(state, playerHouse);
  checkEndings(state);
  enforceInvariants(state);

  return state;
}

function replaceFallenKeyNpc(state: GameState, fallen: Character, rng: SeededRng): void {
  const newId = `succ_${fallen.id}_${state.turn}`;
  const tier = rollTalentTier(rng);
  const effectiveTier = tier === 'Squib' || tier === 'D' ? 'B' : tier;
  state.characters[newId] = {
    ...fallen,
    id: newId,
    name: `${rng.pick(PROCEDURAL_MALE_NAMES)} (후임)`,
    enName: `Successor of ${fallen.enName}`,
    birthYear: state.year - 36,
    age: 36,
    tier: effectiveTier,
    stats: rollStatsForTier(effectiveTier, rng),
    health: 'healthy',
    injury: 'none',
    isAlive: true,
    isCanon: false,
    note: `${fallen.name} 퇴장 후 자리를 승계한 차세대 인물`,
  };
}

function runWorldTimelineEvents(state: GameState, rng: SeededRng): void {
  const playerHouse = state.houses[state.playerHouseId];

  // 1993-07 Sirius Black Breakout
  if (!state.world.siriusBreakoutDone && state.year >= 1993 && state.month >= 7) {
    state.world.siriusBreakoutDone = true;
    const sirius = state.characters['sirius_black'];
    if (sirius && sirius.inAzkaban) {
      sirius.inAzkaban = false;
      pushNews(state, '[호외] 시리우스 블랙, 사상 최초로 아즈카반 탈옥!', '디멘터가 영국 전역에 배치되며 블랙 가문과 마법부가 발칵 뒤집혔습니다.', 'breaking');
    }
  }

  // 1994-08 Quidditch World Cup & Dark Mark Riot
  if (!state.world.quidditchWorldCupDone && state.year === 1994 && state.month === 8) {
    state.world.quidditchWorldCupDone = true;
    state.world.warTension = Math.min(100, state.world.warTension + 14);
    state.world.marketMultipliers.S4_FLOO = 1.45;
    state.world.marketMultipliers.S5_GOODS = 1.4;
    pushNews(state, '[국제 호외] 1994 퀴디치 월드컵 성황 & 어둠의 표식 소동!', '플루·물품 매출이 급등했으나, 경기장 상공에 어둠의 표식이 떠올라 영국이 불안에 휩싸였습니다.', 'breaking');
  }

  // 1994-11 Triwizard Tournament
  if (!state.world.triwizardDone && state.year === 1994 && state.month === 11) {
    state.world.triwizardDone = true;
    state.ministry.foreignCooldowns.france = 0;
    state.ministry.foreignCooldowns.germany = 0;
    pushNews(state, '[국제 호외] 호그와트 트리위저드 시합 개막 — 프랑스·동유럽 사절단 방영', '해외 마법부 지원 쿨다운이 초기화되었습니다. 볼드모트 부활 전조가 짙어집니다.', 'politics');
  }

  // Voldemort Resurrection Countdown (~48 months if unchecked -> mid 1995)
  if (!state.world.voldemortResurrected && !state.world.voldemortDefeated) {
    state.world.voldemortProgress = Math.min(100, state.world.voldemortProgress + 2.1);
    if (state.world.voldemortProgress >= 100) {
      state.world.voldemortResurrected = true;
      state.world.warTension = Math.min(100, state.world.warTension + 35);
      state.world.lastMajorCrisisTurn = state.turn;
      state.lastPauseReason = '어둠의 마왕 볼드모트 부활!';
      pushNews(
        state,
        '[긴급 호외] 어둠의 마왕 볼드모트(S급) 부활! 순혈주의 소요 사태 개시!',
        '죽음을 먹는 자들이 재집결하며 테러·암살·임페리우스 회유 공작이 시작됩니다. 덤블도어와 기사단은 초반 수세에 몰렸습니다.',
        'breaking'
      );
      pushInbox(state, {
        category: 'crisis',
        urgent: true,
        title: '[중대 분기] 어둠의 마왕의 비밀 사절이 저택에 도착했습니다',
        body: `볼드모트 경이 부활해 ${playerHouse.name}에 입장을 요구합니다. 가담 시 [어둠의 표식]이 각인되며, 거절 시 저항/중립 노선을 걷게 됩니다.`,
        options: [
          { id: 'vold_resist', label: '거절 — 중립 또는 불사조 기사단 노선 유지', preview: '명예·여론 보존 · 단, 테러/암살 표적 위험', tone: 'emerald' },
          { id: 'vold_join', label: '볼드모트 진영 공식 가담 ([어둠의 표식] 각인)', preview: '어둠 지원 획득 · 가족 반발 & 전후 청문회 리스크', tone: 'crimson' },
        ],
      });
    }
  }

  // Post-Resurrection events (Azkaban breakout, Amelia Bones dynamic alt-history, Giants, Imperius)
  if (state.world.voldemortResurrected && !state.world.voldemortDefeated) {
    state.world.warTension = Math.min(100, state.world.warTension + 1);

    // Azkaban Mass Breakout (6 months post-resurrection)
    if (!state.world.azkabanMassBreakoutDone && state.world.warTension >= 62) {
      state.world.azkabanMassBreakoutDone = true;
      for (const id of ['bellatrix_lestrange', 'rodolphus_lestrange', 'rabastan_lestrange', 'antonin_dolohov']) {
        if (state.characters[id]) state.characters[id].inAzkaban = false;
      }
      pushNews(state, '[긴급 호외] 아즈카반 집단 탈옥! 벨라트릭스·돌로호프 등 정예 복귀!', '레스트랭 가문과 죽음을 먹는 자들의 전투력이 급상승했습니다.', 'war');
    }

    // Dynamic Alt-History: Amelia Bones Assassination Attempt
    if (!state.world.bonesAssassinationChecked && state.ministry.incompetence >= 42) {
      state.world.bonesAssassinationChecked = true;
      const amelia = state.characters['amelia_bones'];
      const bonesHouse = state.houses['bones'];
      if (amelia && amelia.isAlive) {
        const survived =
          (state.playerHouseId === 'bones' && bonesHouse.guards >= 15 && bonesHouse.safeHouses >= 2) ||
          rng.chance(0.25);
        if (survived) {
          state.ministry.incompetence = Math.max(15, state.ministry.incompetence - 15);
          pushNews(
            state,
            '[대체 역사!] 아멜리아 본즈, 볼드모트 측 암살 습격 격퇴 성공!',
            '본즈 국장이 생존하면서 마법부 무능화가 크게 억제되고 차기 장관 유력 후보로 급부상했습니다!',
            'breaking'
          );
        } else {
          amelia.isAlive = false;
          amelia.health = 'dead';
          state.ministry.incompetence = Math.min(100, state.ministry.incompetence + 14);
          pushNews(
            state,
            '[충격 부고] 아멜리아 본즈 DMLE 국장, 저택에서 암살당하다',
            '마법부 치안이 급속도로 무너지고 있습니다. (마법부 무능도 +14%)',
            'war'
          );
        }
      }
    }

    // Giant Envoy Race (northern mountain giants)
    if (!state.world.giantEnvoyActive && state.world.giantAlignedTo === 'none' && state.world.warTension >= 58) {
      state.world.giantEnvoyActive = true;
      pushInbox(state, {
        category: 'species',
        urgent: false,
        title: '[종족 외교] 북부 산악 거인족 사절단 파견 경쟁',
        body: '볼드모트 측과 기사단 모두 북부 거인 부족에 사절을 보내고 있습니다. 막대한 선물을 보내 아군 공성 돌파 지원(저택 습격 2회용, 도심 투입 불가)을 확보하시겠습니까?',
        options: [
          { id: 'giant_bribe', label: '사절단 및 선물 5,000G 파견 (거인 지원 2회 확보)', preview: '현금 -5,000G · 저택 공성 방어 무효화 + 화력 50 (Heat+12)', tone: 'gold' },
          { id: 'giant_ignore', label: '거인 포섭 포기 (여론·예산 보존)', preview: '볼드모트 측 포섭 가능성 상승', tone: 'neutral' },
        ],
      });
    }

    // Imperius Subversion attempt on player's council/envoy (with detectable suspicion mark!)
    if (playerHouse.faction !== 'voldemort' && state.turn % 9 === 0 && rng.chance(0.35)) {
      const targetChar = getHouseActiveAdults(state, state.playerHouseId).find(
        (c) => c.id !== playerHouse.headId && !c.traits.includes('imperiused')
      );
      if (targetChar) {
        targetChar.traits.push('imperiused', 'imperius_suspected');
        pushNews(
          state,
          `[내부 이상 징후] ${targetChar.name}의 행동이 부자연스럽습니다`,
          '임페리우스 저주 세뇌가 의심됩니다. [가문] 탭에서 내부 보안 조사 후 성 뭉고 치료나 역정보 공작을 선택하십시오.',
          'war'
        );
      }
    }
  }

  // Grindelwald Nurmengard Breakout Endgame Crisis (3-way war: automatically hostile to Voldemort!)
  if (!state.world.grindelwaldTriggered && !state.world.grindelwaldDefeated) {
    const darkBillsCount = state.wizengamot.bills.filter((b) => b.active && b.proIdeologies.includes('dark')).length;
    const trigger1 = state.world.voldemortResurrected && state.ministry.incompetence >= 70 && state.world.warTension >= 80;
    const trigger2 = darkBillsCount >= 3 && state.year >= 1996;
    if (trigger1 || trigger2) {
      state.world.grindelwaldTriggered = true;
      state.world.lastMajorCrisisTurn = state.turn;
      state.lastPauseReason = '겔러트 그린델왈드(S급) 뉴멘가드 탈옥!';
      pushNews(
        state,
        '[초대형 호외] 겔러트 그린델왈드(S급) 뉴멘가드 탈옥 — 성도(Acolytes) 대륙 소집!',
        '그린델왈드는 볼드모트와도 상호 적대(삼파전) 상태입니다! 독일·프랑스 마법부 공조 또는 어부지리 외교가 필요합니다.',
        'breaking'
      );
      pushInbox(state, {
        category: 'crisis',
        urgent: true,
        title: '[대륙 위기] 그린델왈드의 성도(Acolytes) 영국 상륙 임박',
        body: '뉴멘가드 봉인이 붕괴하며 그린델왈드가 대륙 병력을 소집했습니다. 볼드모트와도 서로 충돌하는 삼파전 속에서 가문의 노선을 결재하십시오.',
        options: [
          { id: 'grind_fight', label: '국제 연합 항전 (독일·프랑스 공조)', preview: '해외 지원 쿨다운 초기화 · 격퇴 시 전설 위신', tone: 'emerald' },
          { id: 'grind_ally', label: '"더 큰 선을 위하여" 그린델왈드 내통', preview: '진영 전환 · 라이벌 숙청 · 단, 영국 전역 적대', tone: 'crimson' },
          { id: 'grind_profit', label: '중립 전시 폭리 (양측에 장비 매각)', preview: '현금 +4,000G · 전후 정치 보복 위험', tone: 'gold' },
        ],
      });
    }
  }
}

function processIncomingThreats(state: GameState, rng: SeededRng): void {
  const playerHouse = state.houses[state.playerHouseId];

  // Resolve countdown of existing incoming threats
  const nextThreats = [];
  for (const threat of state.world.incomingThreats) {
    threat.monthsUntilHit -= 1;
    if (threat.monthsUntilHit <= 0) {
      const attacker = state.houses[threat.attackerHouseId] ?? Object.values(state.houses).find((h) => h.faction === 'voldemort') ?? playerHouse;
      const defSquad = playerHouse.defensePresetIds
        .map((id) => state.characters[id])
        .filter((c): c is Character => Boolean(c && c.isAlive && !c.inAzkaban && !c.imprisonedByHouseId));
      if (playerHouse.headInCombat && state.characters[playerHouse.headId]?.isAlive) {
        defSquad.unshift(state.characters[playerHouse.headId]);
      }
      const atkSquad = getHouseActiveAdults(state, attacker.id).slice(0, 3);
      const report = resolveBattle(
        state,
        {
          attackerHouse: attacker,
          defenderHouse: playerHouse,
          attackerSquad: atkSquad,
          defenderSquad: defSquad,
          attackerGuards: Math.max(4, Math.min(attacker.guards, 14)),
          attackerOutlaws: Math.max(4, Math.min(attacker.outlaws + 6, 18)),
          defenderGuards: playerHouse.guards,
          defenderOutlaws: playerHouse.outlaws,
          rule: playerHouse.defenseRule,
          location: threat.targetType === 'business' ? 'business' : 'manor',
          hasWerewolves: threat.hasWerewolves,
          hasDementors: threat.hasDementors,
          title: `[방어전] ${threat.attackerName}의 ${threat.targetType === 'business' ? '사업장 기습' : '본가 습격'}`,
        },
        rng
      );
      state.battleReports = [report, ...state.battleReports].slice(0, 20);
      pushNews(
        state,
        report.winner === 'defender' ? `[방어 승리] ${threat.attackerName} 기습 격퇴!` : `[방어 패배] ${threat.attackerName} 습격 피해 발생`,
        report.phases[report.phases.length - 1] ?? '전투 보고서를 확인하십시오.',
        'war'
      );

      // If business raid lost, business is DAMAGED (3 months repair) — NEVER permanently deleted!
      if (report.winner === 'attacker' && threat.targetType === 'business' && playerHouse.businesses[0]) {
        playerHouse.businesses[0].status = 'damaged';
        playerHouse.businesses[0].damagedMonths = 3;
      }
      // If manor raid lost under Voldemort puppet regime -> Underground Resistance instead of instant game over!
      if (
        report.winner === 'attacker' &&
        threat.targetType === 'manor' &&
        state.ministry.incompetence >= 75 &&
        playerHouse.safeHouses > 0 &&
        !playerHouse.underground
      ) {
        playerHouse.underground = true;
        pushNews(state, '[지하 항전 전환!] 본가가 함락되었으나 안전 가옥으로 피신했습니다', '그린고트 금고와 게릴라 반격으로 본가 탈환을 준비하십시오.', 'breaking');
      }
      state.lastPauseReason = report.title;
    } else {
      nextThreats.push(threat);
    }
  }
  state.world.incomingThreats = nextThreats;

  // Generate new telegraphed warning after 12-month Grace Year (max 1 major crisis / 3mo)
  if (state.turn > 12 && state.world.incomingThreats.length === 0 && state.turn - state.world.lastMajorCrisisTurn >= 4) {
    const raidChance =
      (state.world.voldemortResurrected ? 0.14 : 0.06) *
      (state.difficulty === 'story' ? 0.6 : state.difficulty === 'hardcore' ? 1.35 : 1.0);
    if (rng.chance(raidChance)) {
      const rivals = Object.values(state.houses).filter(
        (h) =>
          !h.isDestroyed &&
          h.id !== state.playerHouseId &&
          (playerHouse.diplomacy[h.id]?.truceMonths ?? 0) === 0 &&
          (playerHouse.diplomacy[h.id]?.raidCooldownMonths ?? 0) === 0 &&
          (playerHouse.diplomacy[h.id]?.state === 'rival' ||
            playerHouse.diplomacy[h.id]?.state === 'blood_feud' ||
            (state.world.voldemortResurrected && h.faction === 'voldemort' && playerHouse.faction !== 'voldemort'))
      );
      if (rivals.length > 0) {
        const attacker = rng.pick(rivals);
        const warningMonths = state.difficulty === 'hardcore' ? 1 : 2;
        const targetType = rng.chance(0.55) ? 'business' : 'manor';
        state.world.incomingThreats.push({
          id: `threat_${state.turn}_${attacker.id}`,
          attackerHouseId: attacker.id,
          attackerName: attacker.name,
          targetType,
          monthsUntilHit: warningMonths,
          powerEstimate: attacker.guards * 10 + 140,
          hasWerewolves: state.world.voldemortResurrected && rng.chance(0.45),
          hasDementors: state.world.dementorsDefected && attacker.faction === 'voldemort',
        });
        state.world.lastMajorCrisisTurn = state.turn;
        state.lastPauseReason = `${attacker.name} 습격 첩보 경보 (${warningMonths}개월 후)`;
        pushNews(
          state,
          `[습격 예고!] ${attacker.name}이(가) ${warningMonths}개월 뒤 ${targetType === 'business' ? '사업장' : '본가'} 기습을 준비 중!`,
          '현금을 그린고트 금고로 옮기고 [병력] 탭에서 방어 스쿼드 프리셋을 점검하십시오.',
          'war'
        );
      }
    }
  }
}

function checkEndings(state: GameState): void {
  if (state.ending || state.sandboxContinued) return;
  const p = state.houses[state.playerHouseId];
  const diagon = state.alleys.diagon.shares[p.id] ?? 0;
  const knockturn = state.alleys.knockturn.shares[p.id] ?? 0;

  if (state.world.voldemortDefeated && (!state.world.grindelwaldTriggered || state.world.grindelwaldDefeated)) {
    state.ending = {
      id: 'light_hegemony',
      title: '빛의 승리 · 영국 마법계 패권',
      subtitle: `${p.name}이(가) 어둠의 시대를 끝내고 영국 마법계의 중심으로 우뚝 섰습니다.`,
      summary: `${state.year}년 ${state.month}월, 위신 ${p.prestige} · 자산 ${(p.manorCash + p.gringottsVault).toLocaleString()}G · 의석 ${p.seats}석으로 위대한 승리를 거뒀습니다.`,
      canContinueSandbox: true,
    };
  } else if (p.faction === 'voldemort' && state.ministry.incompetence >= 85 && p.prestige >= 90 && state.year >= 1997) {
    state.ending = {
      id: 'dark_order',
      title: '어둠과 새 질서의 지배자',
      subtitle: `${p.name}이(가) 어둠의 군주 아래 영국 마법부를 완전히 장악했습니다.`,
      summary: `순수혈통 신질서와 막대한 암시장 부로 영국 마법계를 지배합니다.`,
      canContinueSandbox: true,
    };
  } else if (p.faction === 'neutral' && diagon + knockturn >= 60 && p.businesses.some((b) => b.level >= 4)) {
    state.ending = {
      id: 'shadow_tycoon',
      title: '그림자 재벌 — 중립 패권',
      subtitle: `${p.name}이(가) 어떤 진영에도 굴복하지 않고 영국 마법 경제를 독점했습니다.`,
      summary: `다이애건 ${diagon}% · 녹턴 ${knockturn}% 지분과 카르텔 패권으로 진정한 승자가 되었습니다.`,
      canContinueSandbox: true,
    };
  }
}

export function advanceThreeMonths(prevState: GameState): { state: GameState; monthsPassed: number } {
  let current = prevState;
  let passed = 0;
  for (let i = 0; i < 3; i++) {
    current = advanceOneMonth(current);
    passed += 1;
    // Mandatory Auto-Pause on any urgent event, Wizengamot vote, raid warning, or ending!
    if (
      current.lastPauseReason ||
      current.ending ||
      current.inbox.some((item) => item.urgent && item.turn === current.turn)
    ) {
      break;
    }
  }
  return { state: current, monthsPassed: passed };
}
