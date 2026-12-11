import React, { useMemo, useRef, useState } from 'react';
import { Compass, Layers, ZoomIn, ZoomOut, RotateCcw, AlertTriangle } from 'lucide-react';
import { useGameStore } from '../store/gameStore';
import { House } from '../engine/types';

export const UKMapCanvas: React.FC = () => {
  const { game, mapOverlayMode, setMapOverlayMode, openSubModal } = useGameStore();
  const [transform, setTransform] = useState({ x: -35, y: -12, scale: 0.64 });
  const [londonPickerOpen, setLondonPickerOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; tx: number; ty: number; moved: boolean } | null>(null);

  if (!game) return null;
  const houses = Object.values(game.houses).filter((h) => !h.isDestroyed);
  const majorHouses = houses.filter((h) => h.isMajor);
  const londonHouses = houses.filter((h) => h.clusterZone === 'london');
  const isClustered = transform.scale < 1.05;

  const visibleHouses = useMemo(() => {
    if (!isClustered) return houses;
    return houses.filter((h) => h.clusterZone !== 'london');
  }, [houses, isClustered]);

  const clampTransform = (x: number, y: number, scale: number) => {
    const s = Math.max(0.55, Math.min(2.8, scale));
    const maxPanX = 360 * s;
    const maxPanY = 260 * s;
    return {
      scale: s,
      x: Math.max(-maxPanX, Math.min(maxPanX, x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    // Never hijack taps on interactive map buttons (house crests, London cluster, zoom controls)!
    if ((e.target as HTMLElement).closest('button')) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragStartRef.current = { x: e.clientX, y: e.clientY, tx: transform.x, ty: transform.y, moved: false };
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist, scale: transform.scale };
      dragStartRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = dist / Math.max(10, pinchStartRef.current.dist);
      setTransform((t) => clampTransform(t.x, t.y, pinchStartRef.current!.scale * ratio));
    } else if (pointersRef.current.size === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > 6) {
        dragStartRef.current.moved = true;
        setTransform((t) => clampTransform(dragStartRef.current!.tx + dx, dragStartRef.current!.ty + dy, t.scale));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStartRef.current = null;
    if (pointersRef.current.size === 0) dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent) => {
    const delta = e.deltaY < 0 ? 0.16 : -0.16;
    setTransform((t) => clampTransform(t.x, t.y, t.scale + delta));
  };

  const getFactionColor = (h: House) => {
    if (h.faction === 'voldemort') return '#b82534';
    if (h.faction === 'order') return '#2e8b57';
    if (h.faction === 'grindelwald') return '#7d3eb8';
    return '#637a9c';
  };

  const zoomToLondon = () => {
    setTransform(clampTransform(-175, -185, 1.4));
    setLondonPickerOpen(false);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        touchAction: 'none',
        background: '#111c29',
        cursor: 'grab',
      }}
    >
      {/* Zoomable UK Satellite Map Layer */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: '1280px',
          height: '720px',
          transform: `translate(calc(-50% + ${transform.x}px), calc(-50% + ${transform.y}px)) scale(${transform.scale})`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
      >
        <img
          src="./assets/map/uk_satellite.webp"
          alt="United Kingdom Satellite Map"
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            filter: 'contrast(1.06) saturate(0.95)',
          }}
        />

        {/* CK3 Realm Wash (8 Major Houses Dominant Color Wash — prevents brown mud!) */}
        {mapOverlayMode !== 'clean' &&
          majorHouses.map((h) => {
            const fillColor = mapOverlayMode === 'faction' ? getFactionColor(h) : h.color;
            const radius = 58 + Math.round(h.prestige * 0.55) + h.seats * 6;
            return (
              <div
                key={`wash_${h.id}`}
                style={{
                  position: 'absolute',
                  left: `${h.coords.x}%`,
                  top: `${h.coords.y}%`,
                  width: radius * 2,
                  height: radius * 2,
                  transform: 'translate(-50%, -50%)',
                  borderRadius: '50%',
                  background: `radial-gradient(circle, ${fillColor}68 0%, ${fillColor}32 48%, transparent 74%)`,
                  pointerEvents: 'none',
                }}
              />
            );
          })}

        {/* CK3 Zoomed-Out Serif Realm Labels */}
        {mapOverlayMode !== 'clean' &&
          transform.scale < 1.55 &&
          majorHouses.map((h) => (
            <div
              key={`lbl_${h.id}`}
              style={{
                position: 'absolute',
                left: `${h.coords.x}%`,
                top: `${h.coords.y + 4.2}%`,
                transform: 'translate(-50%, -50%)',
                fontSize: 10,
                fontWeight: 800,
                letterSpacing: 1.8,
                color: 'rgba(245, 232, 198, 0.85)',
                textShadow: '0 1px 4px #000, 0 0 8px #000',
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              {h.enName.replace('House ', '').toUpperCase()}
            </div>
          ))}

        {/* Hogwarts Marker */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '23%',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            textAlign: 'center',
          }}
        >
          <span
            className="ck-badge"
            style={{
              background: 'rgba(24, 18, 12, 0.85)',
              borderColor: 'var(--gold-bright)',
              color: 'var(--gold-bright)',
              fontSize: 9,
            }}
          >
            ★ 호그와트
          </span>
        </div>

        {/* London Cluster Badge when zoomed out (Zero-overlap 44px touch!) */}
        {isClustered && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLondonPickerOpen((v) => !v);
            }}
            style={{
              position: 'absolute',
              left: '64.2%',
              top: '77.5%',
              transform: 'translate(-50%, -50%)',
              minWidth: 52,
              minHeight: 52,
              padding: '4px 8px',
              borderRadius: 10,
              border: '2px solid var(--gold-bright)',
              background: 'linear-gradient(180deg, rgba(46,33,15,0.95), rgba(15,20,30,0.95))',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 16px rgba(0,0,0,0.9)',
              zIndex: 12,
            }}
          >
            <img src="./assets/crests/black.webp" alt="London" className="crest-img" style={{ width: 26, height: 26 }} />
            <span style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--gold-bright)', whiteSpace: 'nowrap' }}>
              런던 권역 · {londonHouses.length}
            </span>
          </button>
        )}

        {/* Individual CK3 Heraldic Coat of Arms Shield Banners */}
        {visibleHouses.map((h) => {
          const isPlayer = h.id === game.playerHouseId;
          const lord = h.vassalOfHouseId ? game.houses[h.vassalOfHouseId] : undefined;
          const hasThreat = game.world.incomingThreats.some((t) => t.attackerHouseId === h.id);
          const size = h.isMajor ? 38 : 28;
          return (
            <button
              key={h.id}
              onClick={(e) => {
                e.stopPropagation();
                openSubModal('house_detail', h.id);
              }}
              style={{
                position: 'absolute',
                left: `${h.coords.x}%`,
                top: `${h.coords.y}%`,
                transform: 'translate(-50%, -50%)',
                minWidth: 44,
                minHeight: 44,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: isPlayer ? 15 : h.isMajor ? 10 : 6,
              }}
            >
              {lord && (
                <span
                  style={{
                    fontSize: 8,
                    padding: '0 4px',
                    borderRadius: 3,
                    background: lord.color,
                    color: '#fff',
                    border: '1px solid var(--gold-bright)',
                    marginBottom: -4,
                    zIndex: 2,
                  }}
                >
                  가신
                </span>
              )}
              <div
                style={{
                  position: 'relative',
                  padding: isPlayer ? 2 : 0,
                  borderRadius: '50%',
                  boxShadow: isPlayer ? '0 0 14px 3px rgba(228,195,123,0.9)' : undefined,
                }}
              >
                <img
                  src={h.crestPath}
                  alt={h.name}
                  draggable={false}
                  className="crest-img"
                  style={{ width: size, height: size }}
                />
                {hasThreat && (
                  <span
                    className="threat-pulse"
                    style={{
                      position: 'absolute',
                      top: -5,
                      right: -5,
                      background: '#c92a38',
                      color: '#fff',
                      borderRadius: '50%',
                      width: 16,
                      height: 16,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid #fff',
                    }}
                  >
                    <AlertTriangle size={10} />
                  </span>
                )}
              </div>
              {(h.isMajor || transform.scale >= 1.5) && (
                <span
                  style={{
                    marginTop: -2,
                    padding: '1px 5px',
                    borderRadius: 3,
                    fontSize: 9,
                    fontWeight: 800,
                    background: isPlayer ? 'rgba(82,58,18,0.95)' : 'rgba(13,17,24,0.86)',
                    border: `1px solid ${isPlayer ? 'var(--gold-bright)' : 'rgba(197,155,75,0.45)'}`,
                    color: isPlayer ? 'var(--gold-bright)' : '#efe5cf',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {h.name.replace(' 가문', '')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* London Cluster Expanded Quick Picker (with guaranteed Close) */}
      {londonPickerOpen && (
        <div
          className="ck-panel"
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 35,
            width: 320,
            padding: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ color: 'var(--gold-bright)', fontSize: 13 }}>런던 권역 가문 (6)</strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="ck-btn ck-btn-gold" onClick={zoomToLondon}>지도 확대</button>
              <button className="ck-close-btn" style={{ minWidth: 36, minHeight: 36 }} onClick={() => setLondonPickerOpen(false)}>✕</button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {londonHouses.map((h) => (
              <button
                key={h.id}
                className="ck-btn"
                style={{ justifyContent: 'flex-start', padding: '6px 8px' }}
                onClick={() => {
                  setLondonPickerOpen(false);
                  openSubModal('house_detail', h.id);
                }}
              >
                <img src={h.crestPath} alt={h.name} className="crest-img" style={{ width: 24, height: 24 }} />
                <span style={{ fontSize: 11.5 }}>{h.name.replace(' 가문', '')}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom-Center Map Mode & Zoom Controls */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          bottom: 10,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
          display: 'flex',
          gap: 6,
          padding: '4px 8px',
          borderRadius: 8,
          background: 'rgba(13,17,24,0.88)',
          border: '1px solid var(--gold-dim)',
        }}
      >
        <button
          className={`ck-btn ${mapOverlayMode === 'influence' ? 'ck-btn-gold' : ''}`}
          style={{ minHeight: 34, padding: '0 10px' }}
          onClick={() => setMapOverlayMode('influence')}
        >
          <Layers size={13} /> 가문 영역
        </button>
        <button
          className={`ck-btn ${mapOverlayMode === 'faction' ? 'ck-btn-gold' : ''}`}
          style={{ minHeight: 34, padding: '0 10px' }}
          onClick={() => setMapOverlayMode('faction')}
        >
          <Compass size={13} /> 진영 판도
        </button>
        <button
          className={`ck-btn ${mapOverlayMode === 'clean' ? 'ck-btn-gold' : ''}`}
          style={{ minHeight: 34, padding: '0 10px' }}
          onClick={() => setMapOverlayMode('clean')}
        >
          위성 지형
        </button>
        <button
          className="ck-btn"
          style={{ minHeight: 34, padding: '0 8px' }}
          onClick={() => setTransform((t) => clampTransform(t.x, t.y, t.scale + 0.3))}
        >
          <ZoomIn size={14} />
        </button>
        <button
          className="ck-btn"
          style={{ minHeight: 34, padding: '0 8px' }}
          onClick={() => setTransform((t) => clampTransform(t.x, t.y, t.scale - 0.3))}
        >
          <ZoomOut size={14} />
        </button>
        <button
          className="ck-btn"
          style={{ minHeight: 34, padding: '0 8px' }}
          onClick={() => setTransform({ x: -35, y: -12, scale: 0.64 })}
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </div>
  );
};
