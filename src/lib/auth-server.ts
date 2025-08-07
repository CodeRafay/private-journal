import { cookies } from 'next/headers';

     export async function getSessionRole() {
       const cookieStore = await cookies();
       const sessionRole = cookieStore.get('session_role')?.value;
       return sessionRole || null;
     }