'use client';

   import Link from 'next/link';

   export default function UnauthorizedPage() {
     return (
       <div className="min-h-screen flex items-center justify-center bg-gray-100">
         <div className="bg-white p-8 rounded-lg shadow-lg text-center">
           <h1 className="text-2xl font-bold mb-4 text-red-600">Unauthorized Access</h1>
           <p className="text-gray-600 mb-6">You do not have permission to access this page.</p>
           <Link href="/login" className="text-indigo-600 hover:underline">
             Return to Login
           </Link>
         </div>
       </div>
     );
   }