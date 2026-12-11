import { create } from 'zustand';
import { createNewGameState } from '../data/worldData';
import * as actions from '../engine/actions';
import { advanceOneMonth, advanceThreeMonths } from '../engine/simulation';
import {
  BusinessSectorId,
  DifficultyId,
  EngagementRule,
  FactionId,
  ForeignMinistryId,
  GameSettings,
  GameState,
  LegacyTrackId,
  MinistryDeptId,
  RoleType,
  SuccessionLaw,
} from '../engine/types';

export type ActiveTab = 'none' | 'house' | 'business' | 'forces' | 'politics' | 'ministry';
export type SubModalType =
  | null
  | 'ledger'
  | 'inbox'
  | 'chronicle'
  | 'settings'
  | 'saveload'
  | 'cheat'
  | 'truce'
  | 'house_detail'
  | 'battle_reports'
  | 'glossary';

interface UIStore {
  screen: 'title' | 'select' | 'game';
  game: GameState | null;
  activeTab: ActiveTab;
  subModal: SubModalType;
  selectedHouseId: string | null;
  glossaryKey: string | null;
  newsCollapsed: boolean;
  mapOverlayMode: 'influence' | 'faction' | 'clean';
  activeBattleReportId: string | null;

  // Navigation
  goToTitle: () => void;
  goToSelect: () => void;
  startNewGame: (houseId: string, difficulty: DifficultyId, cheatEnabled: boolean) => void;
  loadSlot: (slot: string) => boolean;
  saveSlot: (slot: string) => void;
  undoLastTurn: () => void;
  importJsonBackup: (raw: string) => boolean;

  setActiveTab: (tab: ActiveTab) => void;
  openSubModal: (modal: SubModalType, houseId?: string | null) => void;
  openGlossary: (key: string) => void;
  openBattleWindow: (reportId: string) => void;
  closeBattleWindow: () => void;
  closeTopLayer: () => boolean; // returns true if closed something (for Android Back key!)
  toggleNewsCollapsed: () => void;
  setMapOverlayMode: (mode: 'influence' | 'faction' | 'clean') => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  advanceTutorial: (skip?: boolean) => void;
  continueSandbox: () => void;

  // Turn control
  nextMonth: () => void;
  nextThreeMonths: () => void;

  // Game actions wrappers
  act: (updater: (s: GameState) => GameState) => void;
  shiftHouseBop: (decision: 'centralize_edict' | 'purge_dissent' | 'concede_council' | 'share_dividend') => void;
  shiftPoliticsBop: (side: 'pureblood' | 'reform') => void;
  interactMinister: (action: 'send_gift' | 'suppress_heat' | 'lobby_dept' | 'impeach', deptId?: MinistryDeptId) => void;
  assignRole: (charId: string, role: RoleType, targetId?: string) => void;
  hireDeputy: (bizId: string) => void;
  switchFaction: (f: FactionId) => void;
  holdFeast: () => void;
  grantAllowance: (charId: string) => void;
  disinherit: (charId: string) => void;
  adoptHeir: () => void;
  setSuccession: (law: SuccessionLaw) => void;
  designateHeir: (charId: string) => void;
  toggleElfPolicy: () => void;
  toggleWolfsbane: () => void;
  handleImperius: (charId: string, mode: 'cure' | 'counterintel') => void;
  healChar: (charId: string) => void;
  unlockLegacy: (track: LegacyTrackId) => void;

  openBusiness: (sector: BusinessSectorId) => void;
  upgradeBusiness: (bizId: string) => void;
  setBizDirective: (bizId: string, mode: 'conservative' | 'balanced' | 'aggressive', fund?: boolean) => void;
  buyAlley: (alley: 'diagon' | 'knockturn', seller: string, pct: number) => void;
  seizeAlley: (alley: 'diagon' | 'knockturn', target: string) => void;
  transferVault: (dir: 'deposit' | 'withdraw', amount: number) => void;
  takeLoan: (type: 'credit' | 'collateral', amount: number) => void;
  reconcileGoblins: () => void;
  buyGoblinHeirloom: () => void;
  toggleHeirloom: (id: string) => void;

  setTargetGuards: (n: number) => void;
  hireOutlaws: (n: number) => void;
  disbandOutlaws: (n: number) => void;
  buySafeHouse: () => void;
  startPatronus: () => void;
  contractVampires: () => void;
  updateDefensePreset: (charId: string, rule?: EngagementRule, headInCombat?: boolean) => void;
  launchRaid: (targetId: string, type: 'manor' | 'business', rule: EngagementRule, useGiant?: boolean) => void;
  reclaimManor: () => void;
  disposePrisoner: (charId: string, action: 'ransom' | 'hook' | 'auror' | 'execute') => void;

  proposeBill: (billId: string) => void;
  updateVote: (stance?: 'yes' | 'no' | 'abstain', bribe?: boolean) => void;
  finalizeVote: () => void;
  runElderVote: () => void;
  negotiateTruce: (targetId: string, gold: number) => void;
  demandVassal: (targetId: string) => void;
  startIntel: (targetId: string, type: 'intel' | 'hook') => void;
  runPress: (targetId?: string) => void;
  blackmailRita: () => void;
  recruitStep: (charId: string) => void;

  supportDept: (dept: MinistryDeptId, method: 'merit' | 'fudge_donation') => void;
  useDeptPriv: (dept: MinistryDeptId, targetId?: string) => void;
  requestForeign: (fid: ForeignMinistryId) => void;
  interveneVoldemort: (mode: 'delay' | 'accelerate' | 'horcrux' | 'final_battle') => void;
  resolveInbox: (inboxId: string, optId: string) => void;
  runCheat: (act: 'gold_prestige' | 'clear_heat' | 'autocracy_100' | 'heal_boost_chars' | 'trigger_crisis' | 'reveal_intel') => void;
}

export const useGameStore = create<UIStore>((set, get) => ({
  screen: 'title',
  game: null,
  activeTab: 'none',
  subModal: null,
  selectedHouseId: null,
  glossaryKey: null,
  newsCollapsed: false,
  mapOverlayMode: 'influence',
  activeBattleReportId: null,

  goToTitle: () => {
    const g = get().game;
    if (g) actions.saveGameToSlot(g, 'autosave');
    set({ screen: 'title', activeTab: 'none', subModal: null, activeBattleReportId: null });
  },

  goToSelect: () => set({ screen: 'select', activeTab: 'none', subModal: null, activeBattleReportId: null }),

  startNewGame: (houseId, difficulty, cheatEnabled) => {
    const fresh = createNewGameState(houseId, difficulty, cheatEnabled);
    actions.saveGameToSlot(fresh, 'autosave');
    set({ screen: 'game', game: fresh, activeTab: 'none', subModal: null, selectedHouseId: null, activeBattleReportId: null });
  },

  loadSlot: (slot) => {
    const loaded = actions.loadGameFromSlot(slot);
    if (!loaded) return false;
    set({ screen: 'game', game: loaded, activeTab: 'none', subModal: null, activeBattleReportId: null });
    return true;
  },

  saveSlot: (slot) => {
    const g = get().game;
    if (!g) return;
    actions.saveGameToSlot(g, slot);
    set({ game: { ...g, lastToast: `[${slot}] 슬롯에 저장 완료!` } });
  },

  undoLastTurn: () => {
    const prev = actions.loadGameFromSlot('undo');
    if (!prev) {
      const g = get().game;
      if (g) set({ game: { ...g, lastToast: '되돌릴 직전 월 백업이 없습니다.' } });
      return;
    }
    actions.saveGameToSlot(prev, 'autosave');
    set({ game: { ...prev, lastToast: `${prev.year}년 ${prev.month}월로 되돌렸습니다.` }, subModal: null });
  },

  importJsonBackup: (raw) => {
    try {
      const parsed = JSON.parse(raw);
      const migrated = actions.migrateGameState(parsed.state ?? parsed);
      if (!migrated) return false;
      actions.saveGameToSlot(migrated, 'autosave');
      set({ screen: 'game', game: { ...migrated, lastToast: 'JSON 백업 복원 완료!' }, subModal: null });
      return true;
    } catch {
      return false;
    }
  },

  setActiveTab: (tab) =>
    set((st) => ({ activeTab: st.activeTab === tab ? 'none' : tab, subModal: null })),

  openSubModal: (modal, houseId = null) =>
    set({ subModal: modal, selectedHouseId: houseId ?? get().selectedHouseId }),

  openGlossary: (key) => set({ subModal: 'glossary', glossaryKey: key }),
  openBattleWindow: (reportId) => set({ activeBattleReportId: reportId, activeTab: 'none', subModal: null }),
  closeBattleWindow: () => set({ activeBattleReportId: null }),

  closeTopLayer: () => {
    const st = get();
    if (st.activeBattleReportId) {
      set({ activeBattleReportId: null });
      return true;
    }
    if (st.subModal) {
      set({ subModal: null });
      return true;
    }
    if (st.activeTab !== 'none') {
      set({ activeTab: 'none' });
      return true;
    }
    return false;
  },

  toggleNewsCollapsed: () => set((st) => ({ newsCollapsed: !st.newsCollapsed })),
  setMapOverlayMode: (mode) => set({ mapOverlayMode: mode }),

  updateSettings: (patch) => {
    const g = get().game;
    if (!g) return;
    const next = { ...g, settings: { ...g.settings, ...patch } };
    actions.saveGameToSlot(next, 'autosave');
    set({ game: next });
  },

  advanceTutorial: (skip = false) => {
    const g = get().game;
    if (!g) return;
    const nextStep = skip || g.tutorialStep >= 4 ? -1 : g.tutorialStep + 1;
    const next = { ...g, tutorialStep: nextStep };
    actions.saveGameToSlot(next, 'autosave');
    set({ game: next });
  },

  continueSandbox: () => {
    const g = get().game;
    if (!g) return;
    const next = { ...g, ending: undefined, sandboxContinued: true, lastToast: '샌드박스 계속 플레이를 시작합니다!' };
    actions.saveGameToSlot(next, 'autosave');
    set({ game: next });
  },

  nextMonth: () => {
    const g = get().game;
    if (!g) return;
    const prevTopBattleId = g.battleReports[0]?.id;
    actions.saveGameToSlot(g, 'undo');
    const next = advanceOneMonth(g);
    actions.saveGameToSlot(next, 'autosave');
    const newBattleId = next.battleReports[0]?.id !== prevTopBattleId ? next.battleReports[0]?.id ?? null : null;
    set((st) => ({
      game: next,
      activeBattleReportId: newBattleId ?? st.activeBattleReportId,
      activeTab: newBattleId ? 'none' : st.activeTab,
    }));
  },

  nextThreeMonths: () => {
    const g = get().game;
    if (!g) return;
    const prevTopBattleId = g.battleReports[0]?.id;
    actions.saveGameToSlot(g, 'undo');
    const { state: next, monthsPassed } = advanceThreeMonths(g);
    if (monthsPassed < 3 && next.lastPauseReason) {
      next.lastToast = `[자동 일시정지 · ${monthsPassed}개월 경과] ${next.lastPauseReason}`;
    }
    actions.saveGameToSlot(next, 'autosave');
    const newBattleId = next.battleReports[0]?.id !== prevTopBattleId ? next.battleReports[0]?.id ?? null : null;
    set((st) => ({
      game: next,
      activeBattleReportId: newBattleId ?? st.activeBattleReportId,
      activeTab: newBattleId ? 'none' : st.activeTab,
    }));
  },

  act: (updater) => {
    const g = get().game;
    if (!g) return;
    const prevTopBattleId = g.battleReports[0]?.id;
    const next = updater(g);
    actions.saveGameToSlot(next, 'autosave');
    const newBattleId = next.battleReports[0]?.id !== prevTopBattleId ? next.battleReports[0]?.id ?? null : null;
    set((st) => ({
      game: next,
      activeBattleReportId: newBattleId ?? st.activeBattleReportId,
      activeTab: newBattleId ? 'none' : st.activeTab,
      subModal: newBattleId ? null : st.subModal,
    }));
  },

  shiftHouseBop: (d) => get().act((s) => actions.shiftHouseBop(s, d)),
  shiftPoliticsBop: (side) => get().act((s) => actions.shiftPoliticsBop(s, side)),
  interactMinister: (a, d) => get().act((s) => actions.interactWithMinister(s, a, d)),
  assignRole: (c, r, t) => get().act((s) => actions.assignCharacterRole(s, c, r, t)),
  hireDeputy: (b) => get().act((s) => actions.hireTemporaryDeputy(s, b)),
  switchFaction: (f) => get().act((s) => actions.switchHouseFaction(s, f)),
  holdFeast: () => get().act((s) => actions.holdHouseFeast(s)),
  grantAllowance: (c) => get().act((s) => actions.grantAllowance(s, c)),
  disinherit: (c) => get().act((s) => actions.disinheritCharacter(s, c)),
  adoptHeir: () => get().act((s) => actions.adoptDistantHeir(s)),
  setSuccession: (l) => get().act((s) => actions.setSuccessionLaw(s, l)),
  designateHeir: (c) => get().act((s) => actions.designateHeir(s, c)),
  toggleElfPolicy: () => get().act((s) => actions.toggleElfTreatment(s)),
  toggleWolfsbane: () => get().act((s) => actions.toggleWolfsbaneAuto(s)),
  handleImperius: (c, m) => get().act((s) => actions.investigateImperius(s, c, m)),
  healChar: (c) => get().act((s) => actions.healAtStMungos(s, c)),
  unlockLegacy: (t) => get().act((s) => actions.unlockLegacy(s, t)),

  openBusiness: (sec) => get().act((s) => actions.openNewBusiness(s, sec)),
  upgradeBusiness: (id) => get().act((s) => actions.upgradeBusiness(s, id)),
  setBizDirective: (id, m, f) => get().act((s) => actions.setBusinessDirective(s, id, m, f)),
  buyAlley: (a, sel, pct) => get().act((s) => actions.buyAlleyShare(s, a, sel, pct)),
  seizeAlley: (a, t) => get().act((s) => actions.seizeAlleyShare(s, a, t)),
  transferVault: (d, amt) => get().act((s) => actions.gringottsTransfer(s, d, amt)),
  takeLoan: (t, amt) => get().act((s) => actions.takeGringottsLoan(s, t, amt)),
  reconcileGoblins: () => get().act((s) => actions.reconcileGoblins(s)),
  buyGoblinHeirloom: () => get().act((s) => actions.buyGoblinHeirloom(s)),
  toggleHeirloom: (id) => get().act((s) => actions.toggleHeirloomLocation(s, id)),

  setTargetGuards: (n) => get().act((s) => actions.setTargetGuards(s, n)),
  hireOutlaws: (n) => get().act((s) => actions.hireOutlaws(s, n)),
  disbandOutlaws: (n) => get().act((s) => actions.disbandOutlaws(s, n)),
  buySafeHouse: () => get().act((s) => actions.buySafeHouse(s)),
  startPatronus: () => get().act((s) => actions.startPatronusTraining(s)),
  contractVampires: () => get().act((s) => actions.contractVampires(s)),
  updateDefensePreset: (c, r, h) => get().act((s) => actions.updateDefensePreset(s, c, r, h)),
  launchRaid: (t, ty, r, g) => get().act((s) => actions.launchRaidOperation(s, t, ty, r, g)),
  reclaimManor: () => get().act((s) => actions.reclaimUndergroundManor(s)),
  disposePrisoner: (c, a) => get().act((s) => actions.disposePrisoner(s, c, a)),

  proposeBill: (b) => get().act((s) => actions.proposeWizengamotBill(s, b)),
  updateVote: (st, br) => get().act((s) => actions.updateVoteStanceOrBribe(s, st, br)),
  finalizeVote: () => get().act((s) => actions.finalizeWizengamotVote(s)),
  runElderVote: () => get().act((s) => actions.runElderSeatVote(s)),
  negotiateTruce: (t, g) => get().act((s) => actions.negotiateTruce(s, t, g)),
  demandVassal: (t) => get().act((s) => actions.demandVassalization(s, t)),
  startIntel: (t, ty) => get().act((s) => actions.startIntelOp(s, t, ty)),
  runPress: (t) => get().act((s) => actions.runPressCampaign(s, t)),
  blackmailRita: () => get().act((s) => actions.blackmailRitaSkeeter(s)),
  recruitStep: (c) => get().act((s) => actions.recruitIndependentStep(s, c)),

  supportDept: (d, m) => get().act((s) => actions.supportMinistryDepartment(s, d, m)),
  useDeptPriv: (d, t) => get().act((s) => actions.useDepartmentPrivilege(s, d, t)),
  requestForeign: (f) => get().act((s) => actions.requestForeignSupport(s, f)),
  interveneVoldemort: (m) => get().act((s) => actions.interveneVoldemortPlot(s, m)),
  resolveInbox: (i, o) => get().act((s) => actions.resolveInboxItem(s, i, o)),
  runCheat: (a) => get().act((s) => actions.applyCheat(s, a)),
}));
