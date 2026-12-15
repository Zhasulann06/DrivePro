CREATE TABLE IF NOT EXISTS users (
 id serial PRIMARY KEY, name text NOT NULL, email text UNIQUE NOT NULL,
 password_hash text NOT NULL, role text NOT NULL CHECK(role IN ('admin','mechanic','customer'))
);
CREATE TABLE IF NOT EXISTS sessions (
 token text PRIMARY KEY, user_id int REFERENCES users, expires timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS bookings (
 id serial PRIMARY KEY, customer int REFERENCES users NOT NULL, slot timestamp NOT NULL UNIQUE,
 vehicle text NOT NULL, issue text NOT NULL
);
CREATE TABLE IF NOT EXISTS repairs (
 id serial PRIMARY KEY, customer int REFERENCES users NOT NULL, booking int UNIQUE REFERENCES bookings,
 vehicle text NOT NULL, issue text NOT NULL,
 stage text NOT NULL DEFAULT 'received' CHECK(stage IN ('received','diagnosing','waiting','approved','rejected','repair','ready','closed')),
 created timestamptz DEFAULT now(), updated timestamptz DEFAULT now(), calls int DEFAULT 0
);
CREATE TABLE IF NOT EXISTS quotes (
 id serial PRIMARY KEY, repair int REFERENCES repairs NOT NULL,
 description text NOT NULL, cost int NOT NULL CHECK(cost>0),
 issued timestamptz DEFAULT now(), expiry timestamptz DEFAULT now()+interval '7 days',
 result text DEFAULT 'pending' CHECK(result IN ('pending','approved','rejected','replaced')),
 decided timestamptz, decided_by int REFERENCES users
);
CREATE UNIQUE INDEX IF NOT EXISTS pending_quote ON quotes(repair) WHERE result='pending';
CREATE TABLE IF NOT EXISTS events (
 id serial PRIMARY KEY, repair int REFERENCES repairs, actor int REFERENCES users,
 stage text NOT NULL, at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS observations (
 customer int PRIMARY KEY REFERENCES users, independent boolean NOT NULL, recorded timestamptz DEFAULT now()
);
