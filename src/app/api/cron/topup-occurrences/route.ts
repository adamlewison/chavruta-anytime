import { topUpOccurrences } from "@/server/scheduled-jobs";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const created = await topUpOccurrences();
  console.info("topUpOccurrences", { created });
  return Response.json({ success: true, created });
}

export const POST = GET;
