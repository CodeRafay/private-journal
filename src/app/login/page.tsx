'use client';

import { useState } from 'react';
import { login } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import Keypad from '@/components/Keypad';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async () => {
    if (password.length === 0) return;
    
    setError('');
    setLoading(true);

    try {
      const { role } = await login(password);
      if (role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/viewer');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Login failed');
      }
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-dark-bg p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">Raazdaan</h1>
          <p lang="ur" dir="rtl" className="text-accent-red-light text-lg mb-1">راز دان</p>
          <p className="text-gray-500 text-xs uppercase tracking-widest mb-4">Keeper of secrets</p>
          <p className="text-gray-400 text-sm">Enter your PIN to continue</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-accent-red/10 border border-accent-red/30 rounded-lg text-center">
            <p className="text-accent-red-light text-sm">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center py-8">
            <div className="w-8 h-8 border-2 border-accent-red border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-gray-400 text-sm">Authenticating...</p>
          </div>
        ) : (
          <Keypad
            value={password}
            maxLength={8}
            onChange={setPassword}
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </div>
  );
}