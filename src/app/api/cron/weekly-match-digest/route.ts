import { weeklyMatchDigest } from "@/server/scheduled-jobs";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const created = await weeklyMatchDigest();
  console.info("weeklyMatchDigest", { created });
  return Response.json({ success: true, created });
}

export const POST = GET;
