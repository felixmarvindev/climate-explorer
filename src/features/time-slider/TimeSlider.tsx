import { memo, useEffect, useMemo, useState } from 'react';
import { Calendar, Pause, Play } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { useDashboard } from '@/context/DashboardContext';
import { getMaxTimelineIndex, NDVI_START_YEAR } from '@/lib/ndviTimeline';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MIN_SPEED = 0.5;
const MAX_SPEED = 4;
const SPEED_STEP = 0.25;
const BASE_INTERVAL_MS = 1200;

const TimeSlider = memo(() => {
  const { timeRange, setTimeRange } = useDashboard();
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  const maxIndex = getMaxTimelineIndex();
  const totalMonths = maxIndex + 1;
  const currentIndex = Math.min(
    (timeRange.year - NDVI_START_YEAR) * 12 + timeRange.month,
    maxIndex
  );

  const label = useMemo(
    () => `${MONTHS[timeRange.month]} ${timeRange.year}`,
    [timeRange]
  );

  const handleChange = ([val]: number[]) => {
    const index = Math.max(0, Math.min(maxIndex, Math.round(val)));
    const year = NDVI_START_YEAR + Math.floor(index / 12);
    const month = index % 12;
    setTimeRange({ month, year });
  };

  const handleStep = (nextIndex: number) => {
    const index = Math.max(0, Math.min(maxIndex, nextIndex));
    const year = NDVI_START_YEAR + Math.floor(index / 12);
    const month = index % 12;
    setTimeRange({ month, year });
  };

  const handleResetToLatest = () => {
    setIsPlaying(false);
    handleStep(maxIndex);
  };

  const handleTogglePlayback = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (currentIndex >= maxIndex) {
      handleStep(0);
    }

    setIsPlaying(true);
  };

  const updatePlaybackSpeed = (delta: number) => {
    setPlaybackSpeed((prev) => {
      const next = Math.round((prev + delta) * 100) / 100;
      return Math.max(MIN_SPEED, Math.min(MAX_SPEED, next));
    });
  };

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      if (currentIndex >= maxIndex) {
        setIsPlaying(false);
        return;
      }
      handleStep(currentIndex + 1);
    }, BASE_INTERVAL_MS / playbackSpeed);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, currentIndex, maxIndex, playbackSpeed]);

  return (
    <div className="absolute bottom-0 left-0 right-0 z-20 bg-card/90 backdrop-blur-md border-t border-border px-6 py-3">
      <div className="flex items-center gap-4 max-w-4xl mx-auto">
        <div className="flex items-center gap-2 text-xs text-muted-foreground whitespace-nowrap">
          <Calendar className="h-3.5 w-3.5 text-primary" />
          <span>NDVI Timeline</span>
        </div>

        <button
          type="button"
          onClick={handleTogglePlayback}
          className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-border bg-background text-primary hover:bg-accent transition-colors"
          aria-label={isPlaying ? 'Pause timeline playback' : 'Play timeline playback'}
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>

        <div className="inline-flex items-center rounded-md border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => updatePlaybackSpeed(-SPEED_STEP)}
            disabled={playbackSpeed <= MIN_SPEED}
            className="h-8 w-8 text-sm bg-background text-muted-foreground hover:bg-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Decrease timeline speed"
          >
            -
          </button>
          <div className="h-8 px-2 inline-flex items-center justify-center text-xs text-primary min-w-[44px] bg-card border-x border-border">
            {playbackSpeed % 1 === 0 ? `${playbackSpeed.toFixed(0)}x` : `${playbackSpeed.toFixed(2)}x`}
          </div>
          <button
            type="button"
            onClick={() => updatePlaybackSpeed(SPEED_STEP)}
            disabled={playbackSpeed >= MAX_SPEED}
            className="h-8 w-8 text-sm bg-background text-muted-foreground hover:bg-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Increase timeline speed"
          >
            +
          </button>
        </div>

        <button
          type="button"
          onClick={handleResetToLatest}
          className="inline-flex items-center justify-center h-8 px-3 rounded-md border border-border bg-background text-xs text-muted-foreground hover:bg-accent transition-colors whitespace-nowrap"
          aria-label="Reset timeline to latest month"
        >
          Latest
        </button>

        <div className="flex-1">
          <Slider
            value={[currentIndex]}
            min={0}
            max={maxIndex}
            step={1}
            onValueChange={handleChange}
          />
        </div>

        <div className="text-sm font-semibold text-primary min-w-[80px] text-right">
          {label}
        </div>
      </div>
    </div>
  );
});

TimeSlider.displayName = 'TimeSlider';
export default TimeSlider;
