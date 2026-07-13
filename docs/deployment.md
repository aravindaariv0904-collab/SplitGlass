# Deployment Guide

This guide covers deployment instructions for the SplitGlass client.

## Recommended Hosting Platform
The project is built on Vite and is recommended to be hosted on **Netlify** or **Vercel** with **Supabase** for database infrastructure.

---

## 1. Database & Supabase Setup
1. Create a project at [supabase.com](https://supabase.com/).
2. Run database initialization scripts (provided in `supabase_schema.sql`) in the SQL Editor.
3. Configure RLS permissions.

---

## 2. Deploying to Netlify
1. Build the application:
   ```bash
   npm run build
   ```
2. Configure build variables in Netlify site settings:
   - `VITE_SUPABASE_URL`: Your Supabase project URL.
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous API key.
3. Set netlify build configurations:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Click **Deploy**.
