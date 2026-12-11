import React, { useState } from 'react';
import { MinistryDeptId } from '../engine/types';
import { useGameStore } from '../store/gameStore';

type InteractionId = 'send_gift' | 'suppress_heat' | 'lobby_dept' | 'impeach';

/**
 * CK3-style Character Interaction UI for the British Minister of Magic
 * (Portrait + Opinion/Incompetence + Acceptance Breakdown + Wax Seal Execute)
 */
export const MinisterInteractionPanel: React.FC = () => {
  const { game, interactMinister, openGlossary } = useGameStore();
  const [selectedAction, setSelectedAction] = useState<InteractionId>('send_gift');
  const [targetDept, setTargetDept] = useState<MinistryDeptId>('treasury');

  if (!game) return null;
  const p = game.houses[game.playerHouseId];
  const m = game.ministry;
  const malfoyDisc = p.id === 'malfoy' ? 0.75 : 1.0;

  // CK3 Acceptance Score calculation for Impeachment
  const impeachFactors = [
    { label: `아군 의석 영향력 (${p.seats}석)`, val: p.seats * 8 },
    { label: `가문 대중 여론 (${p.standing})`, val: Math.round(p.standing * 0.45) },
    { label: `마법부 무능도 (${m.incompetence}%)`, val: Math.round(m.incompetence * 0.7) },
    ...(game.world.ritaBlackmailed ? [{ label: '리타 스키터 스캔들 특종', val: 18 }] : []),
    { label: '현 장관 체제파 방어 저항', val: -75 },
  ];
  const impeachScore = impeachFactors.reduce((sum, f) => sum + f.val, 0);

  const actions: Array<{ id: InteractionId; title: string; cost: number; desc: string; tone: 'gold' | 'emerald' | 'crimson' }> = [
    {
      id: 'send_gift',
      title: '갈레온 선물 · 체면 세우기',
      cost: Math.round(1800 * malfoyDisc),
      desc: '전 부서 퍼지/파벌 견제 -10 완화 · 가문 위신 +4 (즉시 수락)',
      tone: 'gold',
    },
    {
      id: 'suppress_heat',
      title: '오러국 수사 무마 청탁',
      cost: Math.round(1600 * malfoyDisc),
      desc: '장관 직권으로 오러 감찰을 덮어 Heat -22 즉시 경감',
      tone: 'emerald',
    },
    {
      id: 'lobby_dept',
      title: '부서 요직 인사 청탁',
      cost: Math.round(2000 * malfoyDisc),
      desc: '지정한 마법부 부서의 아군 영향력 +20% · 파벌 견제 -8',
      tone: 'gold',
    },
    {
      id: 'impeach',
      title: '위즌가모트 불신임 탄핵 발의',
      cost: Math.round(2500 * malfoyDisc),
      desc: '수락 점수 0 이상이면 현 장관 실각 & 아군 가문원 신임 장관 취임!',
      tone: 'crimson',
    },
  ];

  const cur = actions.find((a) => a.id === selectedAction) ?? actions[0];
  const avgPushback = Math.round(
    Object.values(m.departments).reduce((s, d) => s + d.fudgePushback, 0) / 5
  );

  return (
    <div
      className="ck-card"
      style={{
        background: 'linear-gradient(180deg, rgba(28,24,20,0.96), rgba(14,17,24,0.98))',
        border: '1.5px solid var(--gold-mid)',
        padding: 8,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {/* Top: CK3 Compact Character Portrait Header Strip */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
        <div
          style={{
            position: 'relative',
            width: 64,
            height: 64,
            flexShrink: 0,
            borderRadius: 8,
            border: '2px solid var(--gold-bright)',
            overflow: 'hidden',
            background: '#11161f',
          }}
        >
          <img
            src="./assets/ui/minister_portrait.webp"
            alt={m.ministerName}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <span
            style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: 'rgba(10,13,18,0.88)',
              fontSize: 8.5,
              fontWeight: 800,
              textAlign: 'center',
              padding: '1px 2px',
              color: 'var(--gold-bright)',
            }}
          >
            마법부 장관
          </span>
        </div>

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
            <strong style={{ fontSize: 13, color: 'var(--gold-bright)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {m.ministerName}
            </strong>
            <span className="ck-badge" style={{ fontSize: 9.5, flexShrink: 0 }}>
              선거 {m.monthsToElection}개월
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
            <div className="ck-badge" style={{ justifyContent: 'space-between', fontSize: 9.5, padding: '2px 6px' }}>
              <span>파벌 견제</span>
              <b style={{ color: avgPushback > 30 ? 'var(--text-danger)' : 'var(--text-good)' }}>{avgPushback}</b>
            </div>
            <button
              className="ck-badge ck-term"
              style={{ justifyContent: 'space-between', fontSize: 9.5, padding: '2px 6px' }}
              onClick={() => openGlossary('incompetence')}
            >
              <span>무능도</span>
              <b style={{ color: m.incompetence >= 55 ? 'var(--text-danger)' : 'var(--gold-bright)' }}>{m.incompetence}%</b>
            </button>
          </div>
          <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
            CK3 장관 외교 상호작용 {p.id === 'malfoy' ? '· 말포이 로비 -25% 적용' : ''}
            {game.world.dementorsDefected ? ' · [디멘터 이탈!]' : ''}
          </div>
        </div>
      </div>

      {/* Middle: CK3 Character Interaction Selector (2x2 Grid, no overflow) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
        {actions.map((a) => (
          <button
            key={a.id}
            className={`ck-btn ${selectedAction === a.id ? (a.tone === 'crimson' ? 'ck-btn-crimson' : 'ck-btn-gold') : ''}`}
            style={{
              minHeight: 32,
              padding: '3px 6px',
              fontSize: 10,
              justifyContent: 'flex-start',
              whiteSpace: 'normal',
              textAlign: 'left',
              lineHeight: 1.2,
              minWidth: 0,
            }}
            onClick={() => setSelectedAction(a.id)}
          >
            {a.title}
          </button>
        ))}
      </div>

      {/* Bottom: Selected Interaction Detail & CK3 Acceptance Score */}
      <div className="ck-card" style={{ padding: '6px 8px', background: 'rgba(11,15,22,0.9)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
          <strong style={{ fontSize: 11, color: 'var(--gold-bright)' }}>{cur.title}</strong>
          <span className="ck-badge" style={{ color: 'var(--gold-bright)', flexShrink: 0 }}>비용 {cur.cost.toLocaleString()}G</span>
        </div>
        <div style={{ fontSize: 10, color: 'var(--text-muted)', margin: '3px 0 5px', lineHeight: 1.35 }}>{cur.desc}</div>

          {selectedAction === 'lobby_dept' && (
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
              {(Object.keys(m.departments) as MinistryDeptId[]).map((did) => (
                <button
                  key={did}
                  className={`ck-btn ${targetDept === did ? 'ck-btn-gold' : ''}`}
                  style={{ minHeight: 26, padding: '2px 6px', fontSize: 9.5 }}
                  onClick={() => setTargetDept(did)}
                >
                  {m.departments[did].shortName}
                </button>
              ))}
            </div>
          )}

          {selectedAction === 'impeach' ? (
            <div style={{ marginBottom: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, marginBottom: 3 }}>
                <span>위즌가모트 탄핵 수락 점수</span>
                <span style={{ color: impeachScore >= 0 ? 'var(--text-good)' : 'var(--text-danger)' }}>
                  {impeachScore >= 0 ? `가결 예상 (+${impeachScore})` : `부결 위험 (${impeachScore})`}
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {impeachFactors.map((f, i) => (
                  <span
                    key={i}
                    className="ck-badge"
                    style={{ fontSize: 9.5, color: f.val >= 0 ? 'var(--text-good)' : 'var(--text-danger)' }}
                  >
                    {f.label} {f.val >= 0 ? `+${f.val}` : f.val}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 10.5, color: 'var(--text-good)', marginBottom: 6 }}>
              ✔ 장관 수락 판정: <b>확정 수락 (+100%)</b>
            </div>
          )}

          <button
            className={`ck-btn ${cur.tone === 'crimson' ? 'ck-btn-crimson' : cur.tone === 'emerald' ? 'ck-btn-emerald' : 'ck-btn-gold'}`}
            style={{ width: '100%', minHeight: 36 }}
            disabled={selectedAction === 'impeach' && m.ministerHouseId === p.id}
            onClick={() => interactMinister(selectedAction, targetDept)}
          >
            {selectedAction === 'impeach' && m.ministerHouseId === p.id
              ? '아군 가문원이 현재 마법부 장관입니다'
              : `붉은 인장 결재 — ${cur.title} 실행 (${cur.cost.toLocaleString()}G)`}
          </button>
      </div>
    </div>
  );
};
