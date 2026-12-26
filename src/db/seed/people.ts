import { MON, TUE, WED, THU, FRI, SUN, type Window } from "./util";

export type Person = {
  key: string;
  name: string;
  /** What signing in as this person lets you try. Printed after seeding. */
  scenario: string;
  gender: "male" | "female";
  country: string;
  timezone: string;
  languages: string[];
  bio: string;
  /** Subject slugs; each becomes a study profile with the shared availability. */
  subjects: string[];
  windows: Window[];
  /** False leaves the account mid-signup, so sign-in lands on onboarding. */
  onboarded?: boolean;
};

export const emailOf = (key: string) => `${key}@example.com`;

const evenings: Window = { days: [MON, WED], from: "20:00", to: "22:00" };

// Every account is @example.com, so nothing seeded can ever email a real
// person. Matching needs same gender, a shared language, a shared subject and
// overlapping UTC hours, so each person below is placed to produce real
// results on /find rather than an empty page.
export const PEOPLE: Person[] = [
  {
    key: "sarah", name: "Sarah Cohen", gender: "female", country: "US",
    timezone: "America/Los_Angeles", languages: ["en"],
    scenario: "Busiest account: a session with Rivka starts in minutes, unread messages, a pending request from Tamar",
    bio: "Teaching assistant for a Mishna Yomi shiur. I love working through Berachot slowly and arguing about the halacha at the end.",
    subjects: ["gemara-berachot", "halacha"],
    windows: [{ days: [MON, WED], from: "17:00", to: "19:00" }, { days: [THU], from: "06:00", to: "08:00" }],
  },
  {
    key: "rivka", name: "Rivka Adler", gender: "female", country: "GB",
    timezone: "Europe/London", languages: ["en"],
    scenario: "Sarah's chavruta. Sign in here in a second window to join the same call",
    bio: "Gemara Berachot most mornings before work. Happy to switch to Bava Metzia if that's your thing.",
    subjects: ["gemara-berachot", "gemara-bava-metzia"],
    windows: [{ days: [MON, TUE, WED, THU], from: "14:00", to: "16:00" }],
  },
  {
    key: "tamar", name: "Tamar Weiss", gender: "female", country: "CA",
    timezone: "America/Toronto", languages: ["en", "fr"],
    scenario: "Newcomer: good matches on /find, a request waiting on Sarah, asked to join Pirkei Avot",
    bio: "New to structured learning and looking for a patient, beginner-friendly chavruta in Halacha.",
    subjects: ["halacha"],
    windows: [evenings],
  },
  {
    key: "miriam", name: "Miriam Levi", gender: "female", country: "US",
    timezone: "America/New_York", languages: ["en", "he"],
    scenario: "Connected to Sarah but nothing scheduled yet, so you can try creating a session",
    bio: "Halacha and Parsha. I like preparing a source sheet before we learn.",
    subjects: ["halacha", "parsha"],
    windows: [evenings, { days: [SUN], from: "10:00", to: "12:00" }],
  },
  {
    key: "chana", name: "Chana Klein", gender: "female", country: "US",
    timezone: "America/Denver", languages: ["en"],
    scenario: "Pirkei Avot member who missed last week; has asked Leah to connect",
    bio: "Weekend Tanakh, plus a weekday Mishna chavruta. Always open to new subjects.",
    subjects: ["tanakh", "mishna", "halacha"],
    windows: [{ days: [MON, WED], from: "18:00", to: "20:00" }, { days: [SUN], from: "09:00", to: "11:00" }],
  },
  {
    key: "leah", name: "Leah Stern", gender: "female", country: "AU",
    timezone: "Australia/Sydney", languages: ["en"],
    scenario: "Pirkei Avot member with a connection request waiting from Chana",
    bio: "A Parsha chavruta keeps my week grounded. Open to other subjects too.",
    subjects: ["parsha", "mishna"],
    windows: [{ days: [TUE, THU], from: "07:00", to: "09:00" }],
  },
  {
    key: "avi", name: "Avi Katz", gender: "male", country: "US",
    timezone: "America/New_York", languages: ["en", "he"],
    scenario: "Weeks of Daf Yomi history with Daniel, runs the Daf Yomi Crew, has a request from Ezra",
    bio: "Learning Daf Yomi since the start of the cycle. Based in Brooklyn, always up for a chavruta.",
    subjects: ["daf-yomi", "mishna-yomi"],
    windows: [{ days: [TUE, THU], from: "20:00", to: "21:30" }, { days: [SUN], from: "09:00", to: "12:00" }],
  },
  {
    key: "daniel", name: "Daniel Roth", gender: "male", country: "US",
    timezone: "America/New_York", languages: ["en"],
    scenario: "Avi's chavruta, and a member of the Daf Yomi Crew",
    bio: "Daf Yomi, mostly evenings. I dabble in Mussar when there's time.",
    subjects: ["daf-yomi", "mussar"],
    windows: [{ days: [TUE, THU], from: "20:00", to: "22:00" }, { days: [SUN], from: "09:00", to: "11:00" }],
  },
  {
    key: "moshe", name: "Moshe Feld", gender: "male", country: "US",
    timezone: "America/Chicago", languages: ["en", "yi"],
    scenario: "Rosh of Tuesday Night Pirkei Avot, with a join request from Tamar to approve",
    bio: "I run the Tuesday night Pirkei Avot group and learn Nach on the side.",
    subjects: ["mishna", "nach"],
    windows: [{ days: [TUE], from: "20:00", to: "22:00" }, { days: [THU], from: "19:00", to: "21:00" }],
  },
  {
    key: "ezra", name: "Ezra Gross", gender: "male", country: "US",
    timezone: "America/New_York", languages: ["en"],
    scenario: "Has asked Avi to connect; a member of the Daf Yomi Crew",
    bio: "Back to Daf Yomi after a few years off. Sunday mornings are my best time.",
    subjects: ["daf-yomi"],
    windows: [{ days: [SUN], from: "09:00", to: "11:00" }, { days: [TUE], from: "20:00", to: "21:00" }],
  },
  {
    key: "shimon", name: "Shimon Berg", gender: "male", country: "GB",
    timezone: "Europe/London", languages: ["en", "he"],
    scenario: "Unconnected; shows up as a strong Daf Yomi match for Avi",
    bio: "Learning Daf Yomi from London. Sunday afternoons work best.",
    subjects: ["daf-yomi", "gemara-bava-metzia"],
    windows: [{ days: [SUN], from: "14:00", to: "17:00" }],
  },
  {
    key: "yosef", name: "Yosef Mizrahi", gender: "male", country: "IL",
    timezone: "Asia/Jerusalem", languages: ["he", "en"],
    scenario: "Chumash chavruta with Eli is paused; turned down a request from Daniel",
    bio: "Ba'al teshuva finding my way through Chumash with Rashi. Patient chavrutas appreciated!",
    subjects: ["chumash-rashi"],
    windows: [{ days: [SUN, MON, WED], from: "21:00", to: "22:30" }],
  },
  {
    key: "eli", name: "Eli Baruch", gender: "male", country: "IL",
    timezone: "Asia/Jerusalem", languages: ["he", "en"],
    scenario: "Yosef's chavruta; their weekly session is paused",
    bio: "Gemara Bava Kamma with an eye on practical halacha, plus Chumash with Rashi.",
    subjects: ["gemara-bava-kamma", "chumash-rashi"],
    windows: [{ days: [SUN, MON, WED], from: "21:00", to: "23:00" }, { days: [FRI], from: "08:00", to: "10:00" }],
  },
  {
    key: "gila", name: "Gila Rosen", gender: "female", country: "US",
    timezone: "America/New_York", languages: ["en"],
    scenario: "Signed up but never finished onboarding, so sign-in lands on step 1",
    bio: "",
    subjects: [],
    windows: [],
    onboarded: false,
  },
];
