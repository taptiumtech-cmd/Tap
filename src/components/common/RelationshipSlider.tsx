import React from 'react';
import { ScoreHistoryPoint } from '../../types';

interface RelationshipSliderProps {
  value: number; // 1 to 10
  onChange: (newValue: number, reason?: string) => void;
  showHistory?: boolean;
  history?: ScoreHistoryPoint[];
  compact?: boolean;
  disabled?: boolean;
}

export const getScoreColor = (score: number) => {
  if (score >= 9) return 'text-[#244B3B] dark:text-[#A9D1B4] bg-[#E6EEE7] dark:bg-[#2A3A30] border-[#527563]/30 dark:border-[#6F987E]/40';
  if (score >= 7) return 'text-[#527563] dark:text-[#6F987E] bg-[#E6EEE7]/70 dark:bg-[#2A3A30]/70 border-[#527563]/25';
  if (score >= 5) return 'text-[#334e68] dark:text-[#b0c8de] bg-[#E8EDF3] dark:bg-[#293642] border-[#E8EDF3]/50 dark:border-[#293642]';
  if (score >= 3) return 'text-[#6d5b32] dark:text-[#e8d5b5] bg-[#F1EBDD] dark:bg-[#3B352A] border-[#F1EBDD]/50 dark:border-[#3B352A]';
  return 'text-[#737B75] dark:text-[#A8B2A9] bg-[#F0EFEA] dark:bg-[#1B211D] border-[#E6E5DF] dark:border-[#354139]';
};

export const getScoreDescription = (score: number): string => {
  if (score === 10) return 'Extremely close / Deeply trusted';
  if (score >= 8) return 'Strong relationship / Trusted partner';
  if (score >= 6) return 'Meaningful relationship';
  if (score >= 4) return 'Acquaintance / Developing';
  if (score >= 2) return 'Distant acquaintance';
  return 'Barely know them / Initial touchpoint';
};

export const RelationshipSlider: React.FC<RelationshipSliderProps> = ({
  value,
  onChange,
  showHistory = false,
  history = [],
  compact = false,
  disabled = false,
}) => {
  const clampedValue = Math.max(1, Math.min(10, Math.round(value || 5)));

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 font-mono text-xs tabular-nums font-semibold">
          <span className="text-[#737B75] dark:text-[#A8B2A9]">Rel</span>
          <span className={`px-2 py-0.5 rounded-md border text-xs font-bold ${getScoreColor(clampedValue)}`}>
            {clampedValue}/10
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-xs uppercase tracking-wider font-semibold text-[#737B75] dark:text-[#A8B2A9]">
            Relationship Strength
          </span>
          <span className="text-xs text-[#737B75]/70 dark:text-[#A8B2A9]/70">
            · {getScoreDescription(clampedValue)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums">
          <span className="text-[#202723] dark:text-[#F1F2EC] text-base">{clampedValue}</span>
          <span className="text-[#737B75] dark:text-[#A8B2A9]">/ 10</span>
        </div>
      </div>

      {/* Manual Slider Bar */}
      <div className="relative flex items-center">
        <input
          type="range"
          min="1"
          max="10"
          step="1"
          value={clampedValue}
          disabled={disabled}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          className="w-full h-2 bg-[#E6E5DF] dark:bg-[#354139] rounded-lg appearance-none cursor-pointer accent-[#244B3B] dark:accent-[#A9D1B4] disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
        />
      </div>

      {/* Discrete 1 to 10 Buttons for Fast Selection */}
      <div className="flex items-center justify-between gap-1 pt-1">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => {
          const isSelected = score === clampedValue;
          return (
            <button
              key={score}
              type="button"
              disabled={disabled}
              onClick={() => onChange(score)}
              className={`flex-1 py-1 text-xs font-mono tabular-nums font-medium rounded-lg transition-all ${
                isSelected
                  ? 'bg-[#244B3B] text-white dark:bg-[#A9D1B4] dark:text-[#151916] shadow-xs scale-105 font-bold'
                  : 'bg-[#F0EFEA] text-[#737B75] hover:bg-[#e6e5df] dark:bg-[#1B211D] dark:text-[#A8B2A9] dark:hover:bg-[#222A25]'
              }`}
              title={`Set relationship strength to ${score}/10`}
            >
              {score}
            </button>
          );
        })}
      </div>

      {/* Score History Graph / Timeline if enabled */}
      {showHistory && history && history.length > 0 && (
        <div className="pt-3 border-t border-[#E6E5DF] dark:border-[#354139] mt-3">
          <div className="text-xs font-medium text-[#737B75] dark:text-[#A8B2A9] mb-2">
            Relationship Evolution Over Time
          </div>
          <div className="space-y-1.5">
            {history.slice(-4).map((pt, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs text-[#202723] dark:text-[#F1F2EC]"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[#737B75] dark:text-[#A8B2A9]">{pt.date}</span>
                  {pt.reason && <span className="text-[#737B75] truncate max-w-[200px]">· {pt.reason}</span>}
                </div>
                <span className="font-mono font-semibold tabular-nums text-[#202723] dark:text-[#F1F2EC]">
                  {pt.score}/10
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
