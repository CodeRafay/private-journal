export async function login(password: string) {
       const response = await fetch('/api/login', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ password }),
       });

       if (!response.ok) {
         throw new Error((await response.json()).error || 'Login failed');
       }

       return await response.json();
     }

     export async function logout() {
       const response = await fetch('/api/logout', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
       });

       if (!response.ok) {
         throw new Error('Logout failed');
       }
     }
