'use client';

     import { logout } from '@/lib/auth';
     import { useRouter } from 'next/navigation';

     export default function ViewerDashboard() {
       const router = useRouter();

       const handleLogout = async () => {
         try {
           await logout();
           router.push('/login');
         } catch (error) {
           console.error('Logout failed:', error);
         }
       };

       return (
         <div className="min-h-screen bg-gray-100 p-8">
           <div className="max-w-4xl mx-auto bg-white p-6 rounded-lg shadow-lg">
             <h1 className="text-3xl font-bold mb-4">Viewer Dashboard</h1>
             <p className="text-gray-600 mb-6">Welcome, Viewer! You can view shared journal entries here.</p>
             <button
               onClick={handleLogout}
               className="py-2 px-4 bg-red-600 text-white rounded-md hover:bg-red-700"
             >
               Logout
             </button>
           </div>
         </div>
       );
     }