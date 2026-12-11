export type TalentTier = 'S' | 'A' | 'B' | 'C' | 'D' | 'Squib';

export type FactionId = 'neutral' | 'order' | 'voldemort' | 'grindelwald';

export type DifficultyId = 'story' | 'balanced' | 'hardcore';

export type BusinessSectorId =
  | 'S1_DRAGON'
  | 'S2_HERBOLOGY'
  | 'S3_POTIONS'
  | 'S4_FLOO'
  | 'S5_GOODS'
  | 'S6_COMMERCE';

export type RoleType =
  | 'none'
  | 'business_exec'
  | 'combat_marshal'
  | 'ministry_envoy'
  | 'political_spymaster'
  | 'minister';

export type DiplomacyLevel = 'allied' | 'friendly' | 'neutral' | 'rival' | 'blood_feud';

export type SuccessionLaw = 'primogeniture' | 'partition' | 'designation';

export type HealthState = 'healthy' | 'frail' | 'critical' | 'dead';

export type InjuryState = 'none' | 'minor' | 'severe';

export type EngagementRule = 'stun' | 'standard' | 'unforgivable';

export type MinistryDeptId =
  | 'dmle'
  | 'drcmc'
  | 'transport'
  | 'international'
  | 'treasury';

export type ForeignMinistryId = 'france' | 'germany' | 'romania' | 'macusa';

export type LegacyTrackId = 'golden_guild' | 'wizengamot_blood' | 'alchemy_lore' | 'wand_blood' | 'shadow_vein';

export type CharacterTrait =
  | 'werewolf'
  | 'werewolf_exposed'
  | 'veela_blood'
  | 'half_giant'
  | 'half_goblin'
  | 'dark_mark'
  | 'imperiused'
  | 'imperius_suspected'
  | 'snape_double_agent'
  | 'blood_unstable'
  | 'elder_senator'
  | 'disinherited'
  | 'temporary_deputy'
  | 'illegal_animagus'
  | 'ward_breaker'
  | 'auror_veteran'
  | 'master_brewer'
  | 'silver_tongue'
  | 'pureblood_zealot'
  | 'order_loyalist';

export interface CharacterStats {
  duel: number;
  politics: number;
  business: number;
  intrigue: number;
  lore: number;
}

export interface LoyaltyReason {
  label: string;
  delta: number;
}

export interface Character {
  id: string;
  name: string;
  enName: string;
  houseId: string; // house id or 'independent'
  originHouseId?: string;
  inLawHouseId?: string;
  gender: 'M' | 'F';
  birthYear: number;
  age: number;
  tier: TalentTier;
  stats: CharacterStats;
  role: RoleType;
  roleTargetId?: string; // businessId or deptId
  roleCooldown: number; // months
  loyalty: number; // -100..100
  loyaltyReasons: LoyaltyReason[];
  health: HealthState;
  injury: InjuryState;
  injuryMonths: number;
  imprisonedByHouseId?: string;
  imprisonedMonths: number;
  inAzkaban: boolean;
  traits: CharacterTrait[];
  isCanon: boolean;
  isHeadCandidate: boolean;
  spouseId?: string;
  parentIds: string[];
  childrenCount: number;
  birthCooldown: number;
  isAlive: boolean;
  recruitStep: number; // 0..3 for ROTK recruitment
  recruitCooldown: number;
  ideology: 'pureblood' | 'moderate' | 'reform' | 'dark';
  merit: number; // Ministry career merit 0..100
  ministryRank: 0 | 1 | 2 | 3 | 4; // 0 none, 1..4 career ladder
  salary: number; // for retainers
  isRetainer?: boolean;
  note?: string;
}

export interface BusinessUnit {
  id: string;
  sector: BusinessSectorId;
  name: string;
  level: 1 | 2 | 3 | 4;
  executiveId?: string;
  expansionMode: 'conservative' | 'balanced' | 'aggressive';
  growthProgress: number; // 0..100 towards next level
  status: 'active' | 'damaged' | 'frozen';
  damagedMonths: number;
  monthlyProfit: number;
  patentedMonths: number;
  specialization?: string;
}

export interface Heirloom {
  id: string;
  name: string;
  desc: string;
  location: 'vault' | 'equipped';
  equippedByCharId?: string;
  bonusStat: keyof CharacterStats;
  bonusValue: number;
  prestigeBonus: number;
}

export interface GringottsLoan {
  id: string;
  type: 'credit' | 'collateral';
  principal: number;
  remaining: number;
  monthlyRate: number;
  monthsLeft: number;
  missedMonths: number;
  collateralAlley?: 'diagon' | 'knockturn';
  collateralPct?: number;
}

export interface DiplomacyRelation {
  state: DiplomacyLevel;
  score: number; // -100..100
  truceMonths: number;
  raidCooldownMonths: number;
}

export interface HouseAmbition {
  id: string;
  title: string;
  desc: string;
  completed: boolean;
  rewardText: string;
}

export interface House {
  id: string;
  name: string;
  enName: string;
  isMajor: boolean;
  isDestroyed: boolean;
  motto: string;
  traitName: string;
  traitDesc: string;
  flawDesc: string;
  difficultyLabel: string;
  color: string;
  crestPath: string;
  regionName: string;
  coords: { x: number; y: number }; // % on uk_satellite.webp
  clusterZone?: 'london';
  headId: string;
  heirId?: string;
  regentId?: string;
  faction: FactionId;
  ideology: 'pureblood' | 'moderate' | 'reform' | 'dark';
  manorCash: number;
  gringottsVault: number;
  prestige: number;
  renown: number;
  standing: number; // 0..100 public opinion
  heat: number; // 0..100 Ministry suspicion
  seats: number;
  successionLaw: SuccessionLaw;
  shortReignMonths: number;
  powerHead: number; // 0..100
  powerCouncil: number;
  powerMembers: number;
  councilIds: string[]; // up to 5
  businesses: BusinessUnit[];
  guards: number;
  targetGuards: number;
  outlaws: number;
  safeHouses: number;
  patronusTrained: boolean;
  patronusTrainingMonths: number;
  giantCharges: number;
  vampireReady: boolean;
  houseElves: number; // 0..3
  elfTreatment: 'respectful' | 'harsh';
  elfEscapeCooldown: number;
  wolfsbaneAuto: boolean;
  heirlooms: Heirloom[];
  goblinFavor: number; // 0..100
  loans: GringottsLoan[];
  vassalOfHouseId?: string;
  vassalLoyalty: number; // 0..100
  legacies: Record<LegacyTrackId, number>; // 0..3
  diplomacy: Record<string, DiplomacyRelation>;
  intelLevels: Record<string, 0 | 1 | 2 | 3>; // player/house intel on targets
  hooks: Record<string, 'weak' | 'strong'>; // targetHouseId or charId -> hook
  ambitions: HouseAmbition[];
  underground: boolean;
  feastCooldown: number;
  defensePresetIds: string[];
  defenseRule: EngagementRule;
  headInCombat: boolean;
  combatMarshalId?: string;
  spymasterId?: string;
  recentLedger: MonthlyLedger;
}

export interface MonthlyLedger {
  businessIncome: number;
  alleyDividend: number;
  vassalTribute: number;
  manorUpkeep: number;
  forcesUpkeep: number;
  loanInterest: number;
  taxAndFees: number;
  wolfsbaneCost: number;
  netChange: number;
}

export interface AlleyState {
  id: 'diagon' | 'knockturn';
  name: string;
  monthlyPool: number;
  shares: Record<string, number>; // houseId -> % (neutral pool key: 'neutral'), always sums to 100
  quarterlyBought: number; // player cap 10%/quarter
  seizeCooldown: number;
}

export interface MinistryDepartment {
  id: MinistryDeptId;
  name: string;
  shortName: string;
  linkedArea: string;
  privilegeText: string;
  headName: string;
  headHouseId: string;
  influenceByHouse: Record<string, number>; // 0..100
  playerEnvoyId?: string;
  fudgePushback: number; // 0..100
  actionCooldown: number;
}

export interface MinistryState {
  ministerName: string;
  ministerHouseId: string;
  ministerFaction: 'bureaucrats' | 'purebloods' | 'reformers' | 'player';
  monthsToElection: number;
  incompetence: number; // 0..100
  factions: {
    purebloods: number;
    bureaucrats: number;
    reformers: number;
  };
  departments: Record<MinistryDeptId, MinistryDepartment>;
  foreignCooldowns: Record<ForeignMinistryId, number>;
  aurorRaidAlert: boolean;
}

export interface WizengamotBill {
  id: string;
  category: 'economy' | 'security' | 'social' | 'species';
  name: string;
  effectSummary: string;
  active: boolean;
  cooldown: number; // 24 months after vote
  proIdeologies: Array<'pureblood' | 'moderate' | 'reform' | 'dark'>;
  antiIdeologies: Array<'pureblood' | 'moderate' | 'reform' | 'dark'>;
}

export interface ActiveVote {
  billId: string;
  isRepeal: boolean;
  proposerHouseId: string;
  playerChoice?: 'yes' | 'no' | 'abstain';
  bribedSeats: number;
  predictedYes: number;
  predictedNo: number;
  absentSeats: number;
  voteReasons: Array<{ houseName: string; seats: number; stance: 'yes' | 'no' | 'absent'; reason: string }>;
}

export interface WizengamotState {
  bills: WizengamotBill[];
  activeVote?: ActiveVote;
  lastCategoryVoted?: 'economy' | 'security' | 'social' | 'species';
  elderSeatCandidateId?: string;
  elderSeatVoteOpen: boolean;
  elderSeatSeatsHeldByPlayer: number;
}

export interface WorldState {
  voldemortProgress: number; // 0..100
  voldemortResurrected: boolean;
  voldemortDefeated: boolean;
  horcruxesDestroyed: number; // 0..4
  warTension: number; // 0..100
  dementorsDefected: boolean;
  grindelwaldTriggered: boolean;
  grindelwaldDefeated: boolean;
  grindelwaldWarningCount: number;
  quidditchWorldCupDone: boolean;
  triwizardDone: boolean;
  siriusBreakoutDone: boolean;
  azkabanMassBreakoutDone: boolean;
  bonesAssassinationChecked: boolean;
  giantAlignedTo: 'none' | 'player' | 'voldemort' | 'order';
  giantEnvoyActive: boolean;
  lastMajorCrisisTurn: number;
  marketMultipliers: Record<BusinessSectorId, number>;
  pressCooldown: number;
  ritaBlackmailed: boolean;
  activeIntelOps: Array<{ targetHouseId: string; monthsLeft: number; type: 'intel' | 'hook' | 'sabotage' }>;
  incomingThreats: Array<{
    id: string;
    attackerHouseId: string;
    attackerName: string;
    targetType: 'manor' | 'business' | 'assassination';
    monthsUntilHit: number;
    powerEstimate: number;
    hasWerewolves?: boolean;
    hasDementors?: boolean;
  }>;
  afkPoliticalTurns: number;
}

export interface InboxOption {
  id: string;
  label: string;
  preview: string;
  tone?: 'gold' | 'crimson' | 'emerald' | 'neutral';
  requiresAutocracy?: boolean;
}

export interface InboxItem {
  id: string;
  turn: number;
  category:
    | 'business_report'
    | 'combat_report'
    | 'prisoner'
    | 'safehouse'
    | 'marriage'
    | 'ministry'
    | 'crisis'
    | 'species'
    | 'diplomacy'
    | 'tribunal'
    | 'deficit';
  urgent: boolean;
  title: string;
  body: string;
  relatedHouseId?: string;
  relatedCharId?: string;
  relatedBusinessId?: string;
  options: InboxOption[];
}

export interface NewsItem {
  id: string;
  turn: number;
  year: number;
  month: number;
  headline: string;
  summary: string;
  type: 'breaking' | 'politics' | 'economy' | 'war' | 'dynasty' | 'species';
}

export interface BattleReport {
  id: string;
  turn: number;
  title: string;
  attackerName: string;
  defenderName: string;
  attackerPower: number;
  defenderPower: number;
  winner: 'attacker' | 'defender';
  phases: string[];
  capturedNames: string[];
  injuredNames: string[];
  killedNames: string[];
  lootGold: number;
  heatGained: number;
}

export interface GameSettings {
  fontSize: 'small' | 'normal' | 'large';
  wakeLock: boolean;
  sfxEnabled: boolean;
  hapticsEnabled: boolean;
  cheatEnabled: boolean;
}

export interface EndingState {
  id: 'light_hegemony' | 'dark_order' | 'shadow_tycoon' | 'tragic_fall';
  title: string;
  subtitle: string;
  summary: string;
  canContinueSandbox: boolean;
}

export interface GameState {
  schemaVersion: number;
  year: number;
  month: number; // 1..12
  turn: number; // starts at 1 (1991-09)
  turnSeed: number;
  difficulty: DifficultyId;
  cheatUsed: boolean;
  playerHouseId: string;
  houses: Record<string, House>;
  characters: Record<string, Character>;
  alleys: {
    diagon: AlleyState;
    knockturn: AlleyState;
  };
  ministry: MinistryState;
  wizengamot: WizengamotState;
  world: WorldState;
  inbox: InboxItem[];
  news: NewsItem[];
  chronicle: NewsItem[];
  battleReports: BattleReport[];
  settings: GameSettings;
  tutorialStep: number; // 0..4 active, -1 skipped/done
  sandboxContinued: boolean;
  ending?: EndingState;
  lastPauseReason?: string;
  lastToast?: string;
}
