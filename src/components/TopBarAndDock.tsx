import React from 'react';
import {
  AlertTriangle,
  Building2,
  ChevronRight,
  Coins,
  Crown,
  Flame,
  Inbox,
  Landmark,
  Newspaper,
  Save,
  Scale,
  Settings,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { calculateHouseLedger } from '../engine/helpers';
import { ActiveTab, useGameStore } from '../store/gameStore';

export const TopBarAndDock: React.FC = () => {
  const {
    game,
    activeTab,
    setActiveTab,
    openSubModal,
    openGlossary,
    newsCollapsed,
    toggleNewsCollapsed,
    nextMonth,
    nextThreeMonths,
  } = useGameStore();

  if (!game) return null;
  const p = game.houses[game.playerHouseId];
  const ledger = calculateHouseLedger(game, p);
  const heirMissing = !p.heirId || !game.characters[p.heirId]?.isAlive;
  const urgentCount = game.inbox.length;

  const dockItems: Array<{ id: ActiveTab; label: string; icon: React.ReactNode; alert?: boolean }> = [
    { id: 'house', label: '가문', icon: <Crown size={18} />, alert: heirMissing || p.shortReignMonths > 0 },
    { id: 'business', label: '사업', icon: <Building2 size={18} />, alert: p.businesses.some((b) => b.growthProgress >= 100) },
    { id: 'forces', label: '병력', icon: <Swords size={18} />, alert: game.world.incomingThreats.length > 0 || p.underground },
    { id: 'politics', label: '정치', icon: <Scale size={18} />, alert: Boolean(game.wizengamot.activeVote) || game.wizengamot.elderSeatVoteOpen },
    { id: 'ministry', label: '마법부', icon: <Landmark size={18} />, alert: game.ministry.aurorRaidAlert },
  ];

  return (
    <>
      {/* Ultra-slim 1-row CK3 Top Bar */}
      <div className="top-bar">
        {/* Left: House Crest & Date */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            onClick={() => setActiveTab('house')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, minHeight: 38, flexShrink: 0 }}
          >
            <img src={p.crestPath} alt={p.name} className="crest-img" style={{ width: 30, height: 30, flexShrink: 0 }} />
            <div style={{ textAlign: 'left', lineHeight: 1.15, whiteSpace: 'nowrap' }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--gold-bright)' }}>{p.name}</div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                {game.year}년 {game.month}월 {p.underground ? '· [지하항전]' : ''}
              </div>
            </div>
          </button>

          {/* 1-tap Monthly Ledger */}
          <button
            className="ck-card"
            style={{ padding: '3px 7px', display: 'flex', alignItems: 'center', gap: 5, minHeight: 34, whiteSpace: 'nowrap', flexShrink: 0 }}
            onClick={() => openSubModal('ledger')}
            title="월간 수지 명세서 열기"
          >
            <Coins size={14} color="#e4c37b" />
            <span style={{ fontWeight: 800, color: p.manorCash < 500 ? 'var(--text-danger)' : 'var(--gold-bright)' }}>
              {p.manorCash.toLocaleString()}G
            </span>
            <span style={{ fontSize: 10.5, color: '#8de4b3' }}>금고 {(p.gringottsVault / 1000).toFixed(1)}k</span>
            <span style={{ fontSize: 10, color: ledger.netChange >= 0 ? 'var(--text-good)' : 'var(--text-danger)' }}>
              ({ledger.netChange >= 0 ? '+' : ''}{ledger.netChange})
            </span>
          </button>

          <button
            className="ck-card"
            style={{ padding: '3px 7px', display: 'flex', alignItems: 'center', gap: 4, minHeight: 36 }}
            onClick={() => openGlossary('prestige')}
          >
            <Shield size={13} color="#e4c37b" />
            <span style={{ fontSize: 11.5, fontWeight: 700 }}>위신 {p.prestige}</span>
          </button>

          <button
            className="ck-card"
            style={{
              padding: '3px 7px',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              minHeight: 36,
              borderColor: p.heat >= 60 ? '#f06b6b' : undefined,
            }}
            onClick={() => openGlossary('heat')}
          >
            <Flame size={13} color={p.heat >= 60 ? '#f06b6b' : '#e09b52'} />
            <span style={{ fontSize: 11.5, fontWeight: 700, color: p.heat >= 60 ? '#f06b6b' : undefined }}>
              Heat {p.heat}
            </span>
          </button>

          {heirMissing && (
            <button
              className="ck-btn ck-btn-crimson"
              style={{ minHeight: 34, padding: '2px 8px', fontSize: 10.5 }}
              onClick={() => setActiveTab('house')}
            >
              <AlertTriangle size={12} /> 후계 위기!
            </button>
          )}
        </div>

        {/* Right: Inbox, Settings/Save/Cheat, 1-Month / 3-Month Turn Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className={`ck-btn ${urgentCount > 0 ? 'ck-btn-gold' : ''}`}
            style={{ minHeight: 36, padding: '0 10px' }}
            onClick={() => openSubModal('inbox')}
          >
            <Inbox size={14} /> 결재함 {urgentCount > 0 ? `(${urgentCount})` : ''}
          </button>

          <button className="ck-btn" style={{ minWidth: 38, minHeight: 36, padding: 0 }} onClick={() => openSubModal('saveload')} title="저장/불러오기">
            <Save size={15} />
          </button>
          <button className="ck-btn" style={{ minWidth: 38, minHeight: 36, padding: 0 }} onClick={() => openSubModal('settings')} title="설정">
            <Settings size={15} />
          </button>
          {game.settings.cheatEnabled && (
            <button className="ck-btn ck-btn-crimson" style={{ minWidth: 38, minHeight: 36, padding: 0 }} onClick={() => openSubModal('cheat')} title="치트 콘솔">
              <Sparkles size={15} />
            </button>
          )}

          <button className="ck-btn ck-btn-crimson" style={{ minHeight: 38, padding: '0 12px' }} onClick={nextMonth}>
            +1개월
          </button>
          <button className="ck-btn ck-btn-gold" style={{ minHeight: 38, padding: '0 10px' }} onClick={nextThreeMonths}>
            +3개월
          </button>
        </div>
      </div>

      {/* Left Vertical 5-Tab Dock */}
      <div className="left-dock">
        {dockItems.map((item) => (
          <button
            key={item.id}
            className={`dock-btn ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.alert && (
              <span
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 5,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#ff4d5a',
                  boxShadow: '0 0 6px #ff4d5a',
                }}
              />
            )}
          </button>
        ))}
      </div>

      {/* Collapsible Right Daily Prophet Breaking News Feed */}
      <div className="right-news" style={{ width: newsCollapsed ? 44 : 214 }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
          {!newsCollapsed && (
            <button className="ck-btn" style={{ minHeight: 32, padding: '0 8px', fontSize: 11 }} onClick={() => openSubModal('chronicle')}>
              연대기
            </button>
          )}
          <button
            className="ck-btn ck-btn-gold"
            style={{ minWidth: 40, minHeight: 32, padding: '0 8px' }}
            onClick={toggleNewsCollapsed}
            title="예언자 일보 접기/펼치기"
          >
            {newsCollapsed ? <Newspaper size={15} /> : <ChevronRight size={15} />}
          </button>
        </div>

        {!newsCollapsed && (
          <div className="ck-panel" style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--gold-dim)', paddingBottom: 4 }}>
              <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--gold-bright)' }}>예언자 일보 속보</span>
              <span style={{ fontSize: 10, color: game.world.voldemortResurrected ? '#ff6b78' : 'var(--text-muted)' }}>
                {game.world.voldemortResurrected ? `호크룩스 ${game.world.horcruxesDestroyed}/4` : `부활 징후 ${Math.round(game.world.voldemortProgress)}%`}
              </span>
            </div>

            {game.world.incomingThreats.map((th) => (
              <button
                key={th.id}
                onClick={() => setActiveTab('forces')}
                className="ck-card"
                style={{ textAlign: 'left', borderColor: '#f06b6b', background: 'rgba(92,18,26,0.85)', padding: '5px 7px' }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: '#ffb3ba' }}>
                  ⚠ {th.attackerName} 습격 예고 ({th.monthsUntilHit}개월 후)
                </div>
                <div style={{ fontSize: 10, color: '#ffd9dc' }}>[병력] 방어 스쿼드 & 금고 예치 점검</div>
              </button>
            ))}

            {game.news.slice(0, 3).map((n) => (
              <div
                key={n.id}
                onClick={() => openSubModal('chronicle')}
                style={{
                  padding: '5px 6px',
                  borderRadius: 4,
                  background: n.type === 'breaking' ? 'rgba(92,32,22,0.55)' : 'rgba(22,28,40,0.7)',
                  borderLeft: `2.5px solid ${n.type === 'breaking' || n.type === 'war' ? '#e35d6a' : 'var(--gold-mid)'}`,
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-main)', lineHeight: 1.25 }}>{n.headline}</div>
                <div style={{ fontSize: 9.5, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.25 }}>
                  {n.summary.slice(0, 62)}{n.summary.length > 62 ? '…' : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transient Feedback Toast */}
      {game.lastToast && <div className="toast-banner">{game.lastToast}</div>}
    </>
  );
};
