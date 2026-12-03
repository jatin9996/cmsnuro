import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { RichText } from "@/components/public/rich-text";
import { DoctorCv } from "@/components/public/doctor-cv";
import { Container, MediaImage, PageHero, Panel } from "@/components/public/ui";
import { JsonLd } from "@/components/public/json-ld";
import { getPage, getSettings } from "@/lib/queries";
import { metadataFor, resolvePageMeta } from "@/lib/page-meta";
import { aboutPersonSchema } from "@/lib/schema";
import { prisma } from "@/lib/db";

const aboutFallback = {
  title: "Dr. Kairav Shah | Consultant Neurosurgeon in Ahmedabad",
  description: "Learn about Dr. Kairav Shah, Consultant Neurosurgeon with over 15 years of experience in complex brain and spine surgery at NEUROKALP, Ahmedabad.",
  keywords: "Dr. Kairav Shah, neurosurgeon Ahmedabad, NEUROKALP, MCh neurosurgery",
  h1: "Dr. Kairav Shah",
  h2: "Consultant neurosurgeon for brain and spine",
};

export function generateMetadata(): Promise<Metadata> {
  return metadataFor("/about", aboutFallback);
}

export default async function AboutPage() {
  const [settings, page, stats, conditions, meta] = await Promise.all([
    getSettings(),
    getPage("about"),
    prisma.stat.findMany({ where: { published: true, group: "about" }, orderBy: { sortOrder: "asc" } }),
    prisma.condition.findMany({ where: { published: true }, orderBy: { sortOrder: "asc" } }),
    resolvePageMeta("/about", aboutFallback),
  ]);
  if (!settings) notFound();

  return (
    <Container className="space-y-6 py-6 sm:py-8">
      <JsonLd data={aboutPersonSchema(settings)} />
      <PageHero eyebrow={settings.aboutEyebrow} title={meta.h1} h2={meta.h2} description={settings.aboutDegrees} crumbs={[{ href: "/", label: "Home" }, { href: "/about", label: "About" }]} />
      <Panel>
        <div className="grid items-start gap-6 md:grid-cols-[200px_minmax(0,1fr)]">
          <MediaImage src={settings.aboutImage} alt={`${settings.doctorName}, ${settings.roleTitle}`} objectPosition="center 18%" className="mx-auto aspect-[3/4] w-full max-w-[220px] rounded-[24px] md:mx-0" />
          <div>
            <p className="text-sm font-semibold text-navy">{settings.roleTitle}</p>
            <p className="mt-4 text-sm leading-7 text-ink/85">{settings.aboutBio}</p>
            <blockquote className="mt-4 font-serif text-xl italic text-navy">“{settings.aboutQuote}”</blockquote>
          </div>
        </div>
      </Panel>
      <Panel>
        <DoctorCv />
      </Panel>
      <Panel>
        <h2 className="text-xl font-semibold text-navy">In the clinic and the theatre</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { src: "/media/portraits/clinic-wall.png", alt: "At NEUROKALP Clinic, Ahmedabad" },
            { src: "/media/portraits/scrubs.png", alt: "In surgical scrubs" },
            { src: "/media/portraits/theatre-loupes.jpg", alt: "During surgery" },
            { src: "/media/portraits/namaste.jpg", alt: "A greeting" },
          ].map((photo) => (
            <MediaImage key={photo.src} src={photo.src} alt={`${settings.doctorName}, ${photo.alt}`} objectPosition="center 18%" className="aspect-[3/4] w-full rounded-2xl" />
          ))}
        </div>
      </Panel>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {stats.map((item) => (
          <div key={item.id} className="flex items-center gap-3 rounded-[24px] bg-white p-4 ring-1 ring-navy/5">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-cream text-navy"><Icon name={item.icon} className="h-5 w-5" /></span>
            <span>
              <span className="block text-sm font-semibold text-navy">{item.value || item.label}</span>
              {item.value ? <span className="block text-xs text-muted">{item.label}</span> : null}
            </span>
          </div>
        ))}
      </div>
      {page ? (
        <Panel>
          <RichText text={page.content} />
        </Panel>
      ) : null}
      <Panel>
        <h2 className="text-xl font-semibold text-navy">Conditions treated</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {conditions.map((item) => (
            <Link key={item.id} href={`/treatments/${item.slug}`} className="rounded-2xl bg-canvas px-4 py-3 text-sm font-semibold text-navy">
              {item.title}
            </Link>
          ))}
        </div>
      </Panel>
    </Container>
  );
}
