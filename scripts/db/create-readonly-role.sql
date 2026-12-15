-- Read-only login for PATH analysis.
-- Idempotent. Safe to run again: it updates the password and re-applies grants.
--
-- Connect as the Flexible Server admin (pimsyadmin) to database pimsy.
-- Pass the password as a psql variable. Do not put a password in this file.
--
--   psql "host=<fqdn> port=5432 dbname=pimsy user=pimsyadmin sslmode=require" \
--     -v ro_password="$PATH_RO_PASSWORD" \
--     -f scripts/db/create-readonly-role.sql
--
-- The role is path_readonly. It can CONNECT and SELECT. It cannot insert,
-- update, delete, truncate, or create objects. default_transaction_read_only
-- is on for the role.

\set ON_ERROR_STOP on

\if :{?ro_password}
\else
\echo 'ERROR: missing psql variable ro_password. Example: psql ... -v ro_password=... -f scripts/db/create-readonly-role.sql'
\quit 1
\endif

DO $$
BEGIN
  IF current_database() <> 'pimsy' THEN
    RAISE EXCEPTION 'Connect to database pimsy before running this script (current database is %).', current_database();
  END IF;
END
$$;

-- Reject a short password without echoing it. %L quotes the variable.
SELECT format($fmt$
DO $do$
BEGIN
  IF length(%L) < 16 THEN
    RAISE EXCEPTION 'ro_password must be at least 16 characters';
  END IF;
END
$do$;
$fmt$, :'ro_password')
\gexec

SELECT CASE
  WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'path_readonly')
  THEN format('ALTER ROLE path_readonly WITH LOGIN PASSWORD %L', :'ro_password')
  ELSE format('CREATE ROLE path_readonly WITH LOGIN PASSWORD %L', :'ro_password')
END
\gexec

ALTER ROLE path_readonly SET default_transaction_read_only = on;

REVOKE ALL ON DATABASE pimsy FROM path_readonly;
GRANT CONNECT ON DATABASE pimsy TO path_readonly;

REVOKE CREATE ON SCHEMA public FROM path_readonly;
GRANT USAGE ON SCHEMA public TO path_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO path_readonly;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO path_readonly;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA public FROM path_readonly;
REVOKE USAGE, UPDATE ON ALL SEQUENCES IN SCHEMA public FROM path_readonly;

-- Future tables and sequences created by this admin (the migration role).
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO path_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON SEQUENCES TO path_readonly;

-- Other non-system schemas, if any. public is required; a schema the admin
-- cannot grant on is skipped so an Azure internal schema cannot fail the run.
DO $$
DECLARE
  schema_name text;
BEGIN
  FOR schema_name IN
    SELECT nspname
    FROM pg_namespace
    WHERE nspname NOT IN ('public', 'information_schema')
      AND nspname NOT LIKE 'pg\_%'
  LOOP
    BEGIN
      EXECUTE format('REVOKE CREATE ON SCHEMA %I FROM path_readonly', schema_name);
      EXECUTE format('GRANT USAGE ON SCHEMA %I TO path_readonly', schema_name);
      EXECUTE format('GRANT SELECT ON ALL TABLES IN SCHEMA %I TO path_readonly', schema_name);
      EXECUTE format('GRANT SELECT ON ALL SEQUENCES IN SCHEMA %I TO path_readonly', schema_name);
      EXECUTE format(
        'REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA %I FROM path_readonly',
        schema_name
      );
      EXECUTE format('REVOKE USAGE, UPDATE ON ALL SEQUENCES IN SCHEMA %I FROM path_readonly', schema_name);
      EXECUTE format(
        'ALTER DEFAULT PRIVILEGES IN SCHEMA %I GRANT SELECT ON TABLES TO path_readonly',
        schema_name
      );
      EXECUTE format(
        'ALTER DEFAULT PRIVILEGES IN SCHEMA %I GRANT SELECT ON SEQUENCES TO path_readonly',
        schema_name
      );
    EXCEPTION
      WHEN insufficient_privilege THEN
        RAISE NOTICE 'skipped schema % (insufficient privilege)', schema_name;
    END;
  END LOOP;
END
$$;

COMMENT ON ROLE path_readonly IS 'PATH read-only analysis login. SELECT only.';
