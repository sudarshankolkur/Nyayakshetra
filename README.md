# Legal Ease AI

You are a senior full-stack software architect and legal tech expert. Build a complete production-ready AI-powered Legal Case Analyzer web application for India. Project Goal: The system should help: 1. Lawyers to quickly analyze and understand case descriptions. 2. General public to understand their legal situation in simple language. Core Requirements: BACKEND: - Use Python Flask - Use PostgreSQL (production ready) - Use SQLAlchemy ORM - Implement JWT authentication - Use bcrypt for password hashing - Role-based access control (User, Lawyer, Admin) - Secure CORS handling - Use environment variables for secrets - Integrate OpenAI GPT API for intelligent case summarization - Add multilingual translation support (English, Kannada, Hindi) - Add PDF upload support for extracting case text - Store case history in database - Add lawyer analytics endpoint - Add proper error handling - Add logging system FRONTEND: - Use React.js (latest version) - Use Tailwind CSS for modern UI - Create:   - Login Page   - Register Page   - User Dashboard   - Case Analyzer Page   - Lawyer Dashboard   - Admin Panel - Add Voice Input using Web Speech API - Add PDF upload feature - Display:   - Simplified Case Summary   - Suggested IPC Sections   - Possible Punishments (informational only)   - Precautions to reduce legal risk   - Suggested Next Legal Actions - Add language selector (English / Kannada / Hindi) - Use Karnataka themed UI (Maroon and Gold colors) - DO NOT misuse official emblem (use safe theme styling) AI ANALYSIS LOGIC: When user submits case text: 1. Summarize in simple language 2. Identify relevant IPC sections 3. Explain those IPC sections 4. Mention possible punishments (informational only) 5. Suggest precautions 6. Suggest next legal actions 7. Add legal disclaimer IPC DATABASE: - Create structured JSON for IPC sections - Include:   section number   title   description   punishment   keywords - Explain where to legally obtain IPC data (India Code website / Bare Act) DATABASE SCHEMA: Users: - id - username - email - password_hash - role - created_at Cases: - id - user_id - original_text - ai_summary - created_at DEPLOYMENT: Provide: - Render deployment steps - AWS EC2 deployment steps - Environment variable setup - Gunicorn config - Nginx reverse proxy setup SECURITY: - Use HTTPS - Hash passwords - Protect all private routes - Add JWT expiration - Add rate limiting suggestion - Add legal disclaimer on UI Provide: - Complete backend code (all files) - Complete frontend code (all files) - requirements.txt - package.json - folder structure - sample IPC JSON structure - .env example - Deployment instructions The output should be structured clearly: 1. Project Architecture 2. Backend Code 3. Frontend Code 4. Database Schema 5. IPC JSON Example 6. Deployment Guide 7. Security Recommendations This must be production-level, clean, well-organized, and professional.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://bharat-legal-ease.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3fb00bd3-b555-4ccd-bdbf-2e881990e950).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
