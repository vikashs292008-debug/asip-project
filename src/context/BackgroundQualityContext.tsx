import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type ForestQualityPreset = 'auto' | 'high' | 'balanced' | 'performance' | 'reduced';
export type EffectiveForestTier = 'high' | 'balanced' | 'performance' | 'reduced';
export type WebglForestStatus = 'loading' | 'active' | 'fallback';

interface DeviceCapabilities {
  isMobileViewport: boolean;
  isTabletViewport: boolean;
  prefersReducedMotion: boolean;
  saveData: boolean;
  lowHardware: boolean;
}

interface BackgroundQualityContextType {
  preset: ForestQualityPreset;
  setPreset: (preset: ForestQualityPreset) => void;
  effectiveTier: EffectiveForestTier;
  webglStatus: WebglForestStatus;
  setWebglStatus: React.Dispatch<React.SetStateAction<WebglForestStatus>>;
  deviceProfile: 'mobile' | 'tablet' | 'laptop' | 'desktop';
  prefersReducedMotion: boolean;
  isLowBandwidth: boolean;
}

const STORAGE_KEY = 'dreamconnect_bg_quality_v1';

const BackgroundQualityContext = createContext<BackgroundQualityContextType | undefined>(undefined);

function readCapabilities(): DeviceCapabilities {
  if (typeof window === 'undefined') {
    return {
      isMobileViewport: false,
      isTabletViewport: false,
      prefersReducedMotion: false,
      saveData: false,
      lowHardware: false,
    };
  }
  const w = window.innerWidth;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const saveData = Boolean(
    nav.connection?.saveData ||
      nav.connection?.effectiveType === '2g' ||
      nav.connection?.effectiveType === 'slow-2g'
  );
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory || 4;
  const lowHardware = cores <= 4 || mem <= 2;

  return {
    isMobileViewport: w < 768,
    isTabletViewport: w >= 768 && w < 1024,
    prefersReducedMotion,
    saveData,
    lowHardware,
  };
}

export const BackgroundQualityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preset, setPresetState] = useState<ForestQualityPreset>(() => {
    if (typeof localStorage === 'undefined') return 'auto';
    const saved = localStorage.getItem(STORAGE_KEY) as ForestQualityPreset | null;
    if (saved && ['auto', 'high', 'balanced', 'performance', 'reduced'].includes(saved)) {
      return saved;
    }
    return 'auto';
  });

  const [caps, setCaps] = useState<DeviceCapabilities>(readCapabilities);
  const [webglStatus, setWebglStatus] = useState<WebglForestStatus>('loading');

  useEffect(() => {
    const sync = () => setCaps(readCapabilities());
    window.addEventListener('resize', sync, { passive: true });
    window.addEventListener('orientationchange', sync, { passive: true });
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    mq?.addEventListener?.('change', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      mq?.removeEventListener?.('change', sync);
    };
  }, []);

  const setPreset = (next: ForestQualityPreset) => {
    setPresetState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage quota errors
    }
  };

  const effectiveTier: EffectiveForestTier = useMemo(() => {
    if (preset === 'reduced') return 'reduced';
    if (preset === 'performance') return 'performance';
    if (preset === 'balanced') return 'balanced';
    if (preset === 'high') return 'high';

    // Automatic tier detection
    if (caps.prefersReducedMotion) return 'reduced';
    if (caps.saveData) return 'performance';
    if (caps.isMobileViewport) return caps.lowHardware ? 'performance' : 'balanced';
    if (caps.isTabletViewport) return 'balanced';
    if (caps.lowHardware) return 'balanced';
    return 'high';
  }, [caps, preset]);

  const deviceProfile = useMemo(() => {
    if (typeof window === 'undefined') return 'desktop' as const;
    const w = window.innerWidth;
    if (w < 768) return 'mobile' as const;
    if (w < 1024) return 'tablet' as const;
    if (w < 1600) return 'laptop' as const;
    return 'desktop' as const;
  }, [caps]);

  const value: BackgroundQualityContextType = {
    preset,
    setPreset,
    effectiveTier,
    webglStatus,
    setWebglStatus,
    deviceProfile,
    prefersReducedMotion: caps.prefersReducedMotion,
    isLowBandwidth: caps.saveData,
  };

  return (
    <BackgroundQualityContext.Provider value={value}>
      {children}
    </BackgroundQualityContext.Provider>
  );
};

export const useBackgroundQuality = () => {
  const ctx = useContext(BackgroundQualityContext);
  if (!ctx) {
    throw new Error('useBackgroundQuality must be used within BackgroundQualityProvider');
  }
  return ctx;
};
