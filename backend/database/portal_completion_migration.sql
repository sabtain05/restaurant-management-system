-- Run once against restaurant_management_system.
-- This migration is safe to run more than once.
ALTER TABLE employees ADD COLUMN IF NOT EXISTS shift VARCHAR(80);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS assigned_employee_id BIGINT
  REFERENCES employees(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS leave_requests (
  id BIGSERIAL PRIMARY KEY,
  employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  leave_type VARCHAR(40) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS employee_shifts (
  id BIGSERIAL PRIMARY KEY,
  employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  shift_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The application uses five portal roles. Keep manager for compatibility
-- with any older records, but it is not offered as a login portal.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('admin','employee','hr','finance','customer','manager'));

CREATE INDEX IF NOT EXISTS idx_leave_requests_employee
  ON leave_requests(employee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_employee_shifts_employee_date
  ON employee_shifts(employee_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_employee
  ON orders(assigned_employee_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_created_by
  ON orders(created_by, created_at DESC);
