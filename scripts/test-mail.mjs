// Loaded only by the disposable local browser test server.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
const original = global.fetch;
global.fetch = async (url, init) => {
  if (String(url).startsWith("https://api.resend.com/")) {
    const { to, text } = JSON.parse(init.body);
    if (!/^[a-z0-9-]+@example\.com$/.test(String(to)))
      throw Error("Only test addresses are allowed");
    writeFileSync(
      join(process.env.TEST_INBOX, String(to)),
      text.match(/\d{6}/)[0],
    );
    return Response.json({ id: "local" });
  }
  return original(url, init);
};
