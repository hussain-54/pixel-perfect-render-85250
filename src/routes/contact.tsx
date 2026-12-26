import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Phone, Mail, MessageCircle, Clock } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { ConsultationForm } from "@/components/site/blocks";
import { Reveal } from "@/components/site/motion";
import { siteContact } from "@/data/contact";
import { pageHead } from "@/lib/seo";
import { usePublishedCms } from "@/hooks/use-published-cms";
import { innerPageHeroCopy } from "@/lib/cms-inner-pages";
import {
  CmsContentSourceNote,
  PublishedInnerPageSeo,
} from "@/components/site/PublishedInnerPageSeo";

export const Route = createFileRoute("/contact")({
  head: () =>
    pageHead({
      path: "/contact",
      title: "Book a Free Consultation — Global Roots Consultants",
      description:
        "Book a free study-abroad consultation or contact Global Roots Consultants in Faisalabad.",
    }),
  component: Page,
});

function Page() {
  const items = [
    {
      icon: MapPin,
      label: siteContact.location.label,
      value: siteContact.location.fullDisplay,
      href: siteContact.location.href,
    },
    {
      icon: Phone,
      label: "Phone",
      value: siteContact.phone.placeholder
        ? "Available on request — use the form or email"
        : siteContact.phone.display,
      href: siteContact.phone.placeholder ? null : siteContact.phone.href,
    },
    {
      icon: MessageCircle,
      label: "WhatsApp",
      value: siteContact.whatsapp.placeholder
        ? "Message us via the consultation form or email"
        : siteContact.whatsapp.display,
      href: siteContact.whatsapp.placeholder ? null : siteContact.whatsapp.href,
    },
    {
      icon: Mail,
      label: "Email",
      value: siteContact.email.display,
      href: siteContact.email.href,
    },
    { icon: Clock, label: "Hours", value: siteContact.hours, href: null },
  ];
  const cms = usePublishedCms();
  const hero = innerPageHeroCopy(cms.innerPages.contact, {
    eyebrow: "Contact",
    title: "Book your free consultation",
    body: "Tell us about your plans. A senior consultant will call you within one working day.",
  });
  return (
    <SiteLayout>
      <PublishedInnerPageSeo
        page={cms.innerPages.contact}
        fallbackTitle="Book a Free Consultation — Global Roots Consultants"
        fallbackDescription="Book a free study-abroad consultation or contact Global Roots Consultants in Faisalabad."
      />
      <CmsContentSourceNote published={Boolean(cms.innerPages.contact)} />
      <PageHero eyebrow={hero.eyebrow} title={hero.title} body={hero.body} />
      <Reveal
        as="section"
        section
        className="container-page section-y grid gap-8 md:gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] lg:gap-14"
      >
        <ul className="space-y-4 sm:space-y-5">
          {items.map((i) => (
            <li key={i.label} className="flex gap-3.5 border-b border-border/80 pb-4 last:border-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-royal">
                <i.icon className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {i.label}
                </p>
                {i.href ? (
                  <a
                    href={i.href}
                    className="mt-0.5 block font-semibold text-navy hover:text-royal"
                    {...(i.href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {i.value}
                  </a>
                ) : (
                  <p className="mt-0.5 font-semibold text-navy">{i.value}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <ConsultationForm />
      </Reveal>
    </SiteLayout>
  );
}
