# My Journal 📔

A modern, secure personal journal application built with Next.js, TypeScript, Prisma, and PostgreSQL. Create and manage private journal entries with role-based access control, allowing you to share selected entries with trusted viewers.

## ✨ Features

- **📝 Journal Entries**: Create, read, update, and delete personal journal entries
- **🔒 Role-Based Authentication**: Two-tier access system (Admin & Viewer roles)
- **👁️ Privacy Controls**: Mark entries as private or shared
- **🔍 Search Functionality**: Quickly find entries with built-in search
- **🎨 Modern UI**: Clean, responsive interface built with Tailwind CSS
- **🔐 Secure**: Password hashing with bcryptjs, cookie-based session management
- **📱 Responsive**: Works seamlessly on desktop and mobile devices

## 🚀 Tech Stack

- **Framework**: [Next.js 15](https://nextjs.org/) with App Router
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Database**: [PostgreSQL](https://www.postgresql.org/)
- **ORM**: [Prisma](https://www.prisma.io/)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **Authentication**: Cookie-based sessions with bcryptjs
- **Runtime**: [Node.js](https://nodejs.org/)

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher) - [Download](https://nodejs.org/)
- **npm** or **yarn** or **pnpm** (package manager)
- **PostgreSQL** (v12 or higher) - [Download](https://www.postgresql.org/download/)
- **Git** - [Download](https://git-scm.com/)

## 🛠️ Local Setup

### 1. Clone the Repository

```bash
git clone https://github.com/CodeRafay/my-journal.git
cd my-journal
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 3. Database Setup

#### Create PostgreSQL Database

```bash
# Login to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE journal_db;

# Exit psql
\q
```

### 4. Environment Configuration

Create a `.env` file in the root directory by copying the example:

```bash
cp .env.example .env
```

Update the `.env` file with your configuration:

```env
# Database Configuration
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/journal_db"

# Authentication Configuration (will be generated in next step)
ADMIN_PASSWORD_HASH="your_admin_password_hash"
VIEWER_PASSWORD_HASH="your_viewer_password_hash"
```

### 5. Generate Password Hashes

Edit `hash-passwords.ts` with your desired passwords:

```typescript
const adminPassword = 'your-admin-password';
const viewerPassword = 'your-viewer-password';
```

**⚠️ SECURITY WARNING**: The hash-passwords.ts file may contain default passwords. These MUST be changed before deploying to production. Never use default or simple passwords for your application.

Generate the hashes:

```bash
npx ts-node hash-passwords.ts
```

Copy the generated hashes and paste them into your `.env` file:

```env
ADMIN_PASSWORD_HASH="$2a$10$..."
VIEWER_PASSWORD_HASH="$2a$10$..."
```

**⚠️ Security Note**: Never commit your `.env` file or actual passwords to version control!

### 6. Initialize Database

Run Prisma migrations to set up the database schema:

```bash
npx prisma generate
npx prisma migrate dev --name init
```

### 7. Start Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🎯 Usage

### Access Roles

#### Admin Role
- Full access to all features
- Create, edit, and delete journal entries
- Toggle entry visibility (private/shared)
- View all entries

#### Viewer Role
- Read-only access
- View only entries marked as "shared"
- Cannot create or modify entries

### Login

1. Navigate to `/login`
2. Enter your password (admin or viewer)
3. You'll be redirected to your respective dashboard

## 📁 Project Structure

```
my-journal/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── migrations/            # Database migrations
├── src/
│   ├── app/
│   │   ├── admin/            # Admin dashboard pages
│   │   ├── viewer/           # Viewer dashboard pages
│   │   ├── login/            # Login page
│   │   ├── api/              # API routes
│   │   │   ├── login/        # Authentication endpoint
│   │   │   ├── logout/       # Logout endpoint
│   │   │   └── entries/      # Journal entries CRUD
│   │   ├── layout.tsx        # Root layout
│   │   └── page.tsx          # Home page
│   ├── components/           # React components
│   │   ├── EntryCard.tsx    # Entry display component
│   │   ├── EntryForm.tsx    # Entry creation/edit form
│   │   └── SearchBar.tsx    # Search functionality
│   ├── lib/
│   │   ├── auth.ts          # Client-side auth functions
│   │   ├── auth-server.ts   # Server-side auth functions
│   │   └── prisma.ts        # Prisma client setup
│   └── middleware.ts        # Route protection middleware
├── hash-passwords.ts        # Password hashing utility
├── .env.example            # Environment variables template
├── next.config.ts          # Next.js configuration
├── tailwind.config.js      # Tailwind CSS configuration
├── tsconfig.json           # TypeScript configuration
└── package.json            # Project dependencies
```

## 🚀 Deployment

### Deploy on Vercel (Recommended)

[Vercel](https://vercel.com) is the easiest way to deploy Next.js applications.

#### Prerequisites
- A Vercel account ([Sign up](https://vercel.com/signup))
- A PostgreSQL database (use [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres) or [Supabase](https://supabase.com/))

#### Steps

1. **Push your code to GitHub**

```bash
git add .
git commit -m "Ready for deployment"
git push origin main
```

2. **Import Project to Vercel**
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "Add New" → "Project"
   - Import your GitHub repository

3. **Configure Environment Variables**

In Vercel's project settings, add:

```
DATABASE_URL=postgresql://user:password@host:5432/database
ADMIN_PASSWORD_HASH=your_generated_hash
VIEWER_PASSWORD_HASH=your_generated_hash
```

4. **Deploy**
   - Click "Deploy"
   - Vercel will automatically build and deploy your application

5. **Run Database Migrations**

After deployment, run migrations using Vercel CLI:

```bash
npm i -g vercel
vercel env pull .env.local
npx prisma migrate deploy
```

### Alternative Deployment Options

#### Deploy on Railway
1. Create account at [Railway.app](https://railway.app/)
2. Create new project from GitHub repository
3. Add PostgreSQL service
4. Configure environment variables
5. Deploy

#### Deploy on Render
1. Create account at [Render.com](https://render.com/)
2. Create new Web Service from GitHub repository
3. Add PostgreSQL database
4. Configure environment variables
5. Deploy

#### Deploy with Docker

```dockerfile
# Create Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npx prisma generate
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

Build and run:

```bash
docker build -t my-journal .
docker run -p 3000:3000 --env-file .env my-journal
```

## 🤝 Contributing

We welcome contributions! Here's how you can help:

### Getting Started

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Make your changes**
4. **Commit your changes**
   ```bash
   git commit -m "Add some amazing feature"
   ```
5. **Push to your branch**
   ```bash
   git push origin feature/amazing-feature
   ```
6. **Open a Pull Request**

### Contribution Guidelines

- Follow the existing code style
- Write clear, descriptive commit messages
- Add comments for complex logic
- Test your changes thoroughly
- Update documentation as needed
- Ensure all tests pass before submitting PR

### Code Style

- Use TypeScript for type safety
- Follow React best practices
- Use functional components with hooks
- Keep components small and focused
- Use meaningful variable and function names
- Add proper error handling

### Running Linter

The project uses ESLint with Next.js configuration for code quality:

```bash
npm run lint
```

**Common linting issues:**
- Unused variables: Remove or prefix with underscore (e.g., `_unused`)
- Missing dependencies in useEffect: Add to dependency array
- Missing alt text on images: Add descriptive alt attributes

To automatically fix some issues:
```bash
npm run lint -- --fix
```

## 💡 Future Features & Ideas

Here are some ideas for extending the application:

### Core Features
- [ ] **Rich Text Editor**: Add markdown or WYSIWYG editor for entries
- [ ] **File Attachments**: Upload and attach images, PDFs, etc.
- [ ] **Tags/Categories**: Organize entries with tags
- [ ] **Export Functionality**: Export entries to PDF/Markdown
- [ ] **Entry Templates**: Create reusable entry templates
- [ ] **Reminders**: Set reminders for journaling

### User Experience
- [ ] **Dark Mode**: Toggle between light and dark themes
- [ ] **Mobile App**: Build native mobile apps with React Native
- [ ] **Offline Support**: PWA with offline capabilities
- [ ] **Multi-language Support**: Internationalization (i18n)
- [ ] **Custom Themes**: User-customizable color schemes
- [ ] **Voice-to-Text**: Dictate entries using speech recognition

### Advanced Features
- [ ] **Full-Text Search**: Enhanced search with filters
- [ ] **Entry Versioning**: Track changes to entries over time
- [ ] **Backup & Restore**: Automated backups to cloud storage
- [ ] **Data Analytics**: Insights on writing habits, word counts, etc.
- [ ] **Mood Tracking**: Track mood with each entry
- [ ] **Calendar View**: Visual calendar of entries
- [ ] **Collaboration**: Share and collaborate on specific entries
- [ ] **API Access**: RESTful API for third-party integrations

### Security Enhancements
- [ ] **Two-Factor Authentication (2FA)**: Add extra security layer
- [ ] **OAuth Integration**: Login with Google, GitHub, etc.
- [ ] **Encryption**: End-to-end encryption for entries
- [ ] **Activity Log**: Track login attempts and changes
- [ ] **Session Management**: Better session controls and timeout

### DevOps
- [ ] **Automated Testing**: Unit, integration, and E2E tests
- [ ] **CI/CD Pipeline**: Automated testing and deployment
- [ ] **Performance Monitoring**: Add monitoring tools
- [ ] **Error Tracking**: Integrate Sentry or similar
- [ ] **Database Backups**: Automated backup strategy

## 🐛 Troubleshooting

### Common Issues

#### Database Connection Error

**Problem**: `Can't reach database server at localhost:5432`

**Solution**:
- Ensure PostgreSQL is running: `sudo service postgresql start`
- Verify DATABASE_URL in `.env` is correct
- Check PostgreSQL is listening on port 5432

#### Prisma Client Error

**Problem**: `@prisma/client did not initialize yet`

**Solution**:
```bash
npx prisma generate
```

#### Password Hash Not Working

**Problem**: Login fails even with correct password

**Solution**:
- Regenerate password hashes using `hash-passwords.ts`
- Ensure hashes are correctly copied to `.env`
- Restart the development server

#### Port Already in Use

**Problem**: `Port 3000 is already in use`

**Solution**:
```bash
# Kill process on port 3000
npx kill-port 3000

# Or use different port
npm run dev -- -p 3001
```

#### Migration Errors

**Problem**: Prisma migration fails

**Solution**:
```bash
# Reset database (⚠️ deletes all data)
npx prisma migrate reset

# Or manually fix migrations
npx prisma migrate resolve --rolled-back "migration_name"
```

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🙋 Support

If you have questions or need help:

- Open an issue on [GitHub Issues](https://github.com/CodeRafay/my-journal/issues)
- Check existing issues for solutions
- Review the troubleshooting section above

## 👤 Author

**CodeRafay**
- GitHub: [@CodeRafay](https://github.com/CodeRafay)

## 🌟 Show Your Support

Give a ⭐️ if this project helped you!

---

**Happy Journaling! 📝**
