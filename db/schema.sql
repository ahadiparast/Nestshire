CREATE TABLE IF NOT EXISTS contact_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  service_needed TEXT,
  preferred_start_timing TEXT,
  city_area TEXT,
  message TEXT NOT NULL,
  consent_to_contact INTEGER NOT NULL,
  user_agent TEXT,
  referer TEXT,
  status TEXT NOT NULL DEFAULT 'new'
);
