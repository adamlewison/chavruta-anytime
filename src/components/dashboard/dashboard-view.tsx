import Link from "next/link";
import { DateTime } from "luxon";
import type { DashboardSession, DashboardChabura } from "@/server/queries/dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Calendar, Users, BookOpen } from "lucide-react";
import { NextSessionCard } from "@/components/sessions/next-session-card";

export interface DashboardChavruta {
  connectionId: string;
  userId: string;
  name: string | null;
  image: string | null;
}

export function DashboardView({
  userName,
  greeting,
  welcome,
  timezone,
  nextSession,
  upcomingSessions,
  myChavrutas,
  activeChaburas,
}: {
  userName: string;
  greeting: string;
  welcome?: boolean;
  timezone?: string;
  nextSession: DashboardSession | null;
  upcomingSessions: DashboardSession[];
  myChavrutas: DashboardChavruta[];
  activeChaburas: DashboardChabura[];
}) {
  const later = upcomingSessions.filter(item => item.occurrenceId !== nextSession?.occurrenceId);
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 space-y-8">
      <header className="relative overflow-hidden rounded-3xl bg-[#132f48] p-6 text-white sm:p-8">
        <span aria-hidden className="absolute -right-3 -top-14 text-[14rem] leading-none text-white/5">א</span>
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[#a5d5e7]">
          {welcome ? "Profile ready" : "Your beit midrash"} · {timezone?.replaceAll("_", " ")}
        </p>
        <h1 className="font-serif text-4xl">{greeting}, {userName}.</h1>
        <p className="relative mt-3 max-w-md text-sm leading-6 text-slate-200">
          {nextSession ? "Your next study session is below." : myChavrutas.length
            ? "Choose a time to learn together this week."
            : "Find someone who shares your subject and study hours, or join a group."}
        </p>
        <div className="relative mt-5 flex flex-wrap gap-2">
          {myChavrutas.length > 0 && !nextSession && (
            <Button asChild className="bg-white text-slate-900 hover:bg-slate-100">
              <Link href={`/sessions/new?with=${myChavrutas[0].connectionId}`}>Schedule with {myChavrutas[0].name?.split(" ")[0]}</Link>
            </Button>
          )}
          <Button asChild className="bg-[#ffbf83] text-slate-950 hover:bg-[#ffce9e]">
            <Link href="/find">Find a Chavruta</Link>
          </Button>
          <Button asChild variant="ghost" className="text-white hover:bg-white/10 hover:text-white">
            <Link href="/chaburas">Explore groups</Link>
          </Button>
        </div>
      </header>

      {/* Next session card */}
      {nextSession && (
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Next session</h2><Link className="text-sm text-primary underline" href={`/sessions/${nextSession.sessionId}/o/${nextSession.occurrenceId}`}>Session details</Link></div>
          <NextSessionCard session={nextSession} size="large" timezone={timezone} />
        </section>
      )}

      {later.length > 0 && (
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">
          Later this week
        </h2>

          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4">
            {later.map((occ) => (
              <Link
                key={occ.occurrenceId}
                href={`/sessions/${occ.sessionId}/o/${occ.occurrenceId}`}
                className="block min-w-[200px] flex-shrink-0"
              >
                <Card className="hover:border-accent/50 transition-colors h-full">
                  <CardContent className="p-4 space-y-2">
                    <p className="font-medium text-sm line-clamp-2">
                      {occ.title ?? "Learning Session"}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {DateTime.fromJSDate(occ.startsAt)
                        .setZone(timezone ?? "UTC")
                        .toFormat("EEE, MMM d")}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {DateTime.fromJSDate(occ.startsAt)
                        .setZone(timezone ?? "UTC")
                        .toFormat("h:mm a")}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

      </section>)}

      {/* My chavrutas */}
      {myChavrutas.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              My Chavrutas
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/connections">See all</Link>
            </Button>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-1 -mx-4 px-4">
            {myChavrutas.map((chavruta) => {
              const initials =
                chavruta.name
                  ?.split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2) ?? "?";
              return (
                <Link
                  key={chavruta.userId}
                  href={`/profile/${chavruta.userId}`}
                  className="flex flex-col items-center gap-1.5 shrink-0"
                >
                  <Avatar className="h-14 w-14">
                    <AvatarImage src={chavruta.image ?? undefined} />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <span className="text-xs text-muted-foreground text-center max-w-[64px] truncate">
                    {chavruta.name?.split(" ")[0] ?? "Learner"}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Active chaburas */}
      {activeChaburas.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              My Chaburas
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/chaburas">See all</Link>
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {activeChaburas.map((ch) => (
              <Link
                key={ch.id}
                href={`/chaburas/${ch.slug ?? ch.id}`}
                className="block"
              >
                <Card className="hover:border-accent/50 transition-colors">
                  <CardContent className="p-4 space-y-1.5">
                    <p className="font-medium text-sm line-clamp-2">
                      {ch.name ?? "Chabura"}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Users className="h-3 w-3" />
                      {ch.memberCount} member{ch.memberCount !== 1 ? "s" : ""}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
