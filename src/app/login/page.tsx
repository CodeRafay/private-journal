'use client';

   import { useState } from 'react';
   import { login } from '@/lib/auth';
   import { useRouter } from 'next/navigation';

   export default function LoginPage() {
     const [password, setPassword] = useState('');
     const [error, setError] = useState('');
     const [loading, setLoading] = useState(false);
     const router = useRouter();

     const handleSubmit = async (e: React.FormEvent) => {
       e.preventDefault();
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
       } finally {
         setLoading(false);
       }
     };

     return (
       <div className="min-h-screen flex items-center justify-center bg-gray-100">
         <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
           <h1 className="text-2xl font-bold mb-6 text-center">Journal Login</h1>
           <form onSubmit={handleSubmit} className="space-y-4">
             <div>
               <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                 Password
               </label>
               <input
                 id="password"
                 type="password"
                 value={password}
                 onChange={(e) => setPassword(e.target.value)}
                 className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                 required
               />
             </div>
             {error && <p className="text-red-500 text-sm">{error}</p>}
             <button
               type="submit"
               disabled={loading}
               className="w-full py-2 px-4 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:bg-indigo-400"
             >
               {loading ? 'Logging in...' : 'Login'}
             </button>
           </form>
         </div>
       </div>
     );
   }