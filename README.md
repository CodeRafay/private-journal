# Raazdaan — Private Journal (`private-journal`) 📔

**Raazdaan is an open-source, self-hosted private journal app with PIN keypad login.** You write entries that stay private and choose which ones to share with a read-only viewer who has a separate PIN. It is built with Next.js, TypeScript, Prisma and PostgreSQL, and deploys for free on Vercel with a Neon Postgres database.

> **About the name:** *Raazdaan* (راز دان) is Urdu for "keeper of secrets", which is what a journal is.

## ✨ Features

- **📝 Journal Entries**: Create, read, update, and delete personal journal entries
- **🔒 Role-Based Authentication**: Two-tier access system (Admin & Viewer roles)
- **👁️ Privacy Controls**: Mark entries as private or shared
- **🔍 Search Functionality**: Quickly find entries with built-in search
- **🎨 Modern UI**: Clean, responsive interface built with Tailwind CSS
- **🗂️ Categories**: Organize entries into categories, each with its own icon, title style (custom title, auto-numbered "Entry #N", or both), date display, and optional edit/delete locks for append-only diaries
- **✍️ Read & Write in Place**: Click an entry to read it and edit it right there; changes save automatically
- **🎨 Three Themes**: *Ink* (dark: sidebar, list, page), *Paper* (aged paper with notebook tabs and a book layout) and *Parchment* (the Paper layout as a torn, burnt-edged book); the layout changes with the theme
- **🔤 Fonts**: Geist, Newsreader, Literata or JetBrains Mono for the whole app, or a soft handwriting font (Patrick Hand, Kalam, Caveat) for your entries; theme and font are remembered per device
- **🗓️ Backdating**: Set an entry's date when writing about an earlier day
- **📤 Markdown Export**: Download the whole journal as a single Markdown file (also a simple backup)
- **📱 Mobile Friendly**: List and entry each fill the screen on phones; paginated lists ("Load more")
- **🔢 PIN Keypad Login**: Numeric keypad that also accepts typing, with a show/hide PIN toggle and a Lock button
- **🔐 Secure**: bcrypt-hashed PINs, HMAC-signed 1-hour sliding session, auto-lock after 15 minutes idle, login lockout after repeated failed attempts

## 🚀 Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) with App Router
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Database**: [PostgreSQL](https://www.postgresql.org/)
- **ORM**: [Prisma](https://www.prisma.io/)
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **Authentication**: bcrypt-hashed PINs + HMAC-signed session cookie (Web Crypto)
- **Runtime**: [Node.js](https://nodejs.org/)

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v22.18 or higher; needed to run the `.mts` hash script and tests directly) - [Download](https://nodejs.org/)
- **npm**
- **PostgreSQL** — local (v12+) or a free [Neon](https://neon.tech/) database
- **Git** - [Download](https://git-scm.com/)

## 🛠️ Local Setup

### 1. Clone the Repository

```bash
git clone https://github.com/CodeRafay/private-journal.git
cd private-journal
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

# Signs the session cookie
SESSION_SECRET="your_random_secret"
```

Generate `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Changing `SESSION_SECRET` logs everyone out.

### 5. Generate PIN Hashes

Pass your admin PIN and viewer PIN (they must differ):

```bash
node hash-passwords.mts <adminPin> <viewerPin>
```

Copy the **escaped** lines into your `.env`:

```env
ADMIN_PASSWORD_HASH="\$2b\$10\$..."
VIEWER_PASSWORD_HASH="\$2b\$10\$..."
```

Every `$` must be escaped as `\$`. Otherwise Next.js treats `$2b`, `$10`, … as variable references and the hash breaks, so login fails even with the correct PIN. The script also prints raw (unescaped) lines; those are for the Vercel dashboard.

**⚠️ Security Note**: Never commit your `.env` file or actual PINs to version control. Use PINs of at least 6 digits; after 5 wrong attempts an IP is locked out for 15 minutes.

### 6. Initialize Database

`npm install` already generates the Prisma client. Apply the migrations:

```bash
npx prisma migrate deploy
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
2. Enter your PIN (admin or viewer) on the keypad
3. You'll be redirected to your respective dashboard

## 📁 Project Structure

```
private-journal/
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
│   │   │   ├── entries/      # Journal entries CRUD
│   │   │   └── categories/   # Categories CRUD
│   │   ├── globals.css       # Tailwind v4 theme tokens (@theme)
│   │   ├── layout.tsx        # Root layout
│   │   └── page.tsx          # Home page
│   ├── components/           # React components
│   │   ├── Journal.tsx      # The journal screen (both roles, both theme layouts)
│   │   ├── EntryList.tsx    # Entry list
│   │   ├── EntryPane.tsx    # Read/write entry view with autosave
│   │   ├── CategorySidebar.tsx # Ink: category sidebar
│   │   ├── CategoryTabs.tsx # Paper: notebook category tabs
│   │   ├── CategoryForm.tsx # Category settings
│   │   ├── AppearanceMenu.tsx # Theme and font picker
│   │   ├── Keypad.tsx       # PIN keypad
│   │   └── SearchBar.tsx    # Search functionality
│   ├── lib/
│   │   ├── auth.ts          # Client-side login/logout calls
│   │   ├── session.ts       # Signed session cookie (sign/verify)
│   │   └── prisma.ts        # Prisma client setup
│   └── proxy.ts             # Route protection (Next.js proxy)
├── hash-passwords.mts       # PIN hashing utility
├── .env.example            # Environment variables template
├── next.config.ts          # Next.js configuration
├── tsconfig.json           # TypeScript configuration
└── package.json            # Project dependencies
```

## 🚀 Deployment

### Deploy on Vercel + Neon (free)

The app runs on [Vercel](https://vercel.com)'s free Hobby plan (non-commercial use) with a free [Neon](https://neon.tech/) Postgres database. Check both providers' current free-tier limits when you sign up.

#### 1. Create the database
Create a Neon project and copy its **pooled** connection string. You don't need to run migrations yourself: every Vercel deploy applies pending ones (see step 3).

#### 2. Import the project into Vercel
- In the [Vercel Dashboard](https://vercel.com/dashboard), click "Add New" → "Project" and import the GitHub repository.
- Add these environment variables:

```
DATABASE_URL=<neon pooled url>
ADMIN_PASSWORD_HASH=<from hash-passwords.mts>
VIEWER_PASSWORD_HASH=<from hash-passwords.mts>
SESSION_SECRET=<random 64-char hex>
```

Use the **raw** hash lines here (no quotes, no `\` escapes).

**Region:** `vercel.json` runs the server functions in `sin1` (Singapore), next to a Neon database in `ap-southeast-1`. If your database is elsewhere, change `regions` to the [Vercel region](https://vercel.com/docs/edge-network/regions) closest to it. Every database query crosses that distance, so a mismatch makes the app take seconds instead of milliseconds. `GET /api/health` reports the database latency (`dbMs`) so you can check.

#### 3. Deploy
Click "Deploy". The build runs `npm install`, whose `postinstall` step generates the Prisma client. Vercel then runs the `vercel-build` script, `prisma migrate deploy && next build`, so new database migrations are applied before the new code goes live. A local `npm run build` never touches the database.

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
FROM node:22-alpine
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

Build and run:

```bash
docker build -t private-journal .
docker run -p 3000:3000 --env-file .env private-journal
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
- [x] **Categories**: Organize entries into categories
- [ ] **Tags**: Organize entries with tags
- [x] **Export Functionality**: Export entries to Markdown
- [ ] **PDF Export**: Export entries to PDF
- [ ] **Entry Templates**: Create reusable entry templates
- [ ] **Reminders**: Set reminders for journaling

### User Experience
- [x] **Dark Theme**: Dark UI by default
- [x] **Theme Toggle**: Ink (dark) and Paper (light) themes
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
- Regenerate the hashes with `node hash-passwords.mts <adminPin> <viewerPin>`
- If you got "Too many attempts", wait 15 minutes, or delete your IP's row from the `LoginAttempt` table
- Ensure hashes in `.env` have every `$` escaped as `\$`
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

- Open an issue on [GitHub Issues](https://github.com/CodeRafay/private-journal/issues)
- Check existing issues for solutions
- Review the troubleshooting section above

## 👤 Author

**CodeRafay**
- GitHub: [@CodeRafay](https://github.com/CodeRafay)

## 🌟 Show Your Support

Give a ⭐️ if this project helped you!

---

**Happy Journaling! 📝**
