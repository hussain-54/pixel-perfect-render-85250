import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { PublishedCmsSeo } from "@/components/site/PublishedCmsSeo";
import { publishedHomeStats } from "@/lib/cms-public-stats";
import { Mail, Phone, MapPin, MessageCircle, Navigation } from "lucide-react";
import { Logo } from "@/components/Logo";
import { AnnouncementBar } from "@/components/site/AnnouncementBar";
import { Header } from "@/components/site/Header";
import { HeroMotion, PublicMotionRoot } from "@/components/site/motion";
import { SocialLinks } from "@/components/site/SocialLinks";
import { WhatsAppFloat } from "@/components/site/WhatsAppFloat";
import { getFollowUsSocialLinks, siteContact } from "@/data/contact";
import { stats, topDestinations } from "@/data/site";
import { usePublishedCms } from "@/hooks/use-published-cms";
import type { CmsFooterSettings } from "@/lib/cms-types";

function Footer({
  cmsFooter,
  cmsStats,
}: {
  cmsFooter?: CmsFooterSettings;
  cmsStats?: Array<{ value: string; label: string }>;
}) {
  const followLinks = getFollowUsSocialLinks();
  const showWhatsApp = !siteContact.whatsapp.placeholder;
  const description =
    cmsFooter?.description?.trim() ||
    "Global Education & Visa Consultants. Guiding students from first conversation to first day on campus.";
  const registration = cmsFooter?.registration?.trim() || siteContact.registration;
  const phoneDisplay = cmsFooter?.phoneDisplay?.trim() || siteContact.phone.display;
  const emailDisplay = cmsFooter?.emailDisplay?.trim() || siteContact.email.display;
  const addressDisplay = cmsFooter?.addressDisplay?.trim() || siteContact.location.fullDisplay;
  const copyright =
    cmsFooter?.copyright?.trim() || "© 2026 Global Roots Consultants. All rights reserved.";
  const columns = (cmsFooter?.columns ?? []).filter((c) => c.visible !== false);

  return (
    <footer className="border-t border-navy-soft/20 bg-navy text-navy-foreground">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 md:py-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <Logo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-navy-foreground/65">
            {description}
          </p>
          <p className="mt-3 text-sm font-semibold text-bright">{registration}</p>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-navy-foreground/60">
            {(cmsStats ?? stats).slice(0, 3).map((s) => (
              <li key={s.label}>
                <span className="font-semibold text-navy-foreground/85">{s.value}</span> {s.label}
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-bright">
              Follow Us
            </p>
            {followLinks.length > 0 || showWhatsApp ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <SocialLinks size="utility" surface="navy" />
              </div>
            ) : (
              <p className="mt-2 max-w-xs text-xs leading-relaxed text-navy-foreground/55">
                Official Facebook, Instagram, LinkedIn, YouTube, and TikTok links will appear here
                once verified profile URLs are provided.
              </p>
            )}
          </div>
        </div>
        {columns.length > 0 ? (
          columns.map((col) => (
            <div key={col.id} className="lg:col-span-2">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-bright">
                {col.heading}
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-navy-foreground/75">
                {col.links.map((link) => (
                  <li key={`${col.id}-${link.label}`}>
                    {link.href.startsWith("/") ? (
                      <Link
                        to={link.href as "/about"}
                        className="transition-colors hover:text-bright"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="transition-colors hover:text-bright"
                        target={link.openInNewTab ? "_blank" : undefined}
                        rel={link.openInNewTab ? "noopener noreferrer" : undefined}
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
                {col.id === "study"
                  ? topDestinations.slice(0, 5).map((d) => (
                      <li key={d.name}>
                        <Link
                          to="/destinations"
                          hash={d.name.toLowerCase().replace(/\s/g, "-")}
                          className="transition-colors hover:text-bright"
                        >
                          Study in {d.name}
                        </Link>
                      </li>
                    ))
                  : null}
              </ul>
            </div>
          ))
        ) : (
          <>
            <div className="lg:col-span-2">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-bright">
                Study Abroad
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-navy-foreground/75">
                <li>
                  <Link to="/destinations" className="transition-colors hover:text-bright">
                    Destinations
                  </Link>
                </li>
                {topDestinations.slice(0, 5).map((d) => (
                  <li key={d.name}>
                    <Link
                      to="/destinations"
                      hash={d.name.toLowerCase().replace(/\s/g, "-")}
                      className="transition-colors hover:text-bright"
                    >
                      Study in {d.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/scholarships" className="transition-colors hover:text-bright">
                    Scholarships
                  </Link>
                </li>
                <li>
                  <Link to="/universities" className="transition-colors hover:text-bright">
                    Universities
                  </Link>
                </li>
                <li>
                  <Link to="/programs" className="transition-colors hover:text-bright">
                    Programs
                  </Link>
                </li>
              </ul>
            </div>
            <div className="lg:col-span-2">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-bright">
                Services
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-navy-foreground/75">
                <li>
                  <Link to="/services" className="transition-colors hover:text-bright">
                    All Services
                  </Link>
                </li>
                <li>
                  <Link to="/student-visa" className="transition-colors hover:text-bright">
                    Student Visa
                  </Link>
                </li>
                <li>
                  <Link
                    to="/"
                    hash="free-consultation"
                    className="transition-colors hover:text-bright"
                  >
                    Free Consultation
                  </Link>
                </li>
                <li>
                  <Link to="/universities" className="transition-colors hover:text-bright">
                    Universities
                  </Link>
                </li>
                <li>
                  <Link to="/programs" className="transition-colors hover:text-bright">
                    Programs
                  </Link>
                </li>
              </ul>
            </div>
            <div className="lg:col-span-2">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-bright">
                Company
              </p>
              <ul className="mt-4 space-y-2.5 text-sm text-navy-foreground/75">
                <li>
                  <Link to="/about" className="transition-colors hover:text-bright">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/success-stories" className="transition-colors hover:text-bright">
                    Success Stories
                  </Link>
                </li>
                <li>
                  <Link
                    to="/blog"
                    search={{ category: "", q: "", page: 1 }}
                    className="transition-colors hover:text-bright"
                  >
                    Blog
                  </Link>
                </li>
                <li>
                  <Link to="/resources" className="transition-colors hover:text-bright">
                    Resources
                  </Link>
                </li>
                <li>
                  <Link to="/scholarships" className="transition-colors hover:text-bright">
                    Scholarships
                  </Link>
                </li>
              </ul>
            </div>
          </>
        )}
        <div className="lg:col-span-2">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-bright">
            {siteContact.location.label}
          </p>
          <ul className="mt-4 space-y-3 text-sm text-navy-foreground/75">
            <li className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-bright" aria-hidden />
              {siteContact.location.href ? (
                <a
                  href={siteContact.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-bright"
                  aria-label="Open office location in Google Maps"
                >
                  {addressDisplay}
                </a>
              ) : (
                addressDisplay
              )}
            </li>
            <li className="flex gap-2">
              <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-bright" aria-hidden />
              <a
                href={siteContact.location.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-bright"
                aria-label="Get directions to our office on Google Maps"
              >
                Get Directions
              </a>
            </li>
            {!siteContact.phone.placeholder ? (
              <li className="flex gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-bright" aria-hidden />
                <a href={siteContact.phone.href} className="transition-colors hover:text-bright">
                  {phoneDisplay}
                </a>
              </li>
            ) : null}
            {showWhatsApp ? (
              <li className="flex gap-2">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#25D366]" aria-hidden />
                <a
                  href={siteContact.whatsapp.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-bright"
                  aria-label="Chat on WhatsApp"
                >
                  WhatsApp {siteContact.whatsapp.display}
                </a>
              </li>
            ) : null}
            <li className="flex gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-bright" aria-hidden />
              <a href={`mailto:${emailDisplay}`} className="transition-colors hover:text-bright">
                {emailDisplay}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-foreground/10">
        <nav
          aria-label="Catalog"
          className="container-page flex flex-wrap gap-x-4 gap-y-2 py-4 text-sm text-navy-foreground/75"
        >
          <Link to="/universities" className="transition-colors hover:text-bright">
            Universities
          </Link>
          <Link to="/programs" className="transition-colors hover:text-bright">
            Programs
          </Link>
          <Link to="/scholarships" className="transition-colors hover:text-bright">
            Scholarships
          </Link>
          <Link to="/student-visa" className="transition-colors hover:text-bright">
            Student Visa
          </Link>
          <Link
            to="/blog"
            search={{ category: "", q: "", page: 1 }}
            className="transition-colors hover:text-bright"
          >
            Blog
          </Link>
          <Link to="/resources" className="transition-colors hover:text-bright">
            Resources
          </Link>
        </nav>
      </div>
      <div className="border-t border-navy-foreground/10">
        <div className="container-page flex flex-col justify-between gap-3 py-5 text-xs text-navy-foreground/50 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <span>{copyright}</span>
            <span className="hidden h-3 w-px bg-navy-foreground/20 sm:block" aria-hidden />
            <nav aria-label="Legal" className="flex flex-wrap gap-3">
              <Link to="/privacy" className="transition-colors hover:text-bright">
                Privacy
              </Link>
              <Link to="/terms" className="transition-colors hover:text-bright">
                Terms
              </Link>
            </nav>
          </div>
          <SocialLinks size="utility" surface="navy" className="sm:justify-end" />
        </div>
      </div>
    </footer>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const cms = usePublishedCms();
  const heroSection = cms.home.sections.find((s) => s.id === "hero" || s.type === "hero");
  const footerStats = publishedHomeStats(heroSection?.items, stats);
  return (
    <PublicMotionRoot>
      <div className="flex min-h-screen flex-col bg-background">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-navy focus:px-4 focus:py-2 focus:text-sm focus:text-navy-foreground"
        >
          Skip to main content
        </a>
        <PublishedCmsSeo />
        <AnnouncementBar announcements={cms.announcements} />
        <Header cmsHeader={cms.header} cmsNav={cms.nav} />
        <main id="main-content" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <Footer cmsFooter={cms.footer} cmsStats={footerStats} />
        <WhatsAppFloat />
      </div>
    </PublicMotionRoot>
  );
}

/** Interior page banner. */
export function PageHero({
  eyebrow,
  title,
  body,
  children,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-navy-soft/30 bg-navy text-navy-foreground">
      <HeroMotion className="container-page py-11 md:py-14 lg:py-16">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-bright">
          {eyebrow}
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-[1.85rem] font-semibold leading-[1.15] tracking-tight text-navy-foreground sm:text-3xl md:text-4xl lg:text-[2.5rem]">
          {title}
        </h1>
        {body && (
          <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-navy-foreground/70 md:text-[0.95rem]">
            {body}
          </p>
        )}
        {children && <div className="mt-6 md:mt-7">{children}</div>}
      </HeroMotion>
    </section>
  );
}

export function SectionHead({
  eyebrow,
  title,
  body,
  action,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 md:mb-9 md:flex-row md:items-end">
      <div className="max-w-2xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-2 font-display text-[1.6rem] font-semibold tracking-tight text-navy md:text-[1.85rem] lg:text-[2rem]">
          {title}
        </h2>
        {body && (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-[0.95rem]">
            {body}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
