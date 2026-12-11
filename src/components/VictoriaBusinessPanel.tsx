import React, { useState } from 'react';
import { BUSINESS_SECTORS } from '../data/worldData';
import { calcAlleySharePrice, getGringottsFeeRate } from '../engine/helpers';
import { BusinessSectorId } from '../engine/types';
import { useGameStore } from '../store/gameStore';

/**
 * Victoria 3 Style Economy, Market Price Coins, Building PM Registry,
 * Alley Ownership Share Stacked Bar, and Gringotts Treasury Ledger
 */
export const VictoriaBusinessPanel: React.FC = () => {
  const store = useGameStore();
  const { game, openGlossary } = store;
  const [rightView, setRightView] = useState<'alleys' | 'gringotts' | 'construct'>('alleys');
  const [selectedAlley, setSelectedAlley] = useState<'diagon' | 'knockturn'>('diagon');

  if (!game) return null;
  const p = game.houses[game.playerHouseId];
  const alley = game.alleys[selectedAlley];

  // Build stacked ownership segments for Victoria 3 Financial District Share Bar
  const sortedOwners = Object.entries(alley.shares)
    .filter(([, pct]) => pct > 0)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 8, gap: 6 }}>
      {/* Victoria 3 Top Market Price & Demand Ticker Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(90px, 1fr))',
          gap: 5,
          flexShrink: 0,
          overflowX: 'auto',
        }}
      >
        {(Object.keys(BUSINESS_SECTORS) as BusinessSectorId[]).map((sid) => {
          const sec = BUSINESS_SECTORS[sid];
          const mult = game.world.marketMultipliers[sid];
          const diffPct = Math.round((mult - 1) * 100);
          const isBoom = diffPct >= 10;
          const isBust = diffPct <= -10;
          return (
            <div
              key={sid}
              className="ck-card"
              style={{
                padding: '4px 6px',
                background: 'linear-gradient(180deg, rgba(35,30,22,0.95), rgba(16,18,24,0.96))',
                borderColor: isBoom ? '#e4c37b' : isBust ? '#b56c47' : 'rgba(197,155,75,0.35)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
                <span style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--text-main)' }}>{sec.shortName.replace(' ', '')}</span>
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 800,
                    color: isBoom ? '#ffd873' : isBust ? '#f08a6b' : '#b8c4d4',
                  }}
                >
                  {isBoom ? `금화+${diffPct}%▲` : isBust ? `동화${diffPct}%▼` : `은화${diffPct >= 0 ? '+' : ''}${diffPct}%`}
                </span>
              </div>
              {/* Vic3 Market Balance Mini-Bar */}
              <div style={{ height: 4, borderRadius: 2, background: '#11161f', marginTop: 4, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, Math.max(15, mult * 60))}%`,
                    height: '100%',
                    background: isBoom ? '#e4c37b' : isBust ? '#b85042' : '#5885a8',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: Left = Vic3 Building Registry | Right = Ownership / Gringotts / Construction */}
      <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 8, overflow: 'hidden' }}>
        {/* Left: Victoria 3 Building Cards with Production Methods (PMs) & Reserve Bar */}
        <div className="scroll-col">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: 12, color: 'var(--gold-bright)' }}>
              가문 산업 건물 원장 (경영인 자율 확장 · Lv.1~4)
            </strong>
            <button
              className={`ck-btn ${rightView === 'construct' ? 'ck-btn-gold' : ''}`}
              style={{ minHeight: 28, padding: '2px 8px', fontSize: 10.5 }}
              onClick={() => setRightView('construct')}
            >
              + 신규 산업 건설
            </button>
          </div>

          {p.businesses.map((biz) => {
            const exec = biz.executiveId ? game.characters[biz.executiveId] : undefined;
            const sec = BUSINESS_SECTORS[biz.sector];
            const mult = game.world.marketMultipliers[biz.sector];
            const nextCost = biz.level < 4 ? (sec.upgradeCost[biz.level as 1 | 2 | 3] ?? 0) : 0;
            return (
              <div
                key={biz.id}
                className="ck-card"
                style={{
                  background: 'linear-gradient(180deg, rgba(33,29,24,0.95), rgba(16,20,28,0.97))',
                  border: '1.5px solid rgba(197,155,75,0.6)',
                  padding: '7px 9px',
                }}
              >
                {/* Building Header + Level Brass Badge + Productivity */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: 'linear-gradient(180deg, #c99b42, #7a5616)',
                        color: '#fff',
                        fontWeight: 800,
                        fontSize: 10.5,
                      }}
                    >
                      Lv.{biz.level}
                    </span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12, color: 'var(--gold-bright)' }}>{biz.name}</div>
                      <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                        경영인: <b>{exec ? `${exec.name} (경영 ${exec.stats.business})` : '공석 (-28%)'}</b> · 시세 ×{mult.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-good)' }}>
                      +{biz.monthlyProfit.toLocaleString()}G
                    </div>
                    <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>월 순생산성</div>
                  </div>
                </div>

                {/* Vic3 Expansion Reserve / Growth Progress Bar */}
                <div style={{ marginTop: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, marginBottom: 2 }}>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {biz.status === 'damaged' ? `피해 복구 중 (${biz.damagedMonths}개월)` : '경영인 자율 확장 적립률'}
                    </span>
                    <b style={{ color: biz.growthProgress >= 100 ? 'var(--text-good)' : 'var(--gold-bright)' }}>
                      {biz.level >= 4 ? '카르텔 최대치' : `${biz.growthProgress}%`}
                    </b>
                  </div>
                  <div style={{ height: 7, borderRadius: 3, background: '#0e131c', border: '1px solid var(--gold-dim)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${biz.level >= 4 ? 100 : biz.growthProgress}%`,
                        height: '100%',
                        background: biz.growthProgress >= 100 ? '#4ec986' : 'linear-gradient(90deg, #9c7429, #e4c37b)',
                      }}
                    />
                  </div>
                </div>

                {/* Victoria 3 Production Method (PM) Toggle Row + Investment */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 9.5, color: 'var(--text-muted)', marginRight: 2 }}>생산방식(PM):</span>
                  {(['conservative', 'balanced', 'aggressive'] as const).map((m) => (
                    <button
                      key={m}
                      className={`ck-btn ${biz.expansionMode === m ? 'ck-btn-gold' : ''}`}
                      style={{ minHeight: 26, padding: '2px 7px', fontSize: 10 }}
                      onClick={() => store.setBizDirective(biz.id, m, false)}
                    >
                      {m === 'aggressive' ? '공격 증설' : m === 'balanced' ? '표준 가동' : '안정 배당'}
                    </button>
                  ))}
                  <button
                    className="ck-btn"
                    style={{ minHeight: 26, padding: '2px 7px', fontSize: 10 }}
                    onClick={() => store.setBizDirective(biz.id, biz.expansionMode, true)}
                  >
                    +1,000G 투자
                  </button>
                  {biz.level < 4 && biz.growthProgress >= 100 && (
                    <button
                      className="ck-btn ck-btn-emerald"
                      style={{ minHeight: 26, padding: '2px 8px', fontSize: 10 }}
                      onClick={() => store.upgradeBusiness(biz.id)}
                    >
                      ▲ Lv.{biz.level + 1} 승급 ({nextCost.toLocaleString()}G)
                    </button>
                  )}
                  {!exec && (
                    <button
                      className="ck-btn"
                      style={{ minHeight: 26, padding: '2px 7px', fontSize: 10 }}
                      onClick={() => store.hireDeputy(biz.id)}
                    >
                      임시 대리인(300G)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Vic3 Ownership Share District / Gringotts Treasury / New Construction */}
        <div className="scroll-col">
          <div style={{ display: 'flex', gap: 5 }}>
            <button className={`ck-btn ${rightView === 'alleys' ? 'ck-btn-gold' : ''}`} style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => setRightView('alleys')}>
              앨리 소유 지분전
            </button>
            <button className={`ck-btn ${rightView === 'gringotts' ? 'ck-btn-gold' : ''}`} style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => setRightView('gringotts')}>
              그린고트 원장
            </button>
            <button className={`ck-btn ${rightView === 'construct' ? 'ck-btn-gold' : ''}`} style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => setRightView('construct')}>
              신규 건설 (6대 산업)
            </button>
          </div>

          {rightView === 'alleys' && (
            <div className="ck-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', gap: 5 }}>
                <button
                  className={`ck-btn ${selectedAlley === 'diagon' ? 'ck-btn-gold' : ''}`}
                  style={{ flex: 1, minHeight: 30, fontSize: 10.5 }}
                  onClick={() => setSelectedAlley('diagon')}
                >
                  다이애건 ({game.alleys.diagon.shares[p.id] ?? 0}%)
                </button>
                <button
                  className={`ck-btn ${selectedAlley === 'knockturn' ? 'ck-btn-crimson' : ''}`}
                  style={{ flex: 1, minHeight: 30, fontSize: 10.5 }}
                  onClick={() => setSelectedAlley('knockturn')}
                >
                  녹턴 앨리 ({game.alleys.knockturn.shares[p.id] ?? 0}%)
                </button>
              </div>

              {/* Vic3 Financial District 100% Ownership Stacked Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginBottom: 3 }}>
                  <span className="ck-term" onClick={() => openGlossary('alleyShare')}>
                    소유권 분포 (합계 100% · 월 배당 {alley.monthlyPool.toLocaleString()}G)
                  </span>
                  <span>분기 매입 {alley.quarterlyBought}/10%</span>
                </div>
                <div style={{ height: 14, borderRadius: 4, overflow: 'hidden', display: 'flex', border: '1px solid var(--gold-mid)' }}>
                  {sortedOwners.map(([ownerId, pct]) => (
                    <div
                      key={ownerId}
                      title={`${ownerId}: ${pct}%`}
                      style={{
                        width: `${pct}%`,
                        background:
                          ownerId === p.id
                            ? '#e4c37b'
                            : ownerId === 'neutral'
                              ? '#394354'
                              : game.houses[ownerId]?.color ?? '#5a687a',
                      }}
                    />
                  ))}
                </div>
              </div>

              {sortedOwners.map(([ownerId, pct]) => {
                const isMe = ownerId === p.id;
                const ownerName = ownerId === 'neutral' ? '중립 매물(그린고트)' : game.houses[ownerId]?.name ?? ownerId;
                const price1 = calcAlleySharePrice(alley, p.id, 1, ownerId);
                return (
                  <div
                    key={ownerId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '3px 0',
                      borderBottom: '1px solid rgba(255,255,255,0.06)',
                    }}
                  >
                    <span style={{ fontSize: 11 }}>
                      <b style={{ color: isMe ? 'var(--gold-bright)' : undefined }}>{ownerName}</b> · <b>{pct}%</b>
                    </span>
                    {!isMe && (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="ck-btn ck-btn-gold"
                          style={{ minHeight: 26, padding: '2px 7px', fontSize: 10 }}
                          onClick={() => store.buyAlley(selectedAlley, ownerId, 1)}
                        >
                          1% 매입 ({price1.toLocaleString()}G)
                        </button>
                        {ownerId !== 'neutral' && pct >= 3 && (
                          <button
                            className="ck-btn ck-btn-crimson"
                            style={{ minHeight: 26, padding: '2px 7px', fontSize: 10 }}
                            onClick={() => store.seizeAlley(selectedAlley, ownerId)}
                          >
                            강탈전
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {rightView === 'gringotts' && (
            <div className="ck-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: 'var(--gold-bright)', fontSize: 12 }}>그린고트 국고 원장</strong>
                <span className="ck-term ck-badge" onClick={() => openGlossary('goblinFavor')}>
                  도깨비 우호 {Math.round(p.goblinFavor)} (수수료 {(getGringottsFeeRate(game, p) * 100).toFixed(1)}%)
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                <div className="ck-card" style={{ padding: '4px 6px' }}>
                  <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>저택 현금 (약탈 위험)</div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--gold-bright)' }}>{p.manorCash.toLocaleString()}G</div>
                </div>
                <div className="ck-card" style={{ padding: '4px 6px', borderColor: '#6be09b' }}>
                  <div style={{ fontSize: 9.5, color: '#8de4b3' }}>그린고트 금고 (100% 안전)</div>
                  <div style={{ fontSize: 13.5, fontWeight: 800, color: '#8de4b3' }}>{p.gringottsVault.toLocaleString()}G</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                <button className="ck-btn ck-btn-emerald" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => store.transferVault('deposit', 1000)}>+1k 예치</button>
                <button className="ck-btn ck-btn-emerald" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => store.transferVault('deposit', 3000)}>+3k 예치</button>
                <button className="ck-btn ck-btn-gold" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => store.transferVault('withdraw', 1000)}>-1k 인출</button>
                <button className="ck-btn ck-btn-gold" style={{ minHeight: 30, fontSize: 10.5 }} onClick={() => store.transferVault('withdraw', 3000)}>-3k 인출</button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                <button className="ck-btn" style={{ minHeight: 28, fontSize: 10 }} onClick={() => store.takeLoan('credit', 3000)}>신용 대출 3,000G</button>
                <button className="ck-btn" style={{ minHeight: 28, fontSize: 10 }} onClick={() => store.takeLoan('collateral', 6000)}>담보 대출 6,000G</button>
                <button className="ck-btn ck-btn-gold" style={{ minHeight: 28, fontSize: 10 }} onClick={store.reconcileGoblins}>도깨비 화해 (1.5k)</button>
                <button className="ck-btn ck-btn-gold" style={{ minHeight: 28, fontSize: 10 }} onClick={store.buyGoblinHeirloom}>가보 매입 (우호70+)</button>
              </div>
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 5 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--gold-bright)', marginBottom: 3 }}>
                  가문 가보 ({p.heirlooms.length}/3)
                </div>
                {p.heirlooms.map((hl) => (
                  <div key={hl.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, padding: '2px 0' }}>
                    <span>{hl.name} ({hl.location === 'vault' ? '금고 보관' : '착용 중'})</span>
                    <button className="ck-btn" style={{ minHeight: 24, padding: '1px 6px', fontSize: 9.5 }} onClick={() => store.toggleHeirloom(hl.id)}>
                      {hl.location === 'vault' ? '착용' : '금고로'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {rightView === 'construct' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
              {(Object.keys(BUSINESS_SECTORS) as BusinessSectorId[]).map((sid) => {
                const sec = BUSINESS_SECTORS[sid];
                const owned = p.businesses.some((b) => b.sector === sid);
                return (
                  <div key={sid} className="ck-card" style={{ padding: 6 }}>
                    <div style={{ fontWeight: 800, fontSize: 11, color: 'var(--gold-bright)' }}>{sec.shortName}</div>
                    <div style={{ fontSize: 9.5, color: 'var(--text-muted)', margin: '2px 0 4px' }}>
                      시세 ×{game.world.marketMultipliers[sid].toFixed(2)} {sec.needsPermit ? '· 허가 필요' : ''}
                    </div>
                    <button
                      className="ck-btn ck-btn-gold"
                      style={{ width: '100%', minHeight: 28, fontSize: 10 }}
                      disabled={owned}
                      onClick={() => store.openBusiness(sid)}
                    >
                      {owned ? '운영 중' : `건설 (${sec.upgradeCost[0].toLocaleString()}G)`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
