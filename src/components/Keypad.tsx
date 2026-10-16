'use client';

import { useEffect, useState } from 'react';

interface KeypadProps {
  value: string;
  maxLength?: number;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export default function Keypad({ value, maxLength = 8, onChange, onSubmit }: KeypadProps) {
  const [showPin, setShowPin] = useState(false);

  const handleDigit = (digit: string) => {
    if (value.length < maxLength) {
      onChange(value + digit);
    }
  };

  const handleDelete = () => {
    onChange(value.slice(0, -1));
  };

  const handleEnter = () => {
    if (value.length > 0) {
      onSubmit();
    }
  };

  // Physical keyboard: digits (incl. numpad), Backspace, Enter.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) handleDigit(e.key);
      else if (e.key === 'Backspace') handleDelete();
      else if (e.key === 'Enter') handleEnter();
      else return;
      // Also stops Enter from "clicking" a focused keypad button on top of submitting.
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'DEL', '0', 'ENTER'];

  return (
    <div className="w-full max-w-xs mx-auto">
      {/* Password boxes */}
      <div className="flex justify-center gap-2 mb-6">
        {Array.from({ length: maxLength }).map((_, i) => (
          <div
            key={i}
            className={`w-8 h-10 border-2 rounded flex items-center justify-center transition-all ${
              i < value.length
                ? 'border-accent-red bg-accent-red/10'
                : 'border-dark-surface-2 bg-dark-surface'
            }`}
          >
            {i < value.length && (
              <span className="text-accent-red-light text-xl">{showPin ? value[i] : '•'}</span>
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-center -mt-3 mb-4">
        <button
          type="button"
          onClick={() => setShowPin((v) => !v)}
          aria-pressed={showPin}
          className="text-xs text-gray-400 hover:text-gray-200 px-2 py-1"
        >
          {showPin ? '🙈 Hide PIN' : '👁 Show PIN'}
        </button>
      </div>

      {/* Keypad grid */}
      <div className="grid grid-cols-3 gap-3">
        {digits.map((digit) => {
          const isDelete = digit === 'DEL';
          const isEnter = digit === 'ENTER';
          const isSpecial = isDelete || isEnter;

          return (
            <button
              key={digit}
              type="button"
              onClick={() => {
                if (isDelete) handleDelete();
                else if (isEnter) handleEnter();
                else handleDigit(digit);
              }}
              className={`
                py-4 rounded-lg font-semibold text-lg transition-all
                active:scale-95 active:shadow-[0_0_15px_rgba(178,34,34,0.5)]
                ${
                  isEnter
                    ? 'bg-accent-red text-white hover:bg-accent-red-light'
                    : isDelete
                    ? 'bg-dark-surface-2 text-gray-300 hover:bg-gray-600'
                    : 'bg-dark-surface border border-dark-surface-2 text-white hover:border-accent-red/50 hover:bg-dark-surface-2'
                }
              `}
            >
              {isSpecial ? (
                <span className="text-sm">{digit}</span>
              ) : (
                digit
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
