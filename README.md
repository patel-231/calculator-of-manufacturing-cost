# Valve Manufacturing Cost Calculator & Register

## Set up Supabase
1. Create a project, then run `supabase/schema.sql` once in the SQL Editor.
2. Under Authentication, add the owner user and turn off new sign-ups.

## Run locally
    cp .env.example .env.local   # add the project URL and anon key
    npm install
    npm test
    npm run dev

## Push to GitHub
Create an empty private repository, then:

    git init && git add . && git commit -m "Initial version"
    git branch -M main
    git remote add origin https://github.com/YOUR-NAME/valve-costing.git
    git push -u origin main

## Deploy on Vercel
Import the repository and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Not built yet
Reports module, settings page, charts, BOM revisions with effective dates, expense categories,
weight or volume transport allocation, manual overrides, Shadcn/UI and demo data.
Calculations run in the browser, not on the server. Add backups in Supabase as your plan allows.
