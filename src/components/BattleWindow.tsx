import React, { useEffect, useState } from 'react';
import { Shield, Swords, Skull, Lock } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

/**
 * Rebel Inc. × Crusader Kings 3 Floating Vignette Battle Window
 * Pops up as a compact atmospheric square tactical window over the map,
 * focusing on House Named Wizards (Knights) clashing across 3 CK3 phases.
 */
export const BattleWindow: React.FC = () => {
  const { game, activeBattleReportId, closeBattleWindow } = useGameStore();
  const [phaseIdx, setPhaseIdx] = useState(1); // 1 -> 2 -> 3

  useEffect(() => {
    setPhaseIdx(1);
  }, [activeBattleReportId]);

  if (!game || !activeBattleReportId) return null;
  const report = game.battleReports.find((r) => r.id === activeBattleReportId);
  if (!report) return null;

  const p = game.houses[game.playerHouseId];
  const atkPct = Math.round((report.attackerPower / Math.max(1, report.attackerPower + report.defenderPower)) * 100);
  const shownLines =
    phaseIdx === 1
      ? report.phases.slice(0, 2)
      : phaseIdx === 2
        ? report.phases.slice(0, Math.max(3, report.phases.length - 1))
        : report.phases;

  const mySquad = p.defensePresetIds
    .map((id) => game.characters[id])
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  if (p.headInCombat && game.characters[p.headId]) {
    mySquad.unshift(game.characters[p.headId]);
  }

  return (
    <div
      style={{
        position: 'absolute',
        right: 'max(14px, env(safe-area-inset-right))',
        bottom: 14,
        zIndex: 58,
        width: 'min(480px, 86vw)',
        maxHeight: 'calc(100% - 62px)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        borderRadius: 8,
        border: '2px solid var(--gold-bright)',
        boxShadow: '0 12px 36px rgba(0,0,0,0.92)',
        background: '#11151d',
      }}
    >
      {/* Rebel Inc. Atmospheric Battle Vignette Background Header */}
      <div
        style={{
          position: 'relative',
          height: 112,
          background: `linear-gradient(180deg, rgba(10,13,19,0.52) 0%, rgba(12,16,23,0.92) 100%), url('./assets/ui/battle_bg.webp') center/cover`,
          padding: '8px 10px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--gold-mid)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <span className="ck-badge" style={{ background: '#7a1c26', borderColor: '#ff9aa6', color: '#fff', fontSize: 9.5 }}>
              CK3 3페이즈 결투 · Phase {phaseIdx}/3
            </span>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: '#fff2cf', marginTop: 3, textShadow: '0 1px 4px #000' }}>
              {report.title}
            </div>
          </div>
          <button
            className="ck-close-btn"
            style={{ minWidth: 38, minHeight: 38 }}
            onClick={closeBattleWindow}
            aria-label="전투 창 닫기"
          >
            ✕
          </button>
        </div>

        {/* CK3 Tug-of-War Power Bar */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 800, marginBottom: 3 }}>
            <span style={{ color: '#ffb3ba' }}>
              <Swords size={11} style={{ display: 'inline', marginRight: 3 }} />
              {report.attackerName} ({report.attackerPower})
            </span>
            <span style={{ color: '#9ee8be' }}>
              {report.defenderName} ({report.defenderPower})
              <Shield size={11} style={{ display: 'inline', marginLeft: 3 }} />
            </span>
          </div>
          <div style={{ height: 12, borderRadius: 4, overflow: 'hidden', display: 'flex', border: '1px solid var(--gold-bright)', background: '#111' }}>
            <div style={{ width: `${atkPct}%`, background: 'linear-gradient(90deg, #8f2230, #d44252)' }} />
            <div style={{ width: `${100 - atkPct}%`, background: 'linear-gradient(90deg, #2b8a5b, #1d573a)' }} />
          </div>
        </div>
      </div>

      {/* Center: House Named Wizards Focus (Rebel Inc. / CK3 Knights Cards) */}
      <div className="scroll-col" style={{ padding: '8px 10px', flex: 1, maxHeight: 165 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {mySquad.slice(0, 4).map((ch) => {
            const injured = phaseIdx >= 2 && report.injuredNames.includes(ch.name);
            const killed = phaseIdx >= 2 && report.killedNames.includes(ch.name);
            const captured = phaseIdx === 3 && report.capturedNames.includes(ch.name);
            return (
              <div
                key={ch.id}
                className="ck-card"
                style={{
                  flex: '1 1 120px',
                  padding: '4px 7px',
                  borderColor: killed || injured ? '#f06b6b' : 'var(--gold-mid)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <span className={`ck-badge ck-badge-${ch.tier}`} style={{ marginRight: 4, fontSize: 9 }}>{ch.tier}</span>
                  <strong style={{ fontSize: 11 }}>{ch.name.split(' ')[0]}</strong>
                  <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>결투 {ch.stats.duel} · 학식 {ch.stats.lore}</div>
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, color: killed ? '#ff6b78' : injured ? '#f5b062' : '#7ae8aa' }}>
                  {killed ? <Skull size={12} /> : captured ? <Lock size={12} /> : injured ? '부상' : phaseIdx === 3 ? '생존' : '교전 중'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Live Phase Duel Log */}
        <div className="ck-card" style={{ background: 'rgba(9,12,18,0.92)', padding: '6px 8px', fontSize: 11, lineHeight: 1.45 }}>
          {shownLines.map((line, i) => (
            <div key={i} style={{ padding: '2px 0', color: i === shownLines.length - 1 ? '#fff2cf' : 'var(--text-muted)' }}>
              • {line}
            </div>
          ))}
        </div>

        {/* Phase 3 Final Outcome Strip */}
        {phaseIdx === 3 && (
          <div
            className="ck-card"
            style={{
              textAlign: 'center',
              borderColor: 'var(--gold-bright)',
              background: 'rgba(54,39,14,0.85)',
              fontSize: 11.5,
              fontWeight: 800,
              color: 'var(--gold-bright)',
            }}
          >
            최종 결산: {report.winner === 'attacker' ? `${report.attackerName} 승리!` : `${report.defenderName} 방어 성공!`} · 약탈 {report.lootGold.toLocaleString()}G · 생포 {report.capturedNames.length}명 · Heat +{report.heatGained}
          </div>
        )}
      </div>

      {/* Bottom Tactical Phase Controls */}
      <div
        style={{
          padding: '6px 10px',
          borderTop: '1px solid rgba(197,155,75,0.35)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#0d1118',
        }}
      >
        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
          {phaseIdx === 1 ? 'Phase 1: 기습 & 개전' : phaseIdx === 2 ? 'Phase 2: 주문 일기토' : 'Phase 3: 순간이동 차단 & 결산'}
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          {phaseIdx < 3 ? (
            <>
              <button className="ck-btn ck-btn-gold" style={{ minHeight: 34 }} onClick={() => setPhaseIdx((n) => Math.min(3, n + 1))}>
                다음 페이즈 ▶
              </button>
              <button className="ck-btn" style={{ minHeight: 34 }} onClick={() => setPhaseIdx(3)}>
                즉시 결산
              </button>
            </>
          ) : (
            <button className="ck-btn ck-btn-emerald" style={{ minHeight: 34 }} onClick={closeBattleWindow}>
              전투 종료 및 닫기
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
