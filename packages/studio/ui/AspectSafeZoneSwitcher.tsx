import React from 'react';

interface AspectSafeZoneSwitcherProps {
  /** Effective canvas dims currently in use */
  width: number;
  height: number;
  /** Whether safe zones are visible */
  showSafeZones: boolean;
  onToggleSafeZones: () => void;
}

/**
 * Short-form platform safe-zone overlay (Reels/Shorts/TikTok).
 * Shows UI boundaries over a 9:16 canvas: top notch bar, right-side
 * action buttons, bottom caption space, progress bar.
 */
export const AspectSafeZoneOverlay: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  const isPortrait = height > width;
  if (!isPortrait) return null;

  const u = width / 1080; // scale unit relative to 1080-wide canvas
  const actionBtn = (top: number, label: string) => (
    <div
      style={{
        position: 'absolute',
        right: 16 * u,
        top: top * u,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4 * u,
        color: '#fff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 11 * u,
        textShadow: '0 1px 4px rgba(0,0,0,0.9)',
      }}
    >
      <div
        style={{
          width: 44 * u,
          height: 44 * u,
          borderRadius: '50%',
          backgroundColor: 'rgba(255,255,255,0.22)',
          border: `1.5px solid rgba(255,255,255,0.55)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 20 * u,
        }}
      >
        {label}
      </div>
    </div>
  );

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 5,
        overflow: 'hidden',
      }}
    >
      {/* Top notch / status bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 44 * u,
          background: 'linear-gradient(rgba(0,0,0,0.55), transparent)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          color: '#fff',
          fontFamily: 'system-ui, sans-serif',
          fontSize: 12 * u,
        }}
      >
        <span>9:41</span>
        <span style={{ display: 'flex', gap: 6 * u }}>
          <span>📶</span>
          <span>🔋</span>
        </span>
      </div>

      {/* Right-side action rail */}
      {actionBtn(height * 0.24, '❤️')}
      {actionBtn(height * 0.24 + 84 * u, '💬')}
      {actionBtn(height * 0.24 + 168 * u, '🔗')}

      {/* Bottom caption safe space */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '26%',
          background:
            'repeating-linear-gradient(0deg, transparent 0 12px, rgba(255,255,255,0.18) 12px 14px)',
          borderTop: '1.5px dashed rgba(255,255,255,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'rgba(255,255,255,0.75)',
          fontFamily: 'system-ui, sans-serif',
          fontSize: 13 * u,
          letterSpacing: '0.08em',
          textShadow: '0 1px 4px rgba(0,0,0,0.9)',
        }}
      >
        CAPTION SAFE ZONE
      </div>

      {/* Progress bar */}
      <div
        style={{
          position: 'absolute',
          right: 4 * u,
          top: '50%',
          transform: 'translateY(-50%)',
          width: 3 * u,
          height: '30%',
          borderRadius: 2,
          backgroundColor: 'rgba(255,255,255,0.25)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '35%',
            borderRadius: 2,
            backgroundColor: '#fff',
          }}
        />
      </div>
    </div>
  );
};

/** Toolbar toggle button for safe zones. */
export const AspectSafeZoneSwitcher: React.FC<AspectSafeZoneSwitcherProps> = ({
  width,
  height,
  showSafeZones,
  onToggleSafeZones,
}) => {
  const isPortrait = height > width;
  return (
    <button
      onClick={onToggleSafeZones}
      disabled={!isPortrait}
      title={isPortrait ? 'Toggle short-form safe zones (9:16)' : 'Safe zones only apply in portrait (9:16)'}
      style={{
        padding: '2px 8px',
        fontSize: 11,
        fontWeight: 500,
        fontFamily: 'system-ui, sans-serif',
        border: `1px solid ${isPortrait && showSafeZones ? '#00d4ff' : 'rgba(255,255,255,0.25)'}`,
        borderRadius: 4,
        cursor: isPortrait ? 'pointer' : 'not-allowed',
        backgroundColor: isPortrait && showSafeZones ? 'rgba(0,212,255,0.18)' : 'transparent',
        color: isPortrait ? '#fff' : 'rgba(255,255,255,0.35)',
        opacity: isPortrait ? 1 : 0.5,
      }}
    >
      {showSafeZones ? 'Safe Zones: ON' : 'Safe Zones'}
    </button>
  );
};
