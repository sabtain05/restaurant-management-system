-- Run this once against restaurant_management_system before using Employee Portal.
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

CREATE INDEX IF NOT EXISTS idx_leave_requests_employee
  ON leave_requests(employee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_employee_shifts_employee_date
  ON employee_shifts(employee_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_employee
  ON orders(assigned_employee_id, status);
