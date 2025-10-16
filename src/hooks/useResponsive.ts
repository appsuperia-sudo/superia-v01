import { useState, useEffect } from 'react';

/**
 * Hook pour gérer le responsive design
 * Breakpoints Tailwind: sm(640), md(768), lg(1024), xl(1280), 2xl(1536)
 */

export function useResponsive() {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  });

  const [breakpoints, setBreakpoints] = useState({
    isMobile: false,
    isTablet: false,
    isDesktop: false,
    isLarge: false,
  });

  useEffect(() => {
    function handleResize() {
      const width = window.innerWidth;

      setWindowSize({
        width,
        height: window.innerHeight,
      });

      setBreakpoints({
        isMobile: width < 768,       // < md
        isTablet: width >= 768 && width < 1024,  // md to lg
        isDesktop: width >= 1024,    // >= lg
        isLarge: width >= 1280,      // >= xl
      });
    }

    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return {
    ...windowSize,
    ...breakpoints,
  };
}

/**
 * Hook pour détecter orientation
 */
export function useOrientation() {
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');

  useEffect(() => {
    function handleOrientationChange() {
      setOrientation(
        window.innerHeight > window.innerWidth ? 'portrait' : 'landscape'
      );
    }

    handleOrientationChange();

    window.addEventListener('resize', handleOrientationChange);
    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('resize', handleOrientationChange);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  return orientation;
}
