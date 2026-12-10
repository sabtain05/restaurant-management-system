RMS PREMIUM DESIGN UPDATE — INSTALLATION

This package updates the existing RMS interface while retaining the existing React, Express and PostgreSQL project structure.

WHAT CHANGED
- Refreshed login and portal selection experience.
- Premium evergreen/ivory/copper design system and responsive shared portal layout.
- Customer dashboard hero and redesigned menu discovery experience.
- Customer menu cards now display food photography, category filters, search and price.
- Customer menu uses the database image_url when present, with a food-photo fallback.
- Admin Menu Management now accepts an optional Food Image URL.
- Optional sample_menu_catalog.sql adds 18 sample menu items and categories. It does not delete or overwrite existing menu items and can be run more than once.
- Existing API endpoints, authentication and order placement flow have been retained.

IMPORTANT FILES
- backend/.env.example is a template only. Your real backend/.env is intentionally NOT included for security.
- Keep a backup of your current project and keep your original backend/.env private.

INSTALL ON WINDOWS
1. Extract this ZIP to a new folder, for example:
   C:\Users\DELL\Documents\Restaurant-Management-System-Modern
2. Copy your original backend\.env into the extracted backend folder. Do not share it.
3. Open two PowerShell terminals.
4. Backend terminal:
   cd C:\Users\DELL\Documents\Restaurant-Management-System-Modern\backend
   npm install
   npm run dev
5. Frontend terminal:
   cd C:\Users\DELL\Documents\Restaurant-Management-System-Modern\frontend
   npm install
   npm run dev
6. Open the Vite URL shown in the frontend terminal (normally http://localhost:5173).

OPTIONAL: ADD THE SAMPLE FOOD MENU
Only do this if you want the 18 example dishes inserted into your existing database.
Run from PowerShell (adjust the PostgreSQL username if yours differs):
   psql -h localhost -p 5432 -U postgres -d restaurant_management_system -f "C:\path\to\backend\database\sample_menu_catalog.sql"
The SQL is additive: it creates missing category names and inserts sample dishes only when a dish with that name does not already exist. Review sample prices and edit them for your restaurant before real use.

FOOD PHOTOGRAPHY
Food photos are loaded from images.unsplash.com over the internet. A network connection is required for these remote images. You can replace image URLs in Admin > Menu Management or directly in the database image_url field.

BUILD CHECK
The TypeScript project check completed successfully in the preparation environment. The Vite production build could not be completed there because the uploaded node_modules archive lacked the platform-specific Rolldown native binding. Run npm install on your Windows machine to install the correct Windows dependencies before building.

This is a development project package, not a production deployment. Before public deployment, use secure production secrets, HTTPS, backups, and review all sample menu prices and content.
