import { uuid } from "@/domain/schemas/common";
import { getSessionDetail } from "@/server/queries/sessions";
import { getConnectionForUser } from "@/server/queries/connections";
import { getChaburaMembershipRole } from "@/server/queries/chaburas";

export async function getAccessibleSession(id: string, userId: string) {
  if (!uuid.safeParse(id).success) return null;
  const row = await getSessionDetail(id);
  if (row?.chavrutaPairId) {
    const pair = await getConnectionForUser(row.chavrutaPairId, userId);
    if (pair?.status === "accepted") return row;
  } else if (row?.chaburaId) {
    const role = await getChaburaMembershipRole(row.chaburaId, userId);
    if (role === "member" || role === "rosh") return row;
  }
  return null;
}
