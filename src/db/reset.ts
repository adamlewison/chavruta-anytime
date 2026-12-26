import { Client } from "pg";
import { localDatabaseUrl } from "./local-database";

// Drops every table in the local database. `pnpm db:reset` follows this with
// db:setup (schema, SQL functions, subjects) and db:seed.
async function reset() {
  const client = new Client({ connectionString: localDatabaseUrl() });
  await client.connect();
  try {
    await client.query("DROP SCHEMA IF EXISTS public CASCADE");
    await client.query("DROP SCHEMA IF EXISTS drizzle CASCADE");
    await client.query("CREATE SCHEMA public");
    console.log("Local database emptied.");
  } finally {
    await client.end();
  }
}

reset().catch((err) => {
  console.error(err);
  process.exit(1);
});
