import { sql } from "drizzle-orm";
import type { DB } from "@/db";
import { subjects } from "@/db/schema";

/**
 * The subjects learners can pick. Reference data the app needs in every
 * environment (production included), not demo data: `pnpm db:setup` upserts
 * it by slug, so editing a name or adding a subject here is safe to re-run.
 */
export const SUBJECTS = [
  // Torah / Chumash
  { slug: "chumash", name: "Chumash", hebrewName: "חומש", sortOrder: 1 },
  { slug: "chumash-rashi", name: "Chumash with Rashi", hebrewName: "חומש עם רש״י", sortOrder: 2 },
  { slug: "parsha", name: "Parsha", hebrewName: "פרשת השבוע", sortOrder: 3 },

  // Nach
  { slug: "nach", name: "Nach", hebrewName: 'נ"ך', sortOrder: 4 },
  { slug: "tanakh", name: "Tanakh", hebrewName: "תנ״ך", sortOrder: 5 },

  // Mishna
  { slug: "mishna", name: "Mishna", hebrewName: "משנה", sortOrder: 6 },
  { slug: "mishna-yomi", name: "Mishna Yomi", hebrewName: "משנה יומי", sortOrder: 7 },

  // Gemara — general + common masechtos
  { slug: "gemara", name: "Gemara", hebrewName: "גמרא", sortOrder: 8 },
  { slug: "daf-yomi", name: "Daf Yomi", hebrewName: "דף יומי", sortOrder: 9 },
  { slug: "gemara-berachot", name: "Gemara Berachot", hebrewName: "גמרא ברכות", sortOrder: 10 },
  { slug: "gemara-shabbat", name: "Gemara Shabbat", hebrewName: "גמרא שבת", sortOrder: 11 },
  { slug: "gemara-eruvin", name: "Gemara Eruvin", hebrewName: "גמרא עירובין", sortOrder: 12 },
  { slug: "gemara-pesachim", name: "Gemara Pesachim", hebrewName: "גמרא פסחים", sortOrder: 13 },
  { slug: "gemara-bava-kamma", name: "Gemara Bava Kamma", hebrewName: "גמרא בבא קמא", sortOrder: 14 },
  { slug: "gemara-bava-metzia", name: "Gemara Bava Metzia", hebrewName: "גמרא בבא מציעא", sortOrder: 15 },
  { slug: "gemara-bava-batra", name: "Gemara Bava Batra", hebrewName: "גמרא בבא בתרא", sortOrder: 16 },
  { slug: "gemara-sanhedrin", name: "Gemara Sanhedrin", hebrewName: "גמרא סנהדרין", sortOrder: 17 },
  { slug: "gemara-kiddushin", name: "Gemara Kiddushin", hebrewName: "גמרא קידושין", sortOrder: 18 },
  { slug: "gemara-ketubot", name: "Gemara Ketubot", hebrewName: "גמרא כתובות", sortOrder: 19 },
  { slug: "gemara-gittin", name: "Gemara Gittin", hebrewName: "גמרא גיטין", sortOrder: 20 },

  // Halacha
  { slug: "halacha", name: "Halacha", hebrewName: "הלכה", sortOrder: 21 },
  { slug: "mishna-berura", name: "Mishna Berura", hebrewName: "משנה ברורה", sortOrder: 22 },
  { slug: "shulchan-aruch", name: "Shulchan Aruch", hebrewName: "שולחן ערוך", sortOrder: 23 },

  // Machshava / Philosophy
  { slug: "machshava", name: "Machshava", hebrewName: "מחשבה", sortOrder: 24 },

  // Mussar
  { slug: "mussar", name: "Mussar", hebrewName: "מוסר", sortOrder: 25 },
  { slug: "mesilas-yesharim", name: "Mesilas Yesharim", hebrewName: "מסילת ישרים", sortOrder: 26 },
  { slug: "chovos-halevavos", name: "Chovos Halevavos", hebrewName: "חובות הלבבות", sortOrder: 27 },

  // Chassidus
  { slug: "chasidus", name: "Chasidus", hebrewName: "חסידות", sortOrder: 28 },
  { slug: "tanya", name: "Tanya", hebrewName: "תניא", sortOrder: 29 },
  { slug: "likutei-moharan", name: "Likutei Moharan", hebrewName: "ליקוטי מוהר״ן", sortOrder: 30 },

  // Language
  { slug: "hebrew-language", name: "Hebrew Language", hebrewName: "שפה עברית", sortOrder: 31 },
];

export async function syncSubjects(d: DB) {
  await d.insert(subjects).values(SUBJECTS).onConflictDoUpdate({
    target: subjects.slug,
    set: {
      name: sql`excluded.name`,
      hebrewName: sql`excluded.hebrew_name`,
      sortOrder: sql`excluded.sort_order`,
    },
  });
}
