CREATE TABLE IF NOT EXISTS site_status (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL DEFAULT 'Updating to Festinger 2.0',
  try_items JSONB NOT NULL DEFAULT '["Checking back at a later time", "Verifying your access privileges"]'::jsonb,
  contact_label VARCHAR(255) NOT NULL DEFAULT 'Contacting the system administrator',
  contact_email VARCHAR(255) NOT NULL DEFAULT 'admin@example.com',
  error_code VARCHAR(128) NOT NULL DEFAULT 'ERR_WEBSITE_UNDER_CONSTRUCTION',
  is_maintenance BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO site_status (id, title, try_items, contact_label, contact_email, error_code, is_maintenance)
VALUES (
  1,
  'Updating to Festinger 2.0',
  '["Checking back at a later time", "Verifying your access privileges"]'::jsonb,
  'Contacting the system administrator',
  'admin@example.com',
  'ERR_WEBSITE_UNDER_CONSTRUCTION',
  TRUE
)
ON CONFLICT (id) DO NOTHING;
