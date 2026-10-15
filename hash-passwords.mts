// Usage: node hash-passwords.mts <adminPin> <viewerPin>
// Prints ADMIN_PASSWORD_HASH / VIEWER_PASSWORD_HASH for .env and for the Vercel dashboard.
import bcrypt from 'bcryptjs';

const [adminPassword, viewerPassword] = process.argv.slice(2);

if (!adminPassword || !viewerPassword || adminPassword === viewerPassword) {
  console.error('Usage: node hash-passwords.mts <adminPin> <viewerPin>  (the two PINs must differ)');
  process.exit(1);
}

const saltRounds = 10;
const hashes = {
  ADMIN_PASSWORD_HASH: await bcrypt.hash(adminPassword, saltRounds),
  VIEWER_PASSWORD_HASH: await bcrypt.hash(viewerPassword, saltRounds),
};

// Next's .env loader expands `$name`, which mangles bcrypt hashes unless every `$` is escaped.
console.log('# .env (escaped):');
for (const [k, v] of Object.entries(hashes)) console.log(`${k}="${v.replaceAll('$', '\\$')}"`);
console.log('\n# Vercel dashboard (raw):');
for (const [k, v] of Object.entries(hashes)) console.log(`${k}=${v}`);
