import React, { useMemo, useState } from 'react';
import { GLOSSARY_TERMS } from '../data/worldData';
import { listSaveSlots } from '../engine/actions';
import { calculateHouseLedger, getHouseActiveAdults } from '../engine/helpers';
import { useGameStore } from '../store/gameStore';

const TUTORIAL_STEPS = [
  {
    title: '1/5 · 가주 총괄 & 위임 체제',
    body: '당신은 가문의 가주입니다. 사업 경영인·전투 관리인·마법부 대리인·첩보 사절을 [가문]과 각 탭에 임명하면 실무는 자동 진행되고 중대 보고만 상단 [결재함]으로 올라옵니다.',
  },
  {
    title: '2/5 · 영국 위성 지도 & 가문 문장',
    body: '손가락으로 지도를 드래그·핀치 줌할 수 있습니다. 각 가문의 CK3 방패 문장을 누르면 첩보 수집·외교·휴전·가신 서약·습격 작전을 바로 실행할 수 있습니다.',
  },
  {
    title: '3/5 · 다이애건/녹턴 앨리 & 그린고트 안전 금고',
    body: '저택 현금은 습격 시 약탈당할 수 있지만 [사업 → 그린고트]에 예치한 금고 자금은 100% 안전합니다. 녹턴 앨리 지분(%)을 높일수록 불법 용병 한도와 할인이 커집니다.',
  },
  {
    title: '4/5 · 100% 삼분 권력 & 가주 독재(51%+)',
    body: '가주 + 원로원 5인 + 가문원 = 100%입니다. 위즐리로 볼드모트에 붙는 등 전통을 뒤집는 선택은 가주 영향력 51% 이상(독재)에서만 강행할 수 있습니다.',
  },
  {
    title: '5/5 · 볼드모트 부활 & 월간 턴 진행',
    body: '우상단 [+1개월]·[+3개월] 버튼으로 시간을 넘기며, 긴급 사건이 터지면 자동으로 일시정지됩니다. 모든 팝업과 휴전 창은 언제든 [✕ 닫기]로 닫을 수 있습니다.',
  },
];

export const ModalsOverlay: React.FC = () => {
  const {
    game,
    subModal,
    selectedHouseId,
    glossaryKey,
    openSubModal,
    openBattleWindow,
    closeTopLayer,
    saveSlot,
    loadSlot,
    undoLastTurn,
    importJsonBackup,
    updateSettings,
    advanceTutorial,
    continueSandbox,
    goToTitle,
    resolveInbox,
    negotiateTruce,
    demandVassal,
    startIntel,
    runPress,
    launchRaid,
    runCheat,
  } = useGameStore();

  const [truceGold, setTruceGold] = useState(1200);
  const [backupText, setBackupText] = useState('');
  const [backupMsg, setBackupMsg] = useState('');
  const slots = useMemo(() => listSaveSlots(), [subModal, game?.turn]);

  if (!game) return null;
  const p = game.houses[game.playerHouseId];

  // 1. Ending Modal (takes priority)
  if (game.ending) {
    return (
      <div className="split-modal-backdrop center-full">
        <div className="ck-panel" style={{ width: 'min(580px, 92vw)', padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 12, color: 'var(--gold-mid)', letterSpacing: 2 }}>CHRONICLE CONCLUSION</div>
          <h2 style={{ color: 'var(--gold-bright)', margin: '6px 0' }}>{game.ending.title}</h2>
          <p style={{ fontWeight: 700, margin: '6px 0' }}>{game.ending.subtitle}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>{game.ending.summary}</p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 16 }}>
            {game.ending.canContinueSandbox && (
              <button className="ck-btn ck-btn-gold" style={{ minHeight: 44 }} onClick={continueSandbox}>
                샌드박스 계속 플레이 (다음 세대)
              </button>
            )}
            <button className="ck-btn ck-btn-crimson" style={{ minHeight: 44 }} onClick={goToTitle}>
              타이틀로 돌아가기
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. 5-Step Skippable Interactive Tutorial
  if (game.tutorialStep >= 0 && game.tutorialStep < TUTORIAL_STEPS.length && !subModal) {
    const step = TUTORIAL_STEPS[game.tutorialStep];
    return (
      <div
        style={{
          position: 'absolute',
          bottom: 56,
          left: '43%',
          transform: 'translateX(-50%)',
          zIndex: 55,
          width: 'min(410px, 66vw)',
        }}
      >
        <div className="ck-panel" style={{ padding: '10px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ color: 'var(--gold-bright)', fontSize: 13 }}>{step.title}</strong>
            <button className="ck-btn" style={{ minHeight: 30, padding: '0 8px', fontSize: 11 }} onClick={() => advanceTutorial(true)}>
              건너뛰기 ✕
            </button>
          </div>
          <p style={{ margin: '6px 0 8px', fontSize: 12, lineHeight: 1.45, color: 'var(--text-main)' }}>{step.body}</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
            <button className="ck-btn ck-btn-gold" style={{ minHeight: 34 }} onClick={() => advanceTutorial(false)}>
              {game.tutorialStep === 4 ? '튜토리얼 완료' : '다음 단계 →'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!subModal) return null;

  const wrapModal = (title: string, children: React.ReactNode, width = 'min(760px, 92vw)') => (
    <div className="split-modal-backdrop center-full" onClick={() => closeTopLayer()}>
      <div
        className="ck-panel"
        onClick={(e) => e.stopPropagation()}
        style={{ width, maxHeight: '88vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        <div className="modal-header">
          <strong style={{ color: 'var(--gold-bright)', fontSize: 14.5 }}>{title}</strong>
          <button className="ck-close-btn" onClick={() => closeTopLayer()} aria-label="닫기">
            ✕
          </button>
        </div>
        <div className="scroll-col" style={{ padding: 12, flex: 1 }}>
          {children}
        </div>
        <div style={{ padding: '6px 12px', borderTop: '1px solid rgba(197,155,75,0.3)', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="ck-btn" style={{ minHeight: 38, padding: '0 16px' }} onClick={() => closeTopLayer()}>
            닫기 / 돌아가기
          </button>
        </div>
      </div>
    </div>
  );

  // Glossary 1-tap Tooltip
  if (subModal === 'glossary' && glossaryKey && GLOSSARY_TERMS[glossaryKey]) {
    const g = GLOSSARY_TERMS[glossaryKey];
    return wrapModal(
      `용어 해설 · ${g.title}`,
      <p style={{ margin: 0, lineHeight: 1.6, fontSize: 13 }}>{g.body}</p>,
      'min(460px, 86vw)'
    );
  }

  // Monthly Ledger
  if (subModal === 'ledger') {
    const l = calculateHouseLedger(game, p);
    return wrapModal(
      '월간 수지 명세서 (Monthly Ledger)',
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div className="ck-card">
          <strong style={{ color: 'var(--text-good)' }}>월간 수입</strong>
          <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div>사업 본부 순수익: <b>+{l.businessIncome.toLocaleString()}G</b></div>
            <div>다이애건·녹턴 앨리 배당: <b>+{l.alleyDividend.toLocaleString()}G</b></div>
            <div>가신 가문 보호비 상납: <b>+{l.vassalTribute.toLocaleString()}G</b></div>
          </div>
        </div>
        <div className="ck-card">
          <strong style={{ color: 'var(--text-danger)' }}>월간 지출</strong>
          <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div>저택 품위·가족·가신 유지비: <b>-{l.manorUpkeep.toLocaleString()}G</b></div>
            <div>사병·용병·안전 가옥 유지: <b>-{l.forcesUpkeep.toLocaleString()}G</b></div>
            <div>그린고트 대출 이자: <b>-{l.loanInterest.toLocaleString()}G</b></div>
            <div>세금·상납·울프스베인: <b>-{(l.taxAndFees + l.wolfsbaneCost).toLocaleString()}G</b></div>
          </div>
        </div>
        <div className="ck-card" style={{ gridColumn: '1 / -1', textAlign: 'center', fontSize: 15 }}>
          다음 달 예상 순증감:{' '}
          <b style={{ color: l.netChange >= 0 ? 'var(--text-good)' : 'var(--text-danger)' }}>
            {l.netChange >= 0 ? '+' : ''}{l.netChange.toLocaleString()}G
          </b>
        </div>
      </div>,
      'min(600px, 90vw)'
    );
  }

  // Inbox (Deferred Decision Queue)
  if (subModal === 'inbox') {
    return wrapModal(
      `가주 결재함 (${game.inbox.length}건) — 보류 후 언제든 재열람 가능`,
      game.inbox.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
          현재 대기 중인 보고서나 결재 안건이 없습니다.
        </div>
      ) : (
        game.inbox.map((item) => (
          <div key={item.id} className="ck-card" style={{ borderColor: item.urgent ? '#f06b6b' : 'var(--gold-mid)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ color: item.urgent ? '#ff9ea7' : 'var(--gold-bright)' }}>{item.title}</strong>
              <span className="ck-badge">{item.urgent ? '긴급' : '보고'}</span>
            </div>
            <p style={{ margin: '6px 0 8px', fontSize: 12, lineHeight: 1.45 }}>{item.body}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {item.options.map((opt) => (
                <button
                  key={opt.id}
                  className={`ck-btn ${opt.tone === 'gold' ? 'ck-btn-gold' : opt.tone === 'crimson' ? 'ck-btn-crimson' : opt.tone === 'emerald' ? 'ck-btn-emerald' : ''}`}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '6px 10px' }}
                  onClick={() => resolveInbox(item.id, opt.id)}
                >
                  <span>{opt.label}</span>
                  <span style={{ fontSize: 10, opacity: 0.85 }}>{opt.preview}</span>
                </button>
              ))}
            </div>
          </div>
        ))
      )
    );
  }

  // House Detail Modal (Clicked from UK Satellite Map)
  if (subModal === 'house_detail' && selectedHouseId && game.houses[selectedHouseId]) {
    const h = game.houses[selectedHouseId];
    const isPlayer = h.id === p.id;
    const intel = isPlayer ? 3 : p.intelLevels[h.id] ?? 0;
    const rel = p.diplomacy[h.id];
    const head = game.characters[h.headId];
    const diagonPct = game.alleys.diagon.shares[h.id] ?? 0;
    const knockPct = game.alleys.knockturn.shares[h.id] ?? 0;
    const adults = getHouseActiveAdults(game, h.id);

    return wrapModal(
      `${h.name} (${h.regionName}) · Intel Lv.${intel}`,
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <img src={h.crestPath} alt={h.name} className="crest-img" style={{ width: 68, height: 68 }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--gold-bright)' }}>{h.name}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>가주: {head?.name ?? '공석'} ({head?.tier ?? '-'}급)</div>
              <div style={{ fontSize: 11 }}>
                진영: <b>{h.faction}</b> · 의석 <b>{h.seats}석</b> · 위신 <b>{h.prestige}</b>
              </div>
              {h.vassalOfHouseId && (
                <span className="ck-badge" style={{ marginTop: 3, borderColor: 'var(--gold-bright)' }}>
                  {game.houses[h.vassalOfHouseId]?.name}의 가신
                </span>
              )}
            </div>
          </div>
          <div className="ck-card" style={{ fontSize: 11.5 }}>
            <div>다이애건 앨리: <b>{diagonPct}%</b> · 녹턴 앨리: <b>{knockPct}%</b></div>
            {intel >= 1 ? (
              <div>추정 병력: 사병 <b>{h.guards}명</b> · 용병 <b>{h.outlaws}명</b></div>
            ) : (
              <div style={{ color: 'var(--text-muted)' }}>병력·자산 정보: 첩보 Lv.1 이상 필요</div>
            )}
            {intel >= 2 && (
              <div>저택 현금: <b>{h.manorCash.toLocaleString()}G</b> · 금고: <b>{h.gringottsVault.toLocaleString()}G</b> · 성인 {adults.length}명</div>
            )}
            {intel >= 3 && (
              <div style={{ color: 'var(--gold-bright)' }}>첩보 Lv.3 공개: Heat {h.heat} · 여론 {h.standing} · 약점 {p.hooks[h.id] ?? '없음'}</div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {!isPlayer && rel && (
            <>
              <div className="ck-card" style={{ fontSize: 12 }}>
                외교 관계: <b style={{ color: rel.score >= 20 ? 'var(--text-good)' : rel.score <= -20 ? 'var(--text-danger)' : 'var(--gold-bright)' }}>
                  {rel.state} ({rel.score})
                </b>
                {rel.truceMonths > 0 && <span style={{ marginLeft: 8, color: '#8ee0b5' }}>휴전 중 ({rel.truceMonths}개월)</span>}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                <button className="ck-btn" onClick={() => startIntel(h.id, 'intel')}>첩보 조사 Lv+1 (450G)</button>
                <button className="ck-btn" onClick={() => startIntel(h.id, 'hook')}>약점 탐색 (800G)</button>
                <button className="ck-btn" onClick={() => runPress(h.id)}>언론 비방전</button>
                <button className="ck-btn ck-btn-emerald" onClick={() => openSubModal('truce', h.id)}>
                  휴전 협정 / 포로 교환
                </button>
                <button className="ck-btn ck-btn-gold" onClick={() => demandVassal(h.id)}>
                  가신 서약 요구 (극고난이도)
                </button>
                <button className="ck-btn ck-btn-crimson" onClick={() => launchRaid(h.id, 'business', p.defenseRule)}>
                  사업장 습격
                </button>
                <button className="ck-btn ck-btn-crimson" onClick={() => launchRaid(h.id, 'manor', p.defenseRule)}>
                  본가 저택 습격
                </button>
                {p.giantCharges > 0 && (
                  <button className="ck-btn ck-btn-crimson" onClick={() => launchRaid(h.id, 'manor', p.defenseRule, true)}>
                    거인 공성 저택 습격! ({p.giantCharges})
                  </button>
                )}
              </div>
            </>
          )}
          {isPlayer && <div className="ck-card">아군 가문입니다. 좌측 5대 탭에서 가문을 총괄하십시오.</div>}
        </div>
      </div>
    );
  }

  // Truce Negotiation Modal (Explicit top-right [✕] + bottom [취소 / 돌아가기] guaranteed!)
  if (subModal === 'truce' && selectedHouseId && game.houses[selectedHouseId]) {
    const target = game.houses[selectedHouseId];
    return wrapModal(
      `가문 간 휴전 협정 · ${p.name} ↔ ${target.name}`,
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>
          <b>24개월 불가침 휴전</b>과 함께 양측 안전 가옥에 생포된 포로를 전원 맞교환합니다.
          (휴전 파기 시 공격자는 위신 -40 · 여론 -30의 치명적 페널티를 받습니다.)
        </p>
        <div className="ck-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span>화해 배상금 설정: <b style={{ color: 'var(--gold-bright)' }}>{truceGold.toLocaleString()}G</b></span>
          <div style={{ display: 'flex', gap: 6 }}>
            {[0, 1200, 2500].map((amt) => (
              <button key={amt} className={`ck-btn ${truceGold === amt ? 'ck-btn-gold' : ''}`} onClick={() => setTruceGold(amt)}>
                {amt === 0 ? '무상 교환' : `${amt.toLocaleString()}G`}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="ck-btn" style={{ minHeight: 42 }} onClick={() => closeTopLayer()}>
            취소 (닫기)
          </button>
          <button
            className="ck-btn ck-btn-emerald"
            style={{ minHeight: 42 }}
            onClick={() => {
              negotiateTruce(target.id, truceGold);
              closeTopLayer();
            }}
          >
            24개월 휴전 및 포로 맞교환 체결
          </button>
        </div>
      </div>,
      'min(540px, 90vw)'
    );
  }

  // Chronicle
  if (subModal === 'chronicle') {
    return wrapModal(
      '예언자 일보 아카이브 · 가문 연대기',
      game.chronicle.map((n) => (
        <div key={n.id} className="ck-card" style={{ padding: '6px 10px' }}>
          <div style={{ fontSize: 11, color: 'var(--gold-mid)' }}>{n.year}년 {n.month}월</div>
          <div style={{ fontWeight: 700, fontSize: 12.5 }}>{n.headline}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{n.summary}</div>
        </div>
      ))
    );
  }

  // Battle Reports
  if (subModal === 'battle_reports') {
    return wrapModal(
      'CK3 3페이즈 전투 서사 보고서',
      game.battleReports.length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>기록된 전투가 없습니다.</div>
      ) : (
        game.battleReports.map((r) => (
          <div key={r.id} className="ck-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <strong style={{ color: 'var(--gold-bright)' }}>{r.title}</strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="ck-badge">{r.winner === 'attacker' ? `${r.attackerName} 승` : `${r.defenderName} 승`}</span>
                <button
                  className="ck-btn ck-btn-gold"
                  style={{ minHeight: 28, fontSize: 10.5, padding: '0 8px' }}
                  onClick={() => openBattleWindow(r.id)}
                >
                  전투 창 보기
                </button>
              </div>
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', margin: '4px 0' }}>
              전투력: {r.attackerPower} vs {r.defenderPower} · 약탈 {r.lootGold.toLocaleString()}G · Heat +{r.heatGained}
            </div>
            {r.phases.map((line, i) => (
              <div key={i} style={{ fontSize: 11.5, padding: '2px 0' }}>• {line}</div>
            ))}
          </div>
        ))
      )
    );
  }

  // Save / Load / 1-Turn Undo / JSON Backup
  if (subModal === 'saveload') {
    return wrapModal(
      '저장 · 불러오기 · 직전 월 되돌리기 · JSON 백업',
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="ck-btn ck-btn-gold" onClick={undoLastTurn}>
            ↩ 직전 월(1턴 전)로 되돌리기 (오터치 복구)
          </button>
          <button className="ck-btn" onClick={goToTitle}>타이틀 화면으로 이동</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
          {(['slot1', 'slot2', 'slot3', 'slot4', 'slot5'] as const).map((key) => {
            const meta = slots[key];
            return (
              <div key={key} className="ck-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--gold-bright)' }}>
                    {key.toUpperCase()} {meta?.cheatUsed ? '[치트]' : ''}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {meta ? `${meta.houseName} · ${meta.year}.${meta.month} (${meta.savedAt})` : '비어 있음'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="ck-btn ck-btn-gold" onClick={() => saveSlot(key)}>저장</button>
                  <button className="ck-btn" disabled={!meta} onClick={() => loadSlot(key)}>로드</button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="ck-card">
          <div style={{ fontWeight: 700, marginBottom: 4 }}>오프라인 APK 영구 백업 (JSON 복사/붙여넣기)</div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            <button
              className="ck-btn"
              onClick={() => {
                const json = JSON.stringify(game);
                setBackupText(json);
                navigator.clipboard?.writeText(json).catch(() => {});
                setBackupMsg('현재 세이브 JSON이 생성/복사되었습니다.');
              }}
            >
              백업 JSON 추출
            </button>
            <button
              className="ck-btn ck-btn-emerald"
              onClick={() => {
                const ok = importJsonBackup(backupText);
                setBackupMsg(ok ? '복원 성공!' : '올바른 세이브 JSON 형식이 아닙니다.');
              }}
            >
              붙여넣은 JSON 복원
            </button>
            {backupMsg && <span style={{ fontSize: 11, color: 'var(--gold-bright)', alignSelf: 'center' }}>{backupMsg}</span>}
          </div>
          <textarea
            value={backupText}
            onChange={(e) => setBackupText(e.target.value)}
            placeholder="여기에 세이브 JSON을 붙여넣거나 추출 버튼을 누르세요..."
            style={{ width: '100%', height: 54, background: '#0b0e14', color: '#e6dcc5', border: '1px solid var(--gold-dim)', borderRadius: 4, fontSize: 10.5 }}
          />
        </div>
      </div>
    );
  }

  // Settings
  if (subModal === 'settings') {
    return wrapModal(
      '환경 설정 · 접근성',
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="ck-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>글자 크기 (3단계)</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['small', 'normal', 'large'] as const).map((sz) => (
              <button
                key={sz}
                className={`ck-btn ${game.settings.fontSize === sz ? 'ck-btn-gold' : ''}`}
                onClick={() => updateSettings({ fontSize: sz })}
              >
                {sz === 'small' ? '작게' : sz === 'normal' ? '보통' : '크게'}
              </button>
            ))}
          </div>
        </div>
        <div className="ck-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>화면 꺼짐 방지 (Wake Lock)</span>
          <button
            className={`ck-btn ${game.settings.wakeLock ? 'ck-btn-emerald' : ''}`}
            onClick={() => updateSettings({ wakeLock: !game.settings.wakeLock })}
          >
            {game.settings.wakeLock ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="ck-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>치트 모드 활성화 (세이브에 [치트] 배지 표시)</span>
          <button
            className={`ck-btn ${game.settings.cheatEnabled ? 'ck-btn-crimson' : ''}`}
            onClick={() => updateSettings({ cheatEnabled: !game.settings.cheatEnabled })}
          >
            {game.settings.cheatEnabled ? 'ON (상단 ✨ 버튼)' : 'OFF'}
          </button>
        </div>
      </div>,
      'min(520px, 88vw)'
    );
  }

  // 6-Function Cheat Console
  if (subModal === 'cheat') {
    return wrapModal(
      '치트 콘솔 (6종 기능 — 사용 시 세이브에 [치트] 배지 표시)',
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button className="ck-btn ck-btn-gold" onClick={() => runCheat('gold_prestige')}>
          ① 갈레온 +10,000G / 위신 +50 / 명성 +150
        </button>
        <button className="ck-btn ck-btn-emerald" onClick={() => runCheat('clear_heat')}>
          ② Heat 0 초기화
        </button>
        <button className="ck-btn ck-btn-crimson" onClick={() => runCheat('autocracy_100')}>
          ③ 가주 영향력 최대치 (즉시 독재)
        </button>
        <button className="ck-btn" onClick={() => runCheat('heal_boost_chars')}>
          ④ 아군 전원 부상·저주 치유 & 스탯 +2
        </button>
        <button className="ck-btn ck-btn-crimson" onClick={() => runCheat('trigger_crisis')}>
          ⑤ 볼드모트 부활 / 그린델왈드 탈옥 즉시 예고
        </button>
        <button className="ck-btn ck-btn-gold" onClick={() => runCheat('reveal_intel')}>
          ⑥ 영국 전역 24개 가문 Intel Lv.3 전면 개방
        </button>
      </div>,
      'min(620px, 90vw)'
    );
  }

  return null;
};
