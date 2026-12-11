import React, { useMemo, useState } from 'react';
import { Crown, Flame, Play, FolderOpen, Shield, Sparkles, ChevronLeft } from 'lucide-react';
import { getMajorHousePreviewList } from '../data/worldData';
import { listSaveSlots } from '../engine/actions';
import { DifficultyId } from '../engine/types';
import { useGameStore } from '../store/gameStore';

export const TitleScreen: React.FC = () => {
  const { goToSelect, loadSlot } = useGameStore();
  const [showLoad, setShowLoad] = useState(false);
  const slots = useMemo(() => listSaveSlots(), [showLoad]);
  const hasAutosave = Boolean(slots.autosave);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: `radial-gradient(circle at 50% 40%, rgba(36,28,16,0.55), rgba(8,11,16,0.95)), url('./assets/map/uk_satellite.webp') center/cover`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10px max(12px, env(safe-area-inset-right)) 10px max(12px, env(safe-area-inset-left))',
        overflowY: 'auto',
      }}
    >
      <div
        className="ck-panel"
        style={{
          width: 'min(700px, 94vw)',
          maxHeight: '94%',
          overflowY: 'auto',
          padding: '16px 22px',
          display: 'grid',
          gridTemplateColumns: '148px 1fr',
          gap: '18px',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <img
            src="./assets/app_icon.webp"
            alt="Game Icon"
            style={{
              width: 132,
              height: 132,
              borderRadius: 12,
              border: '2px solid var(--gold-bright)',
              boxShadow: '0 6px 20px rgba(0,0,0,0.85)',
              objectFit: 'cover',
            }}
          />
          <span className="ck-badge" style={{ color: 'var(--gold-bright)', fontSize: 9.5 }}>
            1991 · BRITAIN · CK3
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 10.5, letterSpacing: 2, color: 'var(--gold-mid)', fontWeight: 700 }}>
            WIZARDING HOUSES GRAND STRATEGY
          </div>
          <h1 style={{ margin: 0, fontSize: 23, color: 'var(--gold-bright)', lineHeight: 1.15 }}>
            영국 마법 명가 연대기
          </h1>
          <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.45 }}>
            가주로서 대국을 총괄하고, 경영인·전투 관리인·마법부 대리인에게 실무를 위임하십시오.
            다이애건·녹턴 앨리 지분전, 위즌가모트 50석, 볼드모트 부활과 그린델왈드의 위협 속에서 가문의 천년 패권을 세우십시오.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {hasAutosave && (
              <button
                className="ck-btn ck-btn-gold"
                style={{ minHeight: 40, padding: '0 14px' }}
                onClick={() => loadSlot('autosave')}
              >
                <Play size={15} /> 이어하기 ({slots.autosave?.houseName})
              </button>
            )}
            <button
              className="ck-btn ck-btn-crimson"
              style={{ minHeight: 40, padding: '0 16px' }}
              onClick={goToSelect}
            >
              <Crown size={15} /> 새 캠페인 (1991년 9월)
            </button>
            <button
              className="ck-btn"
              style={{ minHeight: 40, padding: '0 12px' }}
              onClick={() => setShowLoad((v) => !v)}
            >
              <FolderOpen size={14} /> 저장 슬롯
            </button>
          </div>

          {showLoad && (
            <div className="ck-card" style={{ marginTop: 2, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
              {(['slot1', 'slot2', 'slot3', 'slot4', 'slot5', 'undo'] as const).map((key) => {
                const meta = slots[key];
                return (
                  <button
                    key={key}
                    className="ck-btn"
                    disabled={!meta}
                    style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '5px 7px', minHeight: 42 }}
                    onClick={() => loadSlot(key)}
                  >
                    <span style={{ fontSize: 10.5, color: 'var(--gold-bright)' }}>
                      {key === 'undo' ? '직전 월 백업' : key.toUpperCase()} {meta?.cheatUsed ? '[치트]' : ''}
                    </span>
                    <span style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                      {meta ? `${meta.houseName} (${meta.year}.${meta.month})` : '비어 있음'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const HouseSelectScreen: React.FC = () => {
  const { goToTitle, startNewGame } = useGameStore();
  const houses = useMemo(() => getMajorHousePreviewList(), []);
  const [selectedId, setSelectedId] = useState<string>('malfoy');
  const [difficulty, setDifficulty] = useState<DifficultyId>('balanced');
  const [cheatEnabled, setCheatEnabled] = useState<boolean>(false);

  const selected = houses.find((h) => h.id === selectedId) ?? houses[0];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: 'radial-gradient(circle at 50% 0%, #1d2433, #0b0e14)',
        display: 'flex',
        flexDirection: 'column',
        padding: '6px max(10px, env(safe-area-inset-right)) 6px max(10px, env(safe-area-inset-left))',
        gap: 5,
        overflow: 'hidden',
      }}
    >
      {/* Compact Header (fits 340px Galaxy landscape with zero overflow!) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="ck-btn" style={{ minHeight: 32, padding: '0 8px', fontSize: 11 }} onClick={goToTitle}>
            <ChevronLeft size={14} /> 타이틀
          </button>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--gold-bright)', whiteSpace: 'nowrap' }}>
              1991 영국 8대 명가 선택
            </div>
            <div style={{ fontSize: 9.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>포터 제외 · 16개 NPC 가문</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {(['story', 'balanced', 'hardcore'] as DifficultyId[]).map((d) => (
            <button
              key={d}
              className={`ck-btn ${difficulty === d ? 'ck-btn-gold' : ''}`}
              style={{ minHeight: 32, padding: '0 8px', fontSize: 11 }}
              onClick={() => setDifficulty(d)}
            >
              {d === 'story' ? '입문' : d === 'balanced' ? '표준' : '암투'}
            </button>
          ))}
          <button
            className={`ck-btn ${cheatEnabled ? 'ck-btn-crimson' : ''}`}
            style={{ minHeight: 32, padding: '0 8px', fontSize: 11 }}
            onClick={() => setCheatEnabled((v) => !v)}
          >
            <Sparkles size={13} /> 치트 {cheatEnabled ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      {/* Compact Horizontal 8-House Swipe Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, minmax(72px, 1fr))',
          gap: 5,
          overflowX: 'auto',
          flexShrink: 0,
        }}
      >
        {houses.map((h) => {
          const active = h.id === selectedId;
          return (
            <button
              key={h.id}
              onClick={() => setSelectedId(h.id)}
              className="ck-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                padding: '4px 3px',
                borderColor: active ? 'var(--gold-bright)' : 'rgba(197,155,75,0.3)',
                background: active ? 'linear-gradient(180deg, rgba(84,60,22,0.85), rgba(22,27,38,0.95))' : undefined,
              }}
            >
              <img src={`./assets/crests/${h.id}.webp`} alt={h.name} className="crest-img" style={{ width: 32, height: 32 }} />
              <span style={{ fontSize: 10.5, fontWeight: 800, color: active ? 'var(--gold-bright)' : 'var(--text-main)' }}>
                {h.name.replace(' 가문', '')}
              </span>
              <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>{h.seats}석</span>
            </button>
          );
        })}
      </div>

      {/* Selected House Split Detail — Guaranteed Zero Clipping on 340px Galaxy Height! */}
      <div
        className="ck-panel"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: '1.15fr 1fr',
          gap: 10,
          padding: '8px 10px',
          overflow: 'hidden',
        }}
      >
        {/* Left: Scrollable lore/traits column */}
        <div className="scroll-col" style={{ gap: 5 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <img
              src={`./assets/crests/${selected.id}.webp`}
              alt={selected.name}
              className="crest-img"
              style={{ width: 64, height: 64, flexShrink: 0 }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--gold-bright)' }}>{selected.name}</span>
                <span className="ck-badge" style={{ borderColor: selected.color, fontSize: 9.5 }}>{selected.difficultyLabel}</span>
              </div>
              <div style={{ fontSize: 10, fontStyle: 'italic', color: 'var(--text-muted)', marginTop: 1 }}>"{selected.motto}"</div>
              <div style={{ fontSize: 10.5, color: '#9ed2ff' }}>거점: {selected.regionName}</div>
            </div>
          </div>

          <div className="ck-card" style={{ padding: '4px 7px' }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-good)', fontWeight: 700 }}>
              <Shield size={11} style={{ display: 'inline', marginRight: 3 }} />
              특성 · {selected.traitName}
            </div>
            <div style={{ fontSize: 10.5, marginTop: 1, lineHeight: 1.3 }}>{selected.traitDesc}</div>
          </div>

          <div className="ck-card" style={{ padding: '4px 7px', borderColor: 'rgba(240,107,107,0.45)' }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-danger)', fontWeight: 700 }}>
              <Flame size={11} style={{ display: 'inline', marginRight: 3 }} />
              약점 · 원작 고증
            </div>
            <div style={{ fontSize: 10.5, marginTop: 1, lineHeight: 1.3 }}>{selected.flawDesc}</div>
          </div>
        </div>

        {/* Right: Compact stats + Always-visible Start CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 6, minHeight: 0 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
            <div className="ck-card" style={{ padding: '4px 6px' }}>
              <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>저택 현금</div>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--gold-bright)' }}>{selected.manorCash.toLocaleString()}G</div>
            </div>
            <div className="ck-card" style={{ padding: '4px 6px' }}>
              <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>그린고트 금고</div>
              <div style={{ fontSize: 12.5, fontWeight: 800, color: '#8de4b3' }}>{selected.gringottsVault.toLocaleString()}G</div>
            </div>
            <div className="ck-card" style={{ padding: '4px 6px' }}>
              <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>위신 / 집요정</div>
              <div style={{ fontSize: 12.5, fontWeight: 800 }}>{selected.prestige} / {selected.houseElves}명</div>
            </div>
            <div className="ck-card" style={{ padding: '4px 6px' }}>
              <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>다이애건 / 녹턴</div>
              <div style={{ fontSize: 12, fontWeight: 800 }}>{selected.diagonShare}% / {selected.knockturnShare}%</div>
            </div>
            <div className="ck-card" style={{ padding: '4px 6px' }}>
              <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>사병 / 가주권력</div>
              <div style={{ fontSize: 12, fontWeight: 800 }}>{selected.guards}명 / {selected.powerHead}%</div>
            </div>
            <div className="ck-card" style={{ padding: '4px 6px' }}>
              <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>초기 주력 사업</div>
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--gold-bright)', lineHeight: 1.2 }}>
                {selected.businesses.map((b) => `${b.name.split(' ')[0]} Lv.${b.level}`).join(', ')}
              </div>
            </div>
          </div>

          <button
            className="ck-btn ck-btn-crimson"
            style={{ width: '100%', minHeight: 42, fontSize: 13.5, flexShrink: 0 }}
            onClick={() => startNewGame(selected.id, difficulty, cheatEnabled)}
          >
            <Crown size={16} /> {selected.name} 가주로 1991년 캠페인 시작
          </button>
        </div>
      </div>
    </div>
  );
};
