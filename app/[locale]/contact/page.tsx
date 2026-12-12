import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PROFILE, mailtoHref, whatsappHref } from '@/lib/profile';
import { getProfile } from '@/lib/profile.server';
import { routeMetadata } from '@/lib/site';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import CopyButton from '@/components/CopyButton';
import HoverPrefetchLink from '@/components/HoverPrefetchLink';
import LocalTime from '@/components/LocalTime';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contact' });
  return routeMetadata({ locale, path: '/contact', title: t('title'), description: t('subtitle') });
}

interface Channel {
  key: string;
  term: string;
  value: ReactNode;
  /** Right-hand control or note; `sideClass` places it on small screens. */
  side?: ReactNode;
  sideClass?: string;
}

// inline-flex + min-h-touch: each value is its row's link, not a link inside
// running text, so it gets the 44 px target (as on the back cover).
const BIG_LINK =
  'inline-flex min-h-touch items-center font-heading text-[clamp(1.25rem,1.1rem+0.6vw,1.625rem)] text-ink underline decoration-line-strong decoration-1 underline-offset-[0.18em] hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
const QUIET_LINK =
  'inline-flex min-h-touch items-center text-body text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'contact' });
  const profile = await getProfile(locale);
  const idFirst = locale === 'id';

  const mailto = mailtoHref(t('email_subject'));
  const wa = whatsappHref(t('whatsapp_message'));

  const email: Channel = {
    key: 'email',
    term: t('email_label'),
    value: (
      <a href={mailto} className={`${BIG_LINK} [overflow-wrap:anywhere]`}>
        {PROFILE.email}
      </a>
    ),
    side: (
      <CopyButton
        value={PROFILE.email}
        copyLabel={t('copy')}
        copiedLabel={t('copied')}
        announcement={t('copied_announcement')}
        failedLabel={t('copy_failed')}
      />
    ),
    sideClass: 'col-start-2 row-span-2 row-start-1 self-center sm:col-start-3 sm:row-span-1',
  };
  const whatsapp: Channel = {
    key: 'whatsapp',
    term: t('whatsapp_label'),
    value: (
      <a href={wa} className={`${BIG_LINK} whitespace-nowrap`}>
        {PROFILE.whatsappDisplay}
      </a>
    ),
    side: <span className="text-label text-subtle">{t('wa_aside')}</span>,
    sideClass: 'col-span-2 row-start-3 sm:col-span-1 sm:col-start-3 sm:row-start-1',
  };
  const channels: Channel[] = [
    ...(idFirst ? [whatsapp, email] : [email, whatsapp]),
    {
      key: 'linkedin',
      term: 'LinkedIn',
      value: (
        <a href={PROFILE.linkedin} className={QUIET_LINK}>
          {PROFILE.linkedin.replace('https://', '')}
        </a>
      ),
    },
    {
      key: 'cv',
      term: 'CV',
      value: (
        <HoverPrefetchLink href="/cv" className={QUIET_LINK}>
          {t('cv_view')}
        </HoverPrefetchLink>
      ),
      side: (
        <a href={PROFILE.cvPdf} download className={`${QUIET_LINK} text-small`}>
          {t('cv_pdf')}
        </a>
      ),
      sideClass: 'col-start-2 row-span-2 row-start-1 self-center sm:col-start-3 sm:row-span-1',
    },
  ];

  const templates = [
    { key: 'role', title: t('tpl_role'), note: t('note_role'), subject: t('tpl_role_subject'), body: t('tpl_role_body'), wa: t('tpl_role_wa') },
    { key: 'project', title: t('tpl_project'), note: t('note_project'), subject: t('tpl_project_subject'), body: t('tpl_project_body'), wa: t('tpl_project_wa') },
  ];

  const emailButton = (href: string, label: string, primary = false, aria?: string) => (
    <Button key="e" href={href} variant={primary ? 'primary' : 'secondary'} aria-label={aria}>
      {label}
    </Button>
  );
  const waButton = (href: string, label: string, primary = false, aria?: string) => (
    <Button key="w" href={href} variant={primary ? 'primary' : 'secondary'} aria-label={aria}>
      {label}
    </Button>
  );

  return (
    <Container className="pb-(--section) pt-[clamp(1.5rem,1rem+2vw,3rem)]">
      <header className="max-w-doc">
        <h1 className="text-balance font-heading text-display text-ink">{t('subtitle')}</h1>
        <p className="mt-5 inline-flex items-baseline gap-2.5 text-body text-ink">
          <span aria-hidden="true" className="inline-block size-2 shrink-0 rounded-full bg-live" />
          {profile.availability}
        </p>
        {/* 03's reply_line with the live time; body_v2 until the time is known (globals.css .clock-line) */}
        <div className="clock-line mt-2 max-w-measure text-body text-prose">
          <p className="clock-live">{t.rich('reply_line', { clock: () => <LocalTime locale={locale} /> })}</p>
          <p className="clock-static">{t('body_v2')}</p>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          {idFirst
            ? [waButton(wa, t('whatsapp_cta'), true), emailButton(mailto, t('email_me'))]
            : [emailButton(mailto, t('email_me'), true), waButton(wa, t('whatsapp_cta'))]}
        </div>
      </header>

      <dl className="mt-12 border-t border-ink">
        {channels.map((c) => (
          <div
            key={c.key}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 border-b border-line py-3 sm:min-h-16 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]"
          >
            <dt className="col-start-1 row-start-1 text-label font-medium text-subtle">{c.term}</dt>
            <dd className="col-start-1 row-start-2 min-w-0 sm:col-start-2 sm:row-start-1">{c.value}</dd>
            {c.side && <dd className={c.sideClass}>{c.side}</dd>}
          </div>
        ))}
      </dl>

      <section aria-labelledby="drafts" className="mt-16">
        <h2 id="drafts" className="font-heading text-h2 font-normal text-ink">{t('templates_title')}</h2>
        <p className="mt-2 max-w-measure text-body text-muted">{t('tpl_hint')}</p>
        <div className="mt-6 grid gap-x-(--col-gap) gap-y-10 md:grid-cols-2">
          {templates.map((x) => {
            const viaEmail = emailButton(
              mailtoHref(x.subject, x.body),
              t('email_label'),
              false,
              t('tpl_aria', { channel: t('email_label'), template: x.title })
            );
            const viaWa = waButton(
              whatsappHref(x.wa),
              t('whatsapp_label'),
              false,
              t('tpl_aria', { channel: t('whatsapp_label'), template: x.title })
            );
            return (
              <div key={x.key} className="border-t border-ink pt-4">
                <h3 className="font-heading text-h4 text-ink">{x.title}</h3>
                <p className="mt-2 text-body text-prose">{x.note}</p>
                <div className="mt-4 flex flex-wrap gap-3">{idFirst ? [viaWa, viaEmail] : [viaEmail, viaWa]}</div>
              </div>
            );
          })}
        </div>
      </section>
    </Container>
  );
}
