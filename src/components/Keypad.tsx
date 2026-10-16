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
          className="group flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-200 px-2 py-1 rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-red"
        >
          <PinEye open={showPin} />
          {showPin ? 'Hide PIN' : 'Show PIN'}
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

// Hand-drawn eye: lid shut (lashes) while the PIN is hidden, opens with a red iris when shown,
// and blinks now and then while open. Animations are skipped for prefers-reduced-motion.
function PinEye({ open }: { open: boolean }) {
  const lid = 'transition-all duration-300 ease-out motion-reduce:transition-none [transform-box:fill-box] origin-center';
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true">
      {/* open eye: outline + iris, squashed flat when closed */}
      <g className={`${lid} ${open ? 'scale-y-100 opacity-100' : 'scale-y-[0.08] opacity-0'}`}>
        <g className={`[transform-box:fill-box] origin-center ${open ? 'motion-safe:animate-blink' : ''}`}>
          <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
          <circle cx="12" cy="12" r="3.2" className="fill-accent-red stroke-accent-red-light" />
          <circle cx="13.2" cy="10.8" r="0.9" className="fill-white stroke-none" />
        </g>
      </g>
      {/* closed eye: a lid with lashes */}
      <g className={`${lid} ${open ? 'opacity-0 -translate-y-1' : 'opacity-100 translate-y-0'}`}>
        <path d="M2.5 11c2.6 3.4 5.8 5 9.5 5s6.9-1.6 9.5-5" />
        <path d="M6 14.6 4.8 16.6M10 15.9l-.4 2.3M14 15.9l.4 2.3M18 14.6l1.2 2" />
      </g>
    </svg>
  );
}
