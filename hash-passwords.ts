import * as bcrypt from 'bcryptjs';

const adminPassword = '32963327'; // Replace with your admin password
const viewerPassword = '10112004'; // Replace with your viewer password

async function generateHashedPasswords() {
  try {
    const saltRounds = 10;
    const hashedAdminPassword = await bcrypt.hash(adminPassword, saltRounds);
    const hashedViewerPassword = await bcrypt.hash(viewerPassword, saltRounds);
    console.log('Hashed Admin Password:', hashedAdminPassword);
    console.log('Hashed Viewer Password:', hashedViewerPassword);
  } catch (error) {
    console.error('Error:', error);
  }
}

generateHashedPasswords();