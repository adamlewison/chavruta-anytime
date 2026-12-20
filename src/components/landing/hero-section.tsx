import Link from "next/link";
import { BookOpen, CalendarDays, ArrowRight, MessageCircle } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="bg-[#faf7f0] text-[#132f48]">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo size="sm" /> ChavrutaAnytime
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium">
          <Link href="#how-it-works" className="hidden sm:block">How it works</Link>
          <Link href="/sign-in" className="rounded-full border border-[#132f48]/30 px-4 py-2">Sign in</Link>
        </nav>
      </header>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-10 md:grid-cols-[1.2fr_1fr] md:py-28">
        <div>
          <p className="mb-5 text-xs font-bold tracking-[0.19em] text-[#99511f]">TORAH STUDY · TOGETHER</p>
          <h1 className="font-serif text-5xl leading-[1.04] tracking-tight sm:text-7xl">
            Find a chavruta <br/> who shares <br/><em className="text-[#246387]">your time.</em>
          </h1>
          <p className="my-6 max-w-md text-lg leading-relaxed text-[#415569]">Choose what you want to learn and when. Meet a partner or a group, agree on a time and learn together online.</p>
          <Button asChild size="lg" className="h-12 rounded-full bg-[#132f48] px-6 text-white hover:bg-[#246387]">
            <Link href="/sign-in">Find a learning partner <ArrowRight /></Link>
          </Button>
        </div>
        <aside className="relative overflow-hidden rounded-[2rem] bg-[#163a53] px-6 py-10 text-white shadow-lg sm:px-10">
          <div aria-hidden className="absolute -right-8 -top-14 size-52 rounded-full border-[32px] border-[#ffbf83]/15"/>
          <BookOpen className="mb-9 size-12 text-[#ffd19b]" strokeWidth={1.4}/>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#b9deee]">An example study plan</p>
          <h2 className="my-2 font-serif text-4xl">Chumash with Rashi</h2>
          <p lang="he" className="text-2xl text-[#ffd19b]">חומש עם רש״י</p>
          <div className="mt-8 flex gap-4 border-t border-white/20 pt-6">
            <CalendarDays className="shrink-0 text-[#ffd19b]"/>
            <div><p>Every Sunday · 45 minutes</p><p className="mt-1 text-sm text-[#cee2ed]">9 AM New York · 4 PM Jerusalem in January</p></div>
          </div>
          <div className="mt-6 flex gap-4"><MessageCircle className="shrink-0 text-[#ffd19b]"/>
            <p>“Let’s read the first few pesukim together and bring one question each.”</p>
          </div>
        </aside>
      </div>
    </section>
  );
}
