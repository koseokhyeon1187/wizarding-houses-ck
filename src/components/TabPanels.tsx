import React, { useState } from 'react';
import {
  FOREIGN_MINISTRIES,
  LEGACY_TRACKS,
} from '../data/worldData';
import {
  getHouseActiveAdults,
  getHouseCharacters,
  getHouseVassals,
  getKnockturnOutlawBonus,
  getMaxGuardsForHouse,
} from '../engine/helpers';
import {
  CharacterTrait,
  EngagementRule,
  FactionId,
  ForeignMinistryId,
  LegacyTrackId,
  MinistryDeptId,
  SuccessionLaw,
} from '../engine/types';
import { useGameStore } from '../store/gameStore';
import { BalanceOfPowerWidget } from './BalanceOfPowerWidget';
import { MinisterInteractionPanel } from './MinisterInteractionPanel';
import { VictoriaBusinessPanel } from './VictoriaBusinessPanel';

const TRAIT_LABELS: Partial<Record<CharacterTrait, string>> = {
  werewolf: '늑대인간(비밀)',
  werewolf_exposed: '늑대인간(폭로)',
  veela_blood: '빌라 혈통',
  half_giant: '반거인',
  half_goblin: '반도깨비',
  dark_mark: '어둠의 표식',
  imperiused: '임페리우스',
  imperius_suspected: '⚠이상행동',
  snape_double_agent: '단독 이중첩자',
  elder_senator: '종신 원로위원',
  disinherited: '제명됨',
  temporary_deputy: '임시 대리',
  auror_veteran: '정예 오러',
  ward_breaker: '결계 해독',
  master_brewer: '마법약 거장',
  silver_tongue: '언변가',
};

export const TabPanels: React.FC = () => {
  const store = useGameStore();
  const { game, activeTab, setActiveTab, openGlossary, openSubModal } = store;

  const [houseSub, setHouseSub] = useState<'overview' | 'roster' | 'legacies'>('overview');
  const [polSub, setPolSub] = useState<'wizengamot' | 'diplomacy' | 'recruit'>('wizengamot');
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [raidTargetId, setRaidTargetId] = useState<string>('');

  if (!game || activeTab === 'none') return null;
  const p = game.houses[game.playerHouseId];
  const allHouseChars = getHouseCharacters(game, p.id, true);
  const activeAdults = getHouseActiveAdults(game, p.id);
  const head = game.characters[p.headId];
  const heir = p.heirId ? game.characters[p.heirId] : undefined;
  const regent = p.regentId ? game.characters[p.regentId] : undefined;
  const vassals = getHouseVassals(game, p.id);

  const tabTitles: Record<Exclude<typeof activeTab, 'none'>, string> = {
    house: `가문 대시보드 · ${p.name}`,
    business: '사업 본부 · 다이애건/녹턴 앨리 · 그린고트 은행',
    forces: '병력 · 안전 가옥 · 포로 · CK3 소규모 작전',
    politics: '위즌가모트 50석 · 외교/가신 · 삼국지식 인재 등용',
    ministry: '영국 마법부 5대 부서 · 해외 4개 마법부 · 어둠 위기',
  };

  return (
    <div className="split-modal-backdrop" onClick={() => setActiveTab('none')}>
      <div className="ck-panel split-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header with guaranteed 44x44px Close */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={p.crestPath} alt={p.name} className="crest-img" style={{ width: 28, height: 28 }} />
            <strong style={{ color: 'var(--gold-bright)', fontSize: 14.5 }}>{tabTitles[activeTab]}</strong>
          </div>
          <button className="ck-close-btn" onClick={() => setActiveTab('none')} aria-label="패널 닫기">
            ✕
          </button>
        </div>

        {/* ===================== 1. HOUSE TAB ===================== */}
        {activeTab === 'house' && (
          <div className="modal-body-split">
            <div className="scroll-col">
              {/* HOI4 Italy-style Balance of Power (House Head Autocracy vs Council & Kin) */}
              <BalanceOfPowerWidget
                title="가문 힘의 균형 (가주 독재 ↔ 원로·가문 합의)"
                leftTitle="가주 독재"
                leftSubtitle={`가주 ${p.powerHead}%`}
                rightTitle="원로·가문"
                rightSubtitle={`원로 ${p.powerCouncil}%·가문 ${p.powerMembers}%`}
                value={100 - p.powerHead * 2}
                activeZoneLabel={
                  regent
                    ? `섭정 체제 (${regent.name})`
                    : p.powerHead > 50
                      ? '가주 독재 (51%+)'
                      : p.powerHead >= 35
                        ? '합의 통치 (35~50%)'
                        : '허수아비 위기 (<35%)'
                }
                activeZoneEffect={
                  p.powerHead > 50
                    ? '진영 전향·강경 법안 단독 강행 가능 · 반대파 충성 압박 상승'
                    : p.powerHead >= 35
                      ? '가문 내부 안정 · 원로원 5인의 지지로 사업·정치 효율 유지'
                      : '원로원이 주요 결정을 견제 · 권한 회복 또는 타협 시급!'
                }
                leftColor="#c9933b"
                rightColor="#3b7899"
                onTitleClick={() => openGlossary('autocracy')}
                decisions={[
                  {
                    id: 'centralize_edict',
                    label: '가주 칙령 선포',
                    costText: '위신 8',
                    direction: 'left',
                    shiftText: '◀ +12%',
                    onClick: () => store.shiftHouseBop('centralize_edict'),
                  },
                  {
                    id: 'concede_council',
                    label: '원로원 권한 양보',
                    costText: '무료·충성+14',
                    direction: 'right',
                    shiftText: '+12% ▶',
                    onClick: () => store.shiftHouseBop('concede_council'),
                  },
                  {
                    id: 'purge_dissent',
                    label: '원로 견제 공작',
                    costText: '1,000G',
                    direction: 'left',
                    shiftText: '◀ +16%',
                    onClick: () => store.shiftHouseBop('purge_dissent'),
                  },
                  {
                    id: 'share_dividend',
                    label: '가문원 특별 배당',
                    costText: '900G·명성+20',
                    direction: 'right',
                    shiftText: '+8% ▶',
                    onClick: () => store.shiftHouseBop('share_dividend'),
                  },
                ]}
              />
              {p.shortReignMonths > 0 && (
                <div className="ck-card" style={{ padding: '4px 8px', fontSize: 10.5, color: '#ff9ea7', borderColor: '#f06b6b' }}>
                  신임 가주 적응기 진행 중 ({p.shortReignMonths}개월 남음)
                </div>
              )}

              {/* Head, Heir, House-Elves, Wolfsbane */}
              <div className="ck-card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>현재 가주 (플레이어)</div>
                  <div style={{ fontWeight: 800, color: 'var(--gold-bright)' }}>
                    {head?.name} <span className={`ck-badge ck-badge-${head?.tier}`}>{head?.tier}</span>
                  </div>
                  <div style={{ fontSize: 10.5 }}>
                    {head?.age}세 · 상태 {head?.health === 'healthy' ? '건강' : head?.health === 'frail' ? '쇠약' : head?.health === 'critical' ? '위독' : '사망'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>지정 후계자</div>
                  {heir ? (
                    <>
                      <div style={{ fontWeight: 800 }}>
                        {heir.name} <span className={`ck-badge ck-badge-${heir.tier}`}>{heir.tier}</span>
                      </div>
                      <div style={{ fontSize: 10.5 }}>{heir.age}세 {heir.age < 17 ? '(미성년 · 자동 합류 예정)' : '(성인)'}</div>
                    </>
                  ) : (
                    <div>
                      <span style={{ color: 'var(--text-danger)', fontWeight: 700 }}>후계자 공석!</span>
                      <button className="ck-btn ck-btn-crimson" style={{ marginTop: 4, minHeight: 30, fontSize: 10.5 }} onClick={store.adoptHeir}>
                        원거리 방계 입양 (20위신·1,200G)
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 5-Seat House Council */}
              <div className="ck-card">
                <div style={{ fontWeight: 800, fontSize: 12, color: 'var(--gold-bright)', marginBottom: 4 }}>
                  가문 원로원 (House Council · {p.councilIds.length}/5석)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
                  {[0, 1, 2, 3, 4].map((idx) => {
                    const cid = p.councilIds[idx];
                    const ch = cid ? game.characters[cid] : undefined;
                    return (
                      <button
                        key={idx}
                        className="ck-card"
                        style={{ padding: 4, textAlign: 'center', borderColor: ch && ch.loyalty < 40 ? '#f06b6b' : undefined }}
                        onClick={() => {
                          if (ch) {
                            setSelectedCharId(ch.id);
                            setHouseSub('roster');
                          }
                        }}
                      >
                        <div style={{ fontSize: 10, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ch ? ch.name.split(' ')[0] : '공석'}
                        </div>
                        {ch && (
                          <div style={{ fontSize: 9.5, color: ch.loyalty >= 60 ? 'var(--text-good)' : 'var(--text-danger)' }}>
                            {ch.tier} · 충성 {ch.loyalty}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* House-Elves, Wolfsbane, Feast, Vassals */}
              <div className="ck-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                  <span>집요정 <b>{p.houseElves}/3명</b> (유지비·첩보방어·탈출)</span>
                  <button className="ck-btn" style={{ minHeight: 30, fontSize: 10.5 }} onClick={store.toggleElfPolicy}>
                    대우: {p.elfTreatment === 'harsh' ? '가혹' : '존중'}
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                  <span className="ck-term" onClick={() => openGlossary('wolfsbane')}>울프스베인 마법약 자동 공급</span>
                  <button className={`ck-btn ${p.wolfsbaneAuto ? 'ck-btn-emerald' : ''}`} style={{ minHeight: 30, fontSize: 10.5 }} onClick={store.toggleWolfsbane}>
                    {p.wolfsbaneAuto ? '자동 ON' : 'OFF'}
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button className="ck-btn ck-btn-gold" disabled={p.feastCooldown > 0} onClick={store.holdFeast}>
                    가문 연회 개최 (800G · 전체 충성+10 {p.feastCooldown > 0 ? `· ${p.feastCooldown}개월` : ''})
                  </button>
                </div>
                {vassals.length > 0 && (
                  <div style={{ fontSize: 11, color: '#8de4b3' }}>
                    가신 가문 ({vassals.length}): {vassals.map((v) => `${v.name}(충성 ${v.vassalLoyalty})`).join(', ')}
                  </div>
                )}
              </div>
            </div>

            {/* Right Pane: Sub-tabs (Overview/Faction/Ambitions | Roster & Roles | Dynasty Legacies) */}
            <div className="scroll-col">
              <div style={{ display: 'flex', gap: 6 }}>
                <button className={`ck-btn ${houseSub === 'overview' ? 'ck-btn-gold' : ''}`} onClick={() => setHouseSub('overview')}>진영·승계·목표</button>
                <button className={`ck-btn ${houseSub === 'roster' ? 'ck-btn-gold' : ''}`} onClick={() => setHouseSub('roster')}>가문원·직책 ({allHouseChars.length})</button>
                <button className={`ck-btn ${houseSub === 'legacies' ? 'ck-btn-gold' : ''}`} onClick={() => setHouseSub('legacies')}>유산 (명성 {p.renown})</button>
              </div>

              {houseSub === 'overview' && (
                <>
                  <div className="ck-card">
                    <div style={{ fontWeight: 800, color: 'var(--gold-bright)', marginBottom: 4 }}>
                      가문 진영 노선 (현재: {p.faction === 'neutral' ? '중립 실리' : p.faction === 'order' ? '불사조 기사단' : p.faction === 'voldemort' ? '볼드모트 측' : '그린델왈드'})
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 6 }}>
                      가문 전통에 반하는 전향은 가주 영향력 51%+ (독재)에서만 강행 가능합니다.
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(['neutral', 'order', 'voldemort', 'grindelwald'] as FactionId[]).map((f) => (
                        <button
                          key={f}
                          className={`ck-btn ${p.faction === f ? 'ck-btn-gold' : ''}`}
                          onClick={() => store.switchFaction(f)}
                        >
                          {f === 'neutral' ? '중립 실리' : f === 'order' ? '불사조 기사단' : f === 'voldemort' ? '볼드모트 측' : '그린델왈드'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ck-card">
                    <div style={{ fontWeight: 800, color: 'var(--gold-bright)', marginBottom: 4 }}>승계법 (변경 시 위신 15)</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {(['primogeniture', 'partition', 'designation'] as SuccessionLaw[]).map((law) => (
                        <button
                          key={law}
                          className={`ck-btn ${p.successionLaw === law ? 'ck-btn-gold' : ''}`}
                          onClick={() => store.setSuccession(law)}
                        >
                          {law === 'primogeniture' ? '장자 상속' : law === 'partition' ? '분할 상속' : '가주 지명'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="ck-card">
                    <div style={{ fontWeight: 800, color: 'var(--gold-bright)', marginBottom: 4 }}>가문 단기 목표 (Ambitions)</div>
                    {p.ambitions.map((a) => (
                      <div key={a.id} style={{ padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: a.completed ? 'var(--text-good)' : 'var(--text-main)' }}>
                          {a.completed ? '✔ ' : '○ '} {a.title}
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{a.desc} → {a.rewardText}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {houseSub === 'roster' && (
                <>
                  {allHouseChars.map((ch) => {
                    const expanded = selectedCharId === ch.id;
                    return (
                      <div key={ch.id} className="ck-card" style={{ borderColor: expanded ? 'var(--gold-bright)' : undefined }}>
                        <div
                          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                          onClick={() => setSelectedCharId(expanded ? null : ch.id)}
                        >
                          <div>
                            <span className={`ck-badge ck-badge-${ch.tier}`} style={{ marginRight: 5 }}>{ch.tier}</span>
                            <strong>{ch.name}</strong> ({ch.age}세)
                            {ch.id === p.headId && <span className="ck-badge" style={{ marginLeft: 5, color: 'var(--gold-bright)' }}>가주</span>}
                            {ch.inAzkaban && <span className="ck-badge" style={{ marginLeft: 5, background: '#59161e' }}>아즈카반</span>}
                            {ch.injury !== 'none' && <span className="ck-badge" style={{ marginLeft: 5, background: '#78321a' }}>{ch.injury === 'severe' ? '중상' : '경상'}({ch.injuryMonths}m)</span>}
                          </div>
                          <span style={{ fontSize: 11, color: ch.loyalty >= 60 ? 'var(--text-good)' : 'var(--text-danger)' }}>
                            충성 {ch.loyalty}
                          </span>
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 3 }}>
                          결투 {ch.stats.duel} · 정치 {ch.stats.politics} · 경영 {ch.stats.business} · 음모 {ch.stats.intrigue} · 학식 {ch.stats.lore} | 직책: <b>{ch.role}</b>
                        </div>
                        {ch.traits.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                            {ch.traits.map((t) => (
                              <span key={t} className="ck-badge" style={{ fontSize: 9.5 }}>{TRAIT_LABELS[t] ?? t}</span>
                            ))}
                          </div>
                        )}
                        {expanded && ch.age >= 17 && ch.id !== p.headId && !ch.inAzkaban && (
                          <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px solid rgba(197,155,75,0.25)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                              충성 사유: {ch.loyaltyReasons.map((r) => `${r.label}(${r.delta >= 0 ? '+' : ''}${r.delta})`).join(' · ')}
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                              {p.businesses[0] && (
                                <button className="ck-btn" onClick={() => store.assignRole(ch.id, 'business_exec', p.businesses[0].id)}>
                                  사업 경영인 임명
                                </button>
                              )}
                              <button className="ck-btn" onClick={() => store.assignRole(ch.id, 'combat_marshal')}>전투 관리인</button>
                              <button className="ck-btn" onClick={() => store.assignRole(ch.id, 'political_spymaster')}>의회·첩보 사절</button>
                              <button className="ck-btn ck-btn-gold" onClick={() => store.grantAllowance(ch.id)}>용돈 300G (충성+12)</button>
                              {p.successionLaw === 'designation' && !ch.isRetainer && (
                                <button className="ck-btn ck-btn-emerald" onClick={() => store.designateHeir(ch.id)}>후계자 지명</button>
                              )}
                              {ch.injury !== 'none' && (
                                <button className="ck-btn ck-btn-emerald" onClick={() => store.healChar(ch.id)}>성 뭉고 치료 (600G)</button>
                              )}
                              {ch.traits.includes('imperiused') && (
                                <>
                                  <button className="ck-btn ck-btn-emerald" onClick={() => store.handleImperius(ch.id, 'cure')}>임페리우스 치료(600G)</button>
                                  <button className="ck-btn ck-btn-gold" onClick={() => store.handleImperius(ch.id, 'counterintel')}>역정보 공작</button>
                                </>
                              )}
                              {!ch.isRetainer && (
                                <button className="ck-btn ck-btn-crimson" onClick={() => store.disinherit(ch.id)}>태피스트리 제명</button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}

              {houseSub === 'legacies' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(Object.keys(LEGACY_TRACKS) as LegacyTrackId[]).map((tid) => {
                    const tr = LEGACY_TRACKS[tid];
                    const lv = p.legacies[tid];
                    return (
                      <div key={tid} className="ck-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ color: 'var(--gold-bright)' }}>{tr.name} ({lv}/3)</strong>
                          {lv < 3 && (
                            <button className="ck-btn ck-btn-gold" onClick={() => store.unlockLegacy(tid)}>
                              {lv + 1}단계 해금 (명성 {tr.costs[lv]})
                            </button>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                          {tr.tiers.map((t, i) => (
                            <span key={i} style={{ color: i < lv ? 'var(--text-good)' : undefined, marginRight: 8 }}>
                              {i < lv ? '✔' : `${i + 1}.`} {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================== 2. VICTORIA 3 BUSINESS / ALLEYS / GRINGOTTS TAB ===================== */}
        {activeTab === 'business' && <VictoriaBusinessPanel />}

        {/* ===================== 3. FORCES TAB ===================== */}
        {activeTab === 'forces' && (
          <div className="modal-body-split">
            <div className="scroll-col">
              {p.underground && (
                <div className="ck-card" style={{ borderColor: '#f06b6b', background: 'rgba(92,18,26,0.8)' }}>
                  <strong>[지하 항전 상태] 본가 저택이 함락되었습니다!</strong>
                  <p style={{ margin: '4px 0', fontSize: 11 }}>안전 가옥과 그린고트 금고로 항전 중입니다. 병력 18명 이상을 모아 본가를 탈환하십시오.</p>
                  <button className="ck-btn ck-btn-gold" onClick={store.reclaimManor}>본가 저택 역습 탈환전 실행</button>
                </div>
              )}

              <div className="ck-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: 'var(--gold-bright)' }}>가문 사병 (House Guards · 전투력 10/명)</strong>
                  <span>현재 <b>{p.guards}</b> / 목표 <b>{p.targetGuards}</b> (상한 {getMaxGuardsForHouse(game, p)})</span>
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  <button className="ck-btn" onClick={() => store.setTargetGuards(p.targetGuards - 5)}>-5명</button>
                  <button className="ck-btn ck-btn-gold" onClick={() => store.setTargetGuards(p.targetGuards + 5)}>목표 +5명 (전투 관리인 자동 확충)</button>
                  <button className="ck-btn" onClick={store.buySafeHouse}>안전 가옥 매입 ({p.safeHouses}/5 · 3,500G)</button>
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  <button
                    className={`ck-btn ${p.patronusTrained ? 'ck-btn-emerald' : 'ck-btn-gold'}`}
                    disabled={p.patronusTrained || p.patronusTrainingMonths > 0}
                    onClick={store.startPatronus}
                  >
                    {p.patronusTrained
                      ? '✔ 사병 패트로누스 훈련 완료 (디멘터 면역)'
                      : p.patronusTrainingMonths > 0
                        ? `패트로누스 훈련 중 (${p.patronusTrainingMonths}개월)`
                        : '사병 패트로누스 집중 훈련 (1,800G · 3개월)'}
                  </button>
                </div>
              </div>

              {/* Knockturn Alley Outlaws & Species Mercs */}
              {(() => {
                const knockPct = game.alleys.knockturn.shares[p.id] ?? 0;
                const bonus = getKnockturnOutlawBonus(knockPct);
                return (
                  <div className="ck-card">
                    <strong style={{ color: '#ff9ea7' }}>녹턴 앨리 불법 용병 & 종족 지원</strong>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', margin: '3px 0 6px' }}>
                      녹턴 지분 <b>{knockPct}%</b> ({bonus.tierLabel}) · 보유 <b>{p.outlaws}/{bonus.maxOutlaws}명</b> · 거인 공성 <b>{p.giantCharges}회</b> · 뱀파이어 <b>{p.vampireReady ? '준비됨' : '미계약'}</b>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button className="ck-btn ck-btn-crimson" onClick={() => store.hireOutlaws(5)}>범죄자 +5명 고용</button>
                      <button className="ck-btn" onClick={() => store.disbandOutlaws(5)}>용병 -5명 해산</button>
                      <button className="ck-btn ck-btn-crimson" onClick={store.contractVampires}>뱀파이어 야간 계약 (1,200G)</button>
                    </div>
                  </div>
                );
              })()}

              {/* Safe House Prisoners */}
              <div className="ck-card">
                <strong style={{ color: 'var(--gold-bright)' }}>안전 가옥 수감 포로 (6개월마다 장기 억류 위험↑)</strong>
                {Object.values(game.characters).filter((c) => c.imprisonedByHouseId === p.id && c.isAlive).length === 0 ? (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>현재 수감 중인 포로가 없습니다.</div>
                ) : (
                  Object.values(game.characters)
                    .filter((c) => c.imprisonedByHouseId === p.id && c.isAlive)
                    .map((pr) => (
                      <div key={pr.id} style={{ padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700 }}>
                          {pr.name} ({pr.tier}급 · {game.houses[pr.houseId]?.name}) — 억류 {pr.imprisonedMonths}개월
                        </div>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                          <button className="ck-btn ck-btn-gold" style={{ minHeight: 28, fontSize: 10 }} onClick={() => store.disposePrisoner(pr.id, 'ransom')}>몸값 2,500G</button>
                          <button className="ck-btn ck-btn-emerald" style={{ minHeight: 28, fontSize: 10 }} onClick={() => store.disposePrisoner(pr.id, 'hook')}>강한 약점</button>
                          <button className="ck-btn" style={{ minHeight: 28, fontSize: 10 }} onClick={() => store.disposePrisoner(pr.id, 'auror')}>오러 인계</button>
                          <button className="ck-btn ck-btn-crimson" style={{ minHeight: 28, fontSize: 10 }} onClick={() => store.disposePrisoner(pr.id, 'execute')}>비밀 처형</button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>

            {/* Right Pane: Defense Squad Preset, Engagement Rules, Quick Raid & Battle Reports */}
            <div className="scroll-col">
              <div className="ck-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <strong style={{ color: 'var(--gold-bright)' }}>기본 출격/방어 스쿼드 프리셋 & 교전 수칙</strong>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {game.battleReports.length > 0 && (
                      <button
                        className="ck-btn ck-btn-gold"
                        style={{ minHeight: 30, fontSize: 10.5 }}
                        onClick={() => store.openBattleWindow(game.battleReports[0].id)}
                      >
                        최근 전투 창
                      </button>
                    )}
                    <button className="ck-btn" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => openSubModal('battle_reports')}>
                      전투 보고서 ({game.battleReports.length})
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, margin: '6px 0', flexWrap: 'wrap' }}>
                  {(['stun', 'standard', 'unforgivable'] as EngagementRule[]).map((r) => (
                    <button
                      key={r}
                      className={`ck-btn ${p.defenseRule === r ? (r === 'unforgivable' ? 'ck-btn-crimson' : 'ck-btn-gold') : ''}`}
                      style={{ minHeight: 30, fontSize: 10.5 }}
                      onClick={() => store.updateDefensePreset('', r)}
                    >
                      {r === 'stun' ? '제압·생포 위주' : r === 'standard' ? '표준 교전' : '금지된 저주 (+35%·Heat↑)'}
                    </button>
                  ))}
                  <button
                    className={`ck-btn ${p.headInCombat ? 'ck-btn-crimson' : ''}`}
                    style={{ minHeight: 30, fontSize: 10.5 }}
                    onClick={() => store.updateDefensePreset('', undefined, !p.headInCombat)}
                  >
                    가주 친정 출격: {p.headInCombat ? 'ON (승리시 영향력+6%)' : 'OFF (후방 총괄)'}
                  </button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {activeAdults
                    .filter((c) => c.id !== p.headId)
                    .map((c) => {
                      const picked = p.defensePresetIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          className={`ck-btn ${picked ? 'ck-btn-gold' : ''}`}
                          style={{ minHeight: 30, fontSize: 10.5 }}
                          onClick={() => store.updateDefensePreset(c.id)}
                        >
                          {picked ? '✔ ' : ''}{c.name} ({c.tier} · 결투{c.stats.duel})
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="ck-card">
                <strong style={{ color: '#ff9ea7' }}>경쟁 가문 습격 작전 결재</strong>
                <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <select
                    value={raidTargetId}
                    onChange={(e) => setRaidTargetId(e.target.value)}
                    style={{ background: '#111622', color: '#efe5cf', border: '1px solid var(--gold-mid)', borderRadius: 4, padding: '6px 8px', minHeight: 36 }}
                  >
                    <option value="">대상 가문 선택...</option>
                    {Object.values(game.houses)
                      .filter((h) => !h.isDestroyed && h.id !== p.id)
                      .map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({p.diplomacy[h.id]?.state ?? 'neutral'})
                        </option>
                      ))}
                  </select>
                  <button
                    className="ck-btn ck-btn-crimson"
                    disabled={!raidTargetId}
                    onClick={() => store.launchRaid(raidTargetId, 'business', p.defenseRule)}
                  >
                    사업장 타격
                  </button>
                  <button
                    className="ck-btn ck-btn-crimson"
                    disabled={!raidTargetId}
                    onClick={() => store.launchRaid(raidTargetId, 'manor', p.defenseRule)}
                  >
                    본가 습격
                  </button>
                  {p.giantCharges > 0 && (
                    <button
                      className="ck-btn ck-btn-crimson"
                      disabled={!raidTargetId}
                      onClick={() => store.launchRaid(raidTargetId, 'manor', p.defenseRule, true)}
                    >
                      거인 공성 투입!
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== 4. POLITICS TAB ===================== */}
        {activeTab === 'politics' && (
          <div className="modal-body-split">
            <div className="scroll-col">
              {/* HOI4 Italy-style Political Faction Balance of Power */}
              {(() => {
                const pb = game.ministry.factions.purebloods;
                const rf = game.ministry.factions.reformers;
                const bu = game.ministry.factions.bureaucrats;
                const polVal = (rf - pb) * 2;
                return (
                  <BalanceOfPowerWidget
                    title="마법 의회 파벌 균형 (순혈 보수 ↔ 개혁·기사단)"
                    leftTitle="순혈 보수파"
                    leftSubtitle={`세력 ${pb}%`}
                    rightTitle="개혁·기사단"
                    rightSubtitle={`세력 ${rf}% · 관료 ${bu}%`}
                    value={polVal}
                    activeZoneLabel={
                      pb >= rf + 10 ? '순혈 보수 우세' : rf >= pb + 10 ? '개혁 연대 우세' : '관료파 균형 유지'
                    }
                    activeZoneEffect={
                      pb >= rf + 10
                        ? '순혈 특권·녹턴 앨리·비인간 규제 법안 통과 확률 대폭 상승'
                        : rf >= pb + 10
                          ? '반어둠·오러 권한·늑대인간 보호·개혁 법안 찬성표 우세'
                          : '중도 관료파가 캐스팅보트 행사 · 표 매수와 로비가 결정적!'
                    }
                    leftColor="#a8323e"
                    rightColor="#2d7a5e"
                    decisions={[
                      {
                        id: 'pol_pureblood',
                        label: '순혈 보수 연대 후원',
                        costText: '1,200G',
                        direction: 'left',
                        shiftText: '◀ 순혈+9%',
                        onClick: () => store.shiftPoliticsBop('pureblood'),
                      },
                      {
                        id: 'pol_reform',
                        label: '개혁·기사단 연대 후원',
                        costText: '1,200G',
                        direction: 'right',
                        shiftText: '개혁+9% ▶',
                        onClick: () => store.shiftPoliticsBop('reform'),
                      },
                    ]}
                  />
                );
              })()}

              <div style={{ display: 'flex', gap: 6 }}>
                <button className={`ck-btn ${polSub === 'wizengamot' ? 'ck-btn-gold' : ''}`} onClick={() => setPolSub('wizengamot')}>위즌가모트 (50석)</button>
                <button className={`ck-btn ${polSub === 'diplomacy' ? 'ck-btn-gold' : ''}`} onClick={() => setPolSub('diplomacy')}>가문 외교 · 언론</button>
                <button className={`ck-btn ${polSub === 'recruit' ? 'ck-btn-gold' : ''}`} onClick={() => setPolSub('recruit')}>원작 인물 등용</button>
              </div>

              {polSub === 'wizengamot' && (
                <>
                  {game.wizengamot.elderSeatVoteOpen && (
                    <div className="ck-card" style={{ borderColor: 'var(--gold-bright)', background: 'rgba(72,52,16,0.75)' }}>
                      <strong>★ 위즌가모트 종신 원로위원 특별 투표 개방!</strong>
                      <p style={{ margin: '4px 0', fontSize: 11 }}>위원 설득 투표 통과 시 영구 의석 +1석과 최고 위신을 획득합니다.</p>
                      <button className="ck-btn ck-btn-gold" onClick={store.runElderVote}>원로위원 투표 진행 (로비 2,500G)</button>
                    </div>
                  )}

                  {game.wizengamot.activeVote ? (
                    <div className="ck-card" style={{ borderColor: 'var(--gold-bright)' }}>
                      {(() => {
                        const v = game.wizengamot.activeVote!;
                        const bill = game.wizengamot.bills.find((b) => b.id === v.billId)!;
                        return (
                          <>
                            <strong style={{ color: 'var(--gold-bright)' }}>
                              상정 안건: {bill.name} ({v.isRepeal ? '폐지안' : '제정안'})
                            </strong>
                            <div style={{ fontSize: 11.5, margin: '4px 0' }}>{bill.effectSummary}</div>
                            <div style={{ fontSize: 12.5, fontWeight: 800, margin: '6px 0' }}>
                              찬성 <span style={{ color: 'var(--text-good)' }}>{v.predictedYes}석</span> vs 반대{' '}
                              <span style={{ color: 'var(--text-danger)' }}>{v.predictedNo}석</span> (부재 기권 {v.absentSeats}석)
                            </div>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                              <button className={`ck-btn ${v.playerChoice === 'yes' ? 'ck-btn-emerald' : ''}`} onClick={() => store.updateVote('yes')}>찬성 표결</button>
                              <button className={`ck-btn ${v.playerChoice === 'no' ? 'ck-btn-crimson' : ''}`} onClick={() => store.updateVote('no')}>반대 표결</button>
                              <button className="ck-btn ck-btn-gold" onClick={() => store.updateVote(undefined, true)}>표 매수 +1석 (뇌물)</button>
                              <button className="ck-btn ck-btn-crimson" onClick={store.finalizeVote}>최종 표결 확정!</button>
                            </div>
                            <div style={{ maxHeight: 110, overflowY: 'auto', fontSize: 10.5, color: 'var(--text-muted)' }}>
                              {v.voteReasons.slice(0, 10).map((r, i) => (
                                <div key={i}>
                                  • <b>{r.houseName}</b> ({r.seats}석 · {r.stance === 'yes' ? '찬' : r.stance === 'no' ? '반' : '기권'}): {r.reason}
                                </div>
                              ))}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="ck-card" style={{ fontSize: 11.5 }}>
                      아군 의석 <b>{p.seats + game.wizengamot.elderSeatSeatsHeldByPlayer}석</b> · 우측 법안 목록(15종)에서 제정/폐지안을 직접 상정하거나 6월·12월 정기 회기를 기다리십시오.
                    </div>
                  )}
                </>
              )}

              {polSub === 'diplomacy' && (
                <div className="ck-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <strong style={{ color: 'var(--gold-bright)' }}>예언자 일보 언론전 & 리타 스키터 비밀</strong>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button className="ck-btn ck-btn-gold" onClick={() => store.runPress()}>가문 이미지 홍보 (여론+12 · Heat-8)</button>
                    <button className="ck-btn ck-btn-crimson" disabled={game.world.ritaBlackmailed} onClick={store.blackmailRita}>
                      {game.world.ritaBlackmailed ? '✔ 리타 스키터 약점 확보(-40%)' : '리타 스키터 불법 애니마구스 조사 (1,000G)'}
                    </button>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    개별 가문 휴전 협정 · 가신 서약 · 첩보는 우측 목록이나 지도의 가문 문장을 탭하십시오.
                  </div>
                </div>
              )}

              {polSub === 'recruit' && (
                <div className="ck-card" style={{ fontSize: 11.5 }}>
                  <strong style={{ color: 'var(--gold-bright)' }}>삼국지식 다단계 등용 규칙</strong>
                  <p style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>
                    이념이 정면 충돌하면 영입 0%! 3단계 교섭을 거쳐야 외부 가신으로 합류합니다. S급 전설 인물 및 스네이프(단독 이중첩자)는 영구 영입 불가.
                  </p>
                </div>
              )}
            </div>

            {/* Right Pane */}
            <div className="scroll-col">
              {polSub === 'wizengamot' &&
                game.wizengamot.bills.map((bill) => (
                  <div key={bill.id} className="ck-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 11.5 }}>
                        <span className="ck-badge" style={{ marginRight: 5 }}>{bill.category}</span>
                        {bill.name} {bill.active && <span style={{ color: 'var(--text-good)' }}>[시행 중]</span>}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{bill.effectSummary}</div>
                    </div>
                    <button
                      className="ck-btn"
                      style={{ minHeight: 32, flexShrink: 0 }}
                      disabled={bill.cooldown > 0 || Boolean(game.wizengamot.activeVote)}
                      onClick={() => store.proposeBill(bill.id)}
                    >
                      {bill.cooldown > 0 ? `${bill.cooldown}m` : bill.active ? '폐지 발의' : '법안 상정'}
                    </button>
                  </div>
                ))}

              {polSub === 'diplomacy' &&
                Object.values(game.houses)
                  .filter((h) => !h.isDestroyed && h.id !== p.id)
                  .map((h) => {
                    const rel = p.diplomacy[h.id];
                    return (
                      <div key={h.id} className="ck-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <img src={h.crestPath} alt={h.name} className="crest-img" style={{ width: 28, height: 28 }} />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 11.5 }}>{h.name} ({h.seats}석)</div>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                              {rel?.state} ({rel?.score}) {rel?.truceMonths ? `· 휴전 ${rel.truceMonths}m` : ''}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="ck-btn" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => openSubModal('house_detail', h.id)}>상세</button>
                          <button className="ck-btn ck-btn-emerald" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => openSubModal('truce', h.id)}>휴전</button>
                        </div>
                      </div>
                    );
                  })}

              {polSub === 'recruit' &&
                Object.values(game.characters)
                  .filter((c) => c.houseId === 'independent' && c.isAlive)
                  .map((c) => (
                    <div key={c.id} className="ck-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <div>
                        <span className={`ck-badge ck-badge-${c.tier}`} style={{ marginRight: 5 }}>{c.tier}</span>
                        <strong style={{ fontSize: 12 }}>{c.name}</strong>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                          결투{c.stats.duel} · 정치{c.stats.politics} · 음모{c.stats.intrigue} · {c.note}
                        </div>
                      </div>
                      <button
                        className="ck-btn ck-btn-gold"
                        style={{ minHeight: 32, flexShrink: 0, fontSize: 10.5 }}
                        disabled={c.tier === 'S' || c.traits.includes('snape_double_agent') || c.inAzkaban}
                        onClick={() => store.recruitStep(c.id)}
                      >
                        {c.tier === 'S' || c.traits.includes('snape_double_agent')
                          ? '영입 불가'
                          : c.inAzkaban
                            ? '수감 중'
                            : `등용 교섭 (${c.recruitStep}/3)`}
                      </button>
                    </div>
                  ))}
            </div>
          </div>
        )}

        {/* ===================== 5. MINISTRY & FOREIGN MINISTRIES TAB ===================== */}
        {activeTab === 'ministry' && (
          <div className="modal-body-split">
            <div className="scroll-col">
              {/* CK3 Character Interaction Panel for the British Minister of Magic */}
              <MinisterInteractionPanel />

              {/* Voldemort Resurrection & Horcrux Control */}
              <div className="ck-card" style={{ borderColor: game.world.voldemortResurrected ? '#f06b6b' : 'var(--gold-mid)' }}>
                <strong style={{ color: game.world.voldemortResurrected ? '#ff9ea7' : 'var(--gold-bright)' }}>
                  {game.world.voldemortResurrected
                    ? `어둠의 마왕 볼드모트 부활 상태 · 호크룩스 약화 (${game.world.horcruxesDestroyed}/4)`
                    : `볼드모트 부활 징후 (${Math.round(game.world.voldemortProgress)}%)`}
                </strong>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', margin: '3px 0 6px' }}>
                  {game.world.voldemortResurrected
                    ? '호크룩스 4단계를 모두 약화시켜야 최후 결전으로 볼드모트를 격퇴할 수 있습니다.'
                    : '방치하면 1995년경 자동 부활합니다. 공작으로 지연하거나 비밀 지원으로 앞당길 수 있습니다.'}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {!game.world.voldemortResurrected ? (
                    <>
                      <button className="ck-btn ck-btn-emerald" onClick={() => store.interveneVoldemort('delay')}>부활 방해·지연 (1,800G)</button>
                      <button className="ck-btn ck-btn-crimson" onClick={() => store.interveneVoldemort('accelerate')}>비밀 지원·가속 (1,500G)</button>
                    </>
                  ) : (
                    <>
                      <button className="ck-btn ck-btn-gold" disabled={game.world.horcruxesDestroyed >= 4} onClick={() => store.interveneVoldemort('horcrux')}>
                        호크룩스 단서 추적·파괴 (2,500G · {game.world.horcruxesDestroyed}/4)
                      </button>
                      <button className="ck-btn ck-btn-crimson" onClick={() => store.interveneVoldemort('final_battle')}>
                        최후 결전 개시!
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 4 Foreign Ministries (Off-Map Status-Based Support!) */}
              <div className="ck-card">
                <strong style={{ color: 'var(--gold-bright)' }}>해외 마법부 지원 요청 (지도 외 세력 · 신분 기반)</strong>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 6 }}>
                  {(Object.keys(FOREIGN_MINISTRIES) as ForeignMinistryId[]).map((fid) => {
                    const fm = FOREIGN_MINISTRIES[fid];
                    const cd = game.ministry.foreignCooldowns[fid];
                    return (
                      <div key={fid} className="ck-card" style={{ padding: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: 11.5, color: 'var(--gold-bright)' }}>{fm.name}</div>
                        <div style={{ fontSize: 9.5, color: 'var(--text-muted)', margin: '2px 0' }}>조건: {fm.requirement}</div>
                        <div style={{ fontSize: 10, marginBottom: 5 }}>{fm.effectText}</div>
                        <button
                          className="ck-btn ck-btn-gold"
                          style={{ width: '100%', minHeight: 30, fontSize: 10.5 }}
                          disabled={cd > 0}
                          onClick={() => store.requestForeign(fid)}
                        >
                          {cd > 0 ? `쿨다운 ${cd}개월` : fm.actionName}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Pane: 5 British Ministry Departments with 4-rank ladder & Fudge Pushback */}
            <div className="scroll-col">
              {(Object.keys(game.ministry.departments) as MinistryDeptId[]).map((did) => {
                const d = game.ministry.departments[did];
                const inf = d.influenceByHouse[p.id] ?? 0;
                const envoy = d.playerEnvoyId ? game.characters[d.playerEnvoyId] : undefined;
                return (
                  <div key={did} className="ck-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ color: 'var(--gold-bright)' }}>{d.name}</strong>
                      <span className="ck-badge" style={{ borderColor: inf >= 65 ? '#6be09b' : undefined }}>
                        내 영향력 {inf}% {inf >= 65 ? '(장악!)' : ''}
                      </span>
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)', margin: '3px 0' }}>
                      현 국장: {d.headName} · 퍼지/파벌 견제: {d.fudgePushback} · 아군 파견: <b>{envoy ? `${envoy.name} (Lv.${envoy.ministryRank})` : '없음'}</b>
                    </div>
                    <div style={{ fontSize: 10.5, marginBottom: 6 }}>특권: {d.privilegeText}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      <button className="ck-btn ck-btn-gold" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => store.supportDept(did, 'merit')}>
                        공로 몰아주기 (1,500G · +14%)
                      </button>
                      <button className="ck-btn" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => store.supportDept(did, 'fudge_donation')}>
                        장관 후원·견제 완화 (2,200G · +18%)
                      </button>
                      {inf >= 65 && (
                        <button className="ck-btn ck-btn-emerald" style={{ minHeight: 30, fontSize: 10.5 }} disabled={d.actionCooldown > 0} onClick={() => store.useDeptPriv(did)}>
                          {d.actionCooldown > 0 ? `특권 ${d.actionCooldown}m` : '부서 장악 특권 발동'}
                        </button>
                      )}
                      {!envoy && activeAdults.find((c) => c.id !== p.headId && c.role === 'none') && (
                        <button
                          className="ck-btn"
                          style={{ minHeight: 30, fontSize: 10.5 }}
                          onClick={() => {
                            const free = activeAdults.find((c) => c.id !== p.headId && c.role === 'none');
                            if (free) store.assignRole(free.id, 'ministry_envoy', did);
                          }}
                        >
                          유휴 가문원 파견
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
