/*
# Add receipt confirmation and username login

## Changes

### distributions table
- `received_by_name` (text, nullable) — name of the salon manager who confirmed receipt
- `received_at` (timestamptz, nullable) — when the receipt was confirmed
- `received` (boolean, default false) — whether the salon confirmed receipt

### profiles table
- `login` (text, nullable, unique) — simple username for salon managers (e.g. "montplaisir")

### auth.users
- We use email-based auth but generate a fake email from the login: <login>@salon.lissapp
  This lets us use Supabase Auth while giving the user a simple username login experience.
*/
ALTER TABLE distributions ADD COLUMN IF NOT EXISTS received boolean NOT NULL DEFAULT false;
ALTER TABLE distributions ADD COLUMN IF NOT EXISTS received_by_name text;
ALTER TABLE distributions ADD COLUMN IF NOT EXISTS received_at timestamptz;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS login text;
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_login ON profiles(login) WHERE login IS NOT NULL;
