-- DEVELOPMENT ONLY. Never load into a database reachable by other people:
-- the password demo123 is public in this repository.
-- Loaded by database/seed-demo-users.sh when SEED_DEMO_USERS=true.

-- ============================================
-- DEMO USERS (for testing)
-- ============================================

-- Password: demo123 (bcrypt hash)
INSERT INTO users (email, password_hash, first_name, last_name, phone) VALUES
('demo@example.com', '$2a$10$g9Tozm/HRJxdsXldYGsUoeskjHDQtWhA/4j/wm/rZ2vCUeGQZwj5.', 'Demo', 'User', '+387 62 123 456')
ON CONFLICT (email) DO NOTHING;

-- Demo Salon Account
INSERT INTO salon_accounts (salon_name, email, password_hash, phone, city, country, subscription_tier) VALUES
('Frizerski Salon Premium', 'salon@example.com', '$2a$10$g9Tozm/HRJxdsXldYGsUoeskjHDQtWhA/4j/wm/rZ2vCUeGQZwj5.', '+387 33 123 456', 'Sarajevo', 'Bosnia and Herzegovina', 'premium')
ON CONFLICT (email) DO NOTHING;
