import { useCallback, useEffect, useState } from 'react';
import { formatDurationHMS, getElapsedSecondsFromUtc } from '@/shared/lib/dateUtils';

export function useClockTimer(dateStr, timeOnlyStr, isActive) {
  const compute = useCallback(() => {
    if (!isActive || !dateStr || !timeOnlyStr) return 0;
    return getElapsedSecondsFromUtc(dateStr, timeOnlyStr);
  }, [dateStr, timeOnlyStr, isActive]);

  const [elapsedSeconds, setElapsedSeconds] = useState(compute);

  useEffect(() => {
    setElapsedSeconds(compute());
    if (!isActive) return undefined;

    const intervalId = window.setInterval(() => {
      setElapsedSeconds(compute());
    }, 1000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setElapsedSeconds(compute());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [compute, isActive]);

  return {
    elapsedSeconds,
    formatted: formatDurationHMS(elapsedSeconds),
  };
}
