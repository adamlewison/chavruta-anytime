import { DB } from "@/db";
import { subjects, users, studyProfiles, connections, chaburas, chaburaMembers } from "../schema";
import { SEED_SUBJECTS } from "./subjects";
import { SEED_PEOPLE } from "./people";
import { daysAgo, bitString, availabilityBuffer, DEFAULT_WINDOWS } from "./util";

/** Seeds subjects (if missing), users, study profiles, connections, and chaburas. */
export async function seedCommunity(d: DB) {
  // subjects (idempotent — insert only if missing; it's reference data, not seed data)
  const existingSubjects = await d.select({ slug: subjects.slug }).from(subjects);
  if (existingSubjects.length === 0) {
    await d.insert(subjects).values(SEED_SUBJECTS);
  }
  const allSubjects = await d.select().from(subjects);
  const subjectBySlug = new Map(allSubjects.map((s) => [s.slug, s]));

  const insertedUsers = await d
    .insert(users)
    .values(
      SEED_PEOPLE.map((p) => ({
        email: p.email,
        name: p.name,
        bio: p.bio,
        gender: p.gender,
        country: p.country,
        timezone: p.timezone,
        languages: p.languages,
        availability: availabilityBuffer(DEFAULT_WINDOWS),
        onboardedAt: new Date(),
        profileVisible: true,
      })),
    )
    .returning({ id: users.id, email: users.email, name: users.name });

  const userByEmail = new Map(insertedUsers.map((u) => [u.email, u]));
  const [avi, sarah, yosef, rivka, moshe, tamar, daniel, leah, eli, chana] =
    SEED_PEOPLE.map((p) => userByEmail.get(p.email)!);

  const profileSpecs: Array<{ user: (typeof insertedUsers)[number]; subject: string }> = [
    { user: avi, subject: "daf-yomi" },
    { user: avi, subject: "mishna-yomi" },
    { user: sarah, subject: "mishna-yomi" },
    { user: sarah, subject: "halacha" },
    { user: yosef, subject: "chumash-rashi" },
    { user: rivka, subject: "gemara-berachot" },
    { user: rivka, subject: "gemara-bava-metzia" },
    { user: moshe, subject: "nach" },
    { user: tamar, subject: "chumash" },
    { user: daniel, subject: "daf-yomi" },
    { user: leah, subject: "parsha" },
    { user: eli, subject: "gemara-bava-kamma" },
    { user: chana, subject: "tanakh" },
    { user: chana, subject: "mishna" },
  ].filter((s) => subjectBySlug.has(s.subject));

  await d.insert(studyProfiles).values(
    profileSpecs.map(({ user, subject }) => ({
      userId: user.id,
      subjectId: subjectBySlug.get(subject)!.id,
      availabilityLocal: bitString(DEFAULT_WINDOWS),
      availabilityUtc: bitString(DEFAULT_WINDOWS),
      active: true,
    })),
  );

  const insertedConnections = await d
    .insert(connections)
    .values([
      { requesterId: avi.id, addresseeId: daniel.id, status: "accepted", respondedAt: daysAgo(30) },
      { requesterId: sarah.id, addresseeId: rivka.id, status: "accepted", respondedAt: daysAgo(20) },
      { requesterId: eli.id, addresseeId: yosef.id, status: "accepted", respondedAt: daysAgo(10) },
      { requesterId: tamar.id, addresseeId: sarah.id, status: "pending" },
      { requesterId: chana.id, addresseeId: leah.id, status: "pending" },
    ])
    .returning({
      id: connections.id,
      requesterId: connections.requesterId,
      addresseeId: connections.addresseeId,
      status: connections.status,
    });

  const aviDanielConnection = insertedConnections.find(
    (c) => c.requesterId === avi.id && c.addresseeId === daniel.id,
  )!;
  const sarahRivkaConnection = insertedConnections.find(
    (c) => c.requesterId === sarah.id && c.addresseeId === rivka.id,
  )!;

  const insertedChaburas = await d
    .insert(chaburas)
    .values([
      {
        slug: "tuesday-night-avot",
        name: "Tuesday Night Pirkei Avot",
        description: "Weekly group learning through Pirkei Avot, chapter by chapter.",
        creatorId: moshe.id,
        roshChaburaId: moshe.id,
        isPublic: true,
      },
      {
        slug: "daf-yomi-crew",
        name: "Daf Yomi Crew",
        description: "Daily Daf Yomi companions keeping each other accountable.",
        creatorId: avi.id,
        roshChaburaId: avi.id,
        isPublic: true,
      },
    ])
    .returning({ id: chaburas.id, slug: chaburas.slug });

  const avotChabura = insertedChaburas.find((c) => c.slug === "tuesday-night-avot")!;
  const dafYomiChabura = insertedChaburas.find((c) => c.slug === "daf-yomi-crew")!;

  await d.insert(chaburaMembers).values([
    { chaburaId: avotChabura.id, userId: moshe.id, role: "rosh" },
    { chaburaId: avotChabura.id, userId: leah.id, role: "member" },
    { chaburaId: avotChabura.id, userId: chana.id, role: "member" },
    { chaburaId: avotChabura.id, userId: tamar.id, role: "pending" },
    { chaburaId: dafYomiChabura.id, userId: avi.id, role: "rosh" },
    { chaburaId: dafYomiChabura.id, userId: daniel.id, role: "member" },
    { chaburaId: dafYomiChabura.id, userId: eli.id, role: "member" },
  ]);

  return {
    subjectBySlug,
    users: { avi, sarah, yosef, rivka, moshe, tamar, daniel, leah, eli, chana },
    connections: { aviDanielConnection, sarahRivkaConnection },
    chaburas: { avotChabura, dafYomiChabura },
  };
}

export type SeededCommunity = Awaited<ReturnType<typeof seedCommunity>>;
