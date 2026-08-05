import React, { createContext, useContext, type CSSProperties, type ReactNode } from 'react';

export type StylePresetName =
  | 'CYBERPUNK_GLITCH'
  | 'SYNTHWAVE'
  | 'MONO_RED'
  | 'MINIMAL'
  | 'ANIME_FX';

interface StylePreset {
  background: string;
  fontFamily: string;
  color: string;
  accent: string;
}

const PRESETS: Record<StylePresetName, StylePreset> = {
  CYBERPUNK_GLITCH: {
    background: '#020604',
    fontFamily: '"Courier New", ui-monospace, monospace',
    color: '#00FF46',
    accent: '#00FFFF',
  },
  SYNTHWAVE: {
    background: '#12002a',
    fontFamily: 'ui-monospace, Menlo, monospace',
    color: '#ff77ff',
    accent: '#00FFFF',
  },
  MONO_RED: {
    background: '#000',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    color: '#fff',
    accent: '#FF0033',
  },
  MINIMAL: {
    background: '#0a0a0a',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#fff',
    accent: '#ffffff',
  },
  ANIME_FX: {
    background: '#1a0a2e',
    fontFamily: '"Arial Black", sans-serif',
    color: '#fff',
    accent: '#ff0055',
  },
};

interface StyleContextValue extends StylePreset {
  preset: StylePresetName;
}

const StyleContext = createContext<StyleContextValue>({
  preset: 'MINIMAL',
  ...PRESETS.MINIMAL,
});

export interface StyleProviderProps {
  preset: StylePresetName;
  children: ReactNode;
  style?: CSSProperties;
}

/**
 * Applies a visual style preset (typography, colors) to all children via
 * context + a wrapping accent layer. Used to theme whole scenes.
 */
export function StyleProvider({ preset, children, style }: StyleProviderProps): React.ReactElement {
  const presetData = PRESETS[preset] ?? PRESETS.MINIMAL;

  return (
    <StyleContext.Provider value={{ preset, ...presetData }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          backgroundColor: presetData.background,
          color: presetData.color,
          fontFamily: presetData.fontFamily,
          overflow: 'hidden',
          ...style,
        }}
      >
        {children}
      </div>
    </StyleContext.Provider>
  );
}

/** Get the active style preset inside a StyleProvider. */
export function useStylePreset(): StyleContextValue {
  return useContext(StyleContext);
}

StyleProvider.displayName = 'StyleProvider';