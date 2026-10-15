// Usage: node hash-passwords.mts <adminPin> <viewerPin>
// Paste the printed hashes into .env as ADMIN_PASSWORD_HASH / VIEWER_PASSWORD_HASH.
import bcrypt from 'bcryptjs';

const [adminPassword, viewerPassword] = process.argv.slice(2);

if (!adminPassword || !viewerPassword || adminPassword === viewerPassword) {
  console.error('Usage: node hash-passwords.mts <adminPin> <viewerPin>  (the two PINs must differ)');
  process.exit(1);
}

const saltRounds = 10;
console.log('ADMIN_PASSWORD_HASH=' + (await bcrypt.hash(adminPassword, saltRounds)));
console.log('VIEWER_PASSWORD_HASH=' + (await bcrypt.hash(viewerPassword, saltRounds)));
