import type { DB } from "@/db";
import { users, studyProfiles, connections, chaburas, chaburaMembers, subjects } from "@/db/schema";
import { PEOPLE, emailOf } from "./people";
import { availability, daysAgo, seedId } from "./util";

export const userId = (key: string) => seedId("user:" + key);
export const connectionId = (a: string, b: string) => seedId(`connection:${a}:${b}`);
export const chaburaId = (slug: string) => seedId("chabura:" + slug);

type Status = "pending" | "accepted" | "declined";

/** [requester, addressee, status, days ago]. Every accepted pair gets a DM. */
export const CONNECTIONS: [string, string, Status, number][] = [
  ["sarah", "rivka", "accepted", 60],
  ["avi", "daniel", "accepted", 90],
  ["eli", "yosef", "accepted", 45],
  ["miriam", "sarah", "accepted", 3],
  ["tamar", "sarah", "pending", 1],
  ["ezra", "avi", "pending", 2],
  ["chana", "leah", "pending", 0],
  ["daniel", "yosef", "declined", 20],
];

type Member = [string, "rosh" | "member" | "pending"];

export const CHABURAS: {
  slug: string; name: string; description: string; isPublic: boolean; members: Member[];
}[] = [
  {
    slug: "tuesday-night-avot",
    name: "Tuesday Night Pirkei Avot",
    description: "Weekly group learning through Pirkei Avot, a chapter at a time, with time for discussion.",
    isPublic: true,
    members: [["moshe", "rosh"], ["leah", "member"], ["chana", "member"], ["tamar", "pending"]],
  },
  {
    slug: "daf-yomi-crew",
    name: "Daf Yomi Crew",
    description: "Daf Yomi companions keeping each other on track, with a Sunday review shiur.",
    isPublic: true,
    members: [["avi", "rosh"], ["daniel", "member"], ["ezra", "member"]],
  },
  {
    slug: "shabbos-halacha-circle",
    name: "Shabbos Halacha Circle",
    description: "A small invite-only group working through hilchos Shabbos.",
    isPublic: false,
    members: [["sarah", "rosh"], ["miriam", "member"]],
  },
];

export async function seedCommunity(d: DB) {
  const subjectRows = await d.select({ id: subjects.id, slug: subjects.slug }).from(subjects);
  const subjectId = new Map(subjectRows.map((s) => [s.slug, s.id]));

  await d.insert(users).values(PEOPLE.map((p) => {
    const base = { id: userId(p.key), email: emailOf(p.key), emailVerified: daysAgo(120) };
    if (p.onboarded === false) return base;
    return {
      ...base,
      name: p.name, bio: p.bio, gender: p.gender, country: p.country,
      timezone: p.timezone, languages: p.languages,
      availability: availability(p.windows, p.timezone).bitmap,
      onboardedAt: daysAgo(100), createdAt: daysAgo(120),
    };
  }));

  await d.insert(studyProfiles).values(PEOPLE.flatMap((p) => {
    const times = availability(p.windows, p.timezone);
    return p.subjects.map((slug) => {
      const id = subjectId.get(slug);
      if (!id) throw Error(`Seed person ${p.key} uses unknown subject "${slug}"`);
      return { userId: userId(p.key), subjectId: id, availabilityLocal: times.local, availabilityUtc: times.utc };
    });
  }));

  await d.insert(connections).values(CONNECTIONS.map(([from, to, status, days]) => ({
    id: connectionId(from, to),
    requesterId: userId(from),
    addresseeId: userId(to),
    status,
    createdAt: daysAgo(days + 1),
    respondedAt: status === "pending" ? null : daysAgo(days),
  })));

  await d.insert(chaburas).values(CHABURAS.map((c) => {
    const rosh = userId(c.members.find(([, role]) => role === "rosh")![0]);
    return {
      id: chaburaId(c.slug), slug: c.slug, name: c.name, description: c.description,
      isPublic: c.isPublic, creatorId: rosh, roshChaburaId: rosh, createdAt: daysAgo(80),
    };
  }));

  await d.insert(chaburaMembers).values(CHABURAS.flatMap((c) =>
    c.members.map(([key, role]) => ({
      chaburaId: chaburaId(c.slug), userId: userId(key), role,
      joinedAt: daysAgo(role === "pending" ? 1 : 70),
    })),
  ));
}
