RMS EMPLOYEE PORTAL - INSTALLATION

This update adds the six Employee Portal sections:
1. Dashboard
2. My Profile (view and update name/phone)
3. Attendance (check-in/check-out and history)
4. My Shifts (scheduled shifts and HR-assigned regular shift)
5. Order Management (claim available orders and update assigned order status)
6. Leave Requests (submit requests and view approval status)

INSTALL
1. Stop both running terminals (Ctrl+C).
2. Extract this ZIP into:
   C:\Users\DELL\Documents\Restaurant-Management-System
   Allow the files to overwrite when Windows asks. Existing unrelated files and your backend .env are not included or replaced.
3. Apply the database migration ONE TIME in PowerShell:
   psql -h localhost -p 5432 -U postgres -d restaurant_management_system -f "C:\Users\DELL\Documents\Restaurant-Management-System\backend\database\employee_portal_migration.sql"
   Enter your PostgreSQL password if requested.
4. Start backend in Terminal 1:
   cd C:\Users\DELL\Documents\Restaurant-Management-System\backend
   npm run dev
5. Start frontend in Terminal 2:
   cd C:\Users\DELL\Documents\Restaurant-Management-System\frontend
   npm run dev
6. Open http://localhost:5173 and sign in through the Employee Portal.

IMPORTANT
- Do not delete or replace your existing backend .env file.
- The migration adds the missing leave_requests and employee_shifts tables, employee shift field, order assignment field, and employee account/profile links.
- If an employee login does not have an employee record and there is no matching email record, ask HR to create/link the employee record using the same email as the login account.
- Orders appear in Available Orders only when they are unassigned and pending/confirmed. An employee must claim an order before changing its status.
- HR can update employee regular shifts and approve/reject leave requests using the existing HR modules.

VALIDATION
- Frontend TypeScript project check completed successfully (tsc -b).
- Backend JavaScript syntax checks completed successfully (node --check).
- A full Vite production build could not be verified in this Linux workspace because the uploaded Windows node_modules package does not contain the Linux Rolldown native binary. Run npm run build on your Windows machine if you want the production build check; your local Windows dependencies should supply the correct binary.
