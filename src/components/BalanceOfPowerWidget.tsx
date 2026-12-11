import React from 'react';

export interface BopDecision {
  id: string;
  label: string;
  costText: string;
  direction: 'left' | 'right';
  shiftText: string;
  onClick: () => void;
}

interface BalanceOfPowerProps {
  title: string;
  leftTitle: string;
  leftSubtitle: string;
  rightTitle: string;
  rightSubtitle: string;
  /** Value from -100 (full left) to +100 (full right) */
  value: number;
  activeZoneLabel: string;
  activeZoneEffect: string;
  leftColor?: string;
  rightColor?: string;
  decisions: BopDecision[];
  onTitleClick?: () => void;
}

/**
 * HOI4 Italy-style Balance of Power (힘의 균형) UI Widget
 */
export const BalanceOfPowerWidget: React.FC<BalanceOfPowerProps> = ({
  title,
  leftTitle,
  leftSubtitle,
  rightTitle,
  rightSubtitle,
  value,
  activeZoneLabel,
  activeZoneEffect,
  leftColor = '#b88b36',
  rightColor = '#3a6b8c',
  decisions,
  onTitleClick,
}) => {
  const clamped = Math.max(-100, Math.min(100, Math.round(value)));
  const pointerPct = ((clamped + 100) / 200) * 100;

  return (
    <div
      className="ck-card"
      style={{
        background: 'linear-gradient(180deg, rgba(24,29,40,0.96), rgba(13,17,24,0.98))',
        border: '1.5px solid var(--gold-mid)',
        padding: '8px 10px',
      }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span
          className={onTitleClick ? 'ck-term' : undefined}
          onClick={onTitleClick}
          style={{ fontSize: 12, fontWeight: 800, color: 'var(--gold-bright)', letterSpacing: 0.4 }}
        >
          ⚖ {title}
        </span>
        <span
          className="ck-badge"
          style={{
            borderColor: clamped < -15 ? leftColor : clamped > 15 ? rightColor : 'var(--gold-mid)',
            color: 'var(--gold-bright)',
          }}
        >
          {activeZoneLabel} ({clamped < 0 ? `◀ ${Math.abs(clamped)}%` : clamped > 0 ? `${clamped}% ▶` : '중립 0%'})
        </span>
      </div>

      {/* Opposing Medallions + Segmented HOI4 Track */}
      <div style={{ display: 'grid', gridTemplateColumns: '74px 1fr 74px', gap: 6, alignItems: 'center' }}>
        {/* Left Medallion */}
        <div
          style={{
            borderRadius: 6,
            border: `1.5px solid ${leftColor}`,
            background: `linear-gradient(180deg, ${leftColor}35, rgba(14,18,26,0.95))`,
            padding: '4px 3px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--gold-bright)' }}>{leftTitle}</div>
          <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>{leftSubtitle}</div>
        </div>

        {/* Segmented Metallic BoP Track */}
        <div style={{ position: 'relative', padding: '9px 0' }}>
          <div
            style={{
              height: 15,
              borderRadius: 4,
              border: '1px solid var(--gold-mid)',
              background: `linear-gradient(90deg, ${leftColor} 0%, ${leftColor}88 38%, #222936 50%, ${rightColor}88 62%, ${rightColor} 100%)`,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Threshold tick lines (-50%, 0%, +50%) */}
            {[25, 50, 75].map((tick) => (
              <div
                key={tick}
                style={{
                  position: 'absolute',
                  left: `${tick}%`,
                  top: 0,
                  bottom: 0,
                  width: tick === 50 ? 2 : 1,
                  background: tick === 50 ? '#fff2cf' : 'rgba(255,255,255,0.35)',
                }}
              />
            ))}
          </div>

          {/* Brass Sliding Pointer Diamond */}
          <div
            style={{
              position: 'absolute',
              left: `${pointerPct}%`,
              top: '50%',
              transform: 'translate(-50%, -50%) rotate(45deg)',
              width: 16,
              height: 16,
              background: 'linear-gradient(135deg, #fff1c2, #b88b36)',
              border: '2px solid #2b1d08',
              boxShadow: '0 0 8px rgba(228,195,123,0.9)',
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: 'var(--text-muted)', marginTop: 4 }}>
            <span>100%</span>
            <span>50%</span>
            <span>균형</span>
            <span>50%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Right Medallion */}
        <div
          style={{
            borderRadius: 6,
            border: `1.5px solid ${rightColor}`,
            background: `linear-gradient(180deg, ${rightColor}35, rgba(14,18,26,0.95))`,
            padding: '4px 3px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#cfe8ff' }}>{rightTitle}</div>
          <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>{rightSubtitle}</div>
        </div>
      </div>

      {/* Active Range Modifier Strip */}
      <div
        style={{
          marginTop: 4,
          padding: '4px 7px',
          borderRadius: 4,
          background: 'rgba(10, 14, 21, 0.85)',
          borderLeft: `3px solid ${clamped <= 0 ? leftColor : rightColor}`,
          fontSize: 10,
          color: 'var(--text-main)',
          lineHeight: 1.35,
        }}
      >
        <strong style={{ color: 'var(--gold-bright)' }}>현재 구간 효과:</strong> {activeZoneEffect}
      </div>

      {/* HOI4 Directional BoP Decisions (2-line compact cards, zero overflow) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 5, marginTop: 6 }}>
        {decisions.map((d) => (
          <button
            key={d.id}
            className="ck-btn"
            style={{
              minHeight: 36,
              padding: '4px 7px',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'center',
              gap: 1,
              borderColor: d.direction === 'left' ? leftColor : rightColor,
              fontSize: 10,
              minWidth: 0,
              whiteSpace: 'normal',
              textAlign: 'left',
            }}
            onClick={d.onClick}
          >
            <span style={{ fontWeight: 800, width: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {d.direction === 'left' ? '◀ ' : ''}
              {d.label}
              {d.direction === 'right' ? ' ▶' : ''}
            </span>
            <span style={{ fontSize: 9, color: 'var(--gold-bright)' }}>
              {d.costText} · {d.shiftText}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
