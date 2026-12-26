import { db } from "@/db";
import { syncSubjects, SUBJECTS } from "@/db/reference/subjects";

// Safe in any environment: upserts by slug, never deletes.
syncSubjects(db())
  .then(() => {
    console.log(`Synced ${SUBJECTS.length} subjects.`);
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
