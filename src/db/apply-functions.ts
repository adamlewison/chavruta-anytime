import { Client } from "pg";
import { neon } from "@neondatabase/serverless";
import { readdir, readFile } from "fs/promises";
import { join } from "path";

function splitSqlStatements(content: string): string[] {
  const statements: string[] = [];
  let current = "";
  let inDollarQuote = false;

  for (let i = 0; i < content.length; i++) {
    if (content[i] === "$" && content[i + 1] === "$") {
      inDollarQuote = !inDollarQuote;
      current += "$$";
      i++;
    } else if (content[i] === ";" && !inDollarQuote) {
      current += ";";
      const trimmed = current.trim();
      if (trimmed && trimmed !== ";") statements.push(trimmed);
      current = "";
    } else {
      current += content[i];
    }
  }

  const trimmed = current.trim();
  if (trimmed) statements.push(trimmed);
  return statements;
}

async function applyFunctions() {
  const url = process.env.DATABASE_URL!;
  const local = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
  const client = local ? new Client({ connectionString: url }) : null;
  const sql = local ? null : neon(url);
  await client?.connect();
  try {
    const dir = join(__dirname, "functions");
    const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

    for (const file of files) {
      const content = await readFile(join(dir, file), "utf-8");
      console.log(`Applying ${file}...`);
      for (const stmt of splitSqlStatements(content)) {
        if (client) await client.query(stmt);
        else await sql!.query(stmt);
      }
    }

    console.log(`Applied ${files.length} function(s).`);
  } finally {
    await client?.end();
  }
}

applyFunctions().catch((err) => {
  console.error(err);
  process.exit(1);
});
