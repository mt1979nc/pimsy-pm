# Read-only database login

PATH stores data in **Azure Database for PostgreSQL Flexible Server, major version 16**. The database name is **`pimsy`**. Connections require SSL (`sslmode=require`). The admin login in `azure/main.parameters.json` is `pimsyadmin`.

The server name is not committed. Bicep names it `pimsy-pg-<uniqueString of the resource group id>`. The host is:

```
<postgres server name>.postgres.database.azure.com
```

The live Web App is `pimsy-app` (`https://pimsy-app.azurewebsites.net`). Find the Postgres server in the same resource group: Azure Portal → that server → Overview → Server name. GitHub Actions secret `AZURE_POSTGRES_SERVER_NAME` is the same name, without the domain suffix. Do not copy `DATABASE_URL` into chat, a ticket, or git. If you open it to confirm the host, use only the hostname and the database name.

The Flexible Server firewall allows Azure services (`0.0.0.0`–`0.0.0.0` in `azure/main.bicep`). That does not allow a laptop or Cloud Shell. Add a rule for the client IP before connecting, and remove a one-time admin rule when you are done. The machine that will use `path_readonly` needs a rule that stays.

`scripts/db/create-readonly-role.sql` creates the login **`path_readonly`**. It is idempotent. It grants `CONNECT` on `pimsy`, `USAGE` on the schema, and `SELECT` on tables and sequences. It sets `default_transaction_read_only=on`. It does not grant insert, update, delete, truncate, or DDL. Future tables created by this same admin inherit `SELECT`. The password is the psql variable `:'ro_password'`. The script file has no password in it.

There is no GitHub Actions workflow that creates roles. `.github/workflows/deploy-azure.yml` opens a temporary firewall rule named `github-actions-runner-temp`, runs `npm run db:migrate` with the admin `DATABASE_URL`, then deletes that rule. Do not put this password in GitHub. Run the script once, as the admin.

## 1. Generate a password

On your machine, not in the repo:

```bash
openssl rand -base64 32
```

Store it in a password manager. If it contains `+`, `/`, or `=`, URL-encode those characters in a connection string (`+` is `%2B`, `/` is `%2F`, `=` is `%3D`).

## 2. Find the host

Portal → resource group that contains App Service `pimsy-app` → PostgreSQL flexible server → Overview. The server name looks like `pimsy-pg<letters and numbers>`. The host is `<server name>.postgres.database.azure.com`. Port **5432**. Database **`pimsy`**.

## 3. Allow your IP

Cloud Shell or a local shell, signed in as someone who can edit the firewall:

```bash
MY_IP="$(curl -s https://api.ipify.org)"
az postgres flexible-server firewall-rule create \
  --resource-group <resource-group> \
  --name <postgres server name> \
  --rule-name path-readonly-client \
  --start-ip-address "$MY_IP" \
  --end-ip-address "$MY_IP"
```

Run `curl` in the same place you will run `psql`. Cloud Shell's IP is not your laptop's IP. For a lasting client, use that client's IP. Skip this only when the client is already covered by an existing rule.

The portal Query editor does not expand psql variables. Do not paste the password into the Query editor. Use `psql`.

## 4. Run the script as the admin

From a checkout of this repo, with the admin password from your password manager (the Flexible Server admin, not the new read-only password):

```bash
export PATH_RO_PASSWORD='the password from step 1'
psql "host=<host> port=5432 dbname=pimsy user=pimsyadmin sslmode=require" \
  -v ro_password="$PATH_RO_PASSWORD" \
  -f scripts/db/create-readonly-role.sql
unset PATH_RO_PASSWORD
```

`psql` prompts for the **admin** password. You must be connected to database `pimsy`. Running it again rotates `path_readonly` to the password you pass and re-applies the grants.

## 5. Connection string

```
postgresql://path_readonly:<password>@<host>:5432/pimsy?sslmode=require
```

Check it:

```bash
psql "postgresql://path_readonly:<password>@<host>:5432/pimsy?sslmode=require" \
  -c "select current_user, current_setting('transaction_read_only');"
```

Expect `path_readonly` and `on`. `insert` and `update` must fail. Do not commit this string.
