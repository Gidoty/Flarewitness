import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Notice } from "@/components/ui/notice";
import { CONSENT_VERSION } from "@/lib/witness/schema";

export const metadata: Metadata = { title: "Privacy notice (draft)", description: "What FlareWitness collects when you send a witness report, and what it does not collect. Draft for legal review." };

const SECTIONS: { id: string; title: string; body: string[] }[] = [
  { id: "who", title: "Who runs this site", body: ["FlareWitness is an independent, open-source project. Contact details for questions about this notice will be added before public launch."] },
  { id: "collect", title: "What we collect when you send a report", body: [
    "The flare site you choose, the time you say you saw it, and your answers: whether the flare is burning, the smoke colour, smell and noise.",
    "A photo or voice note, only if you add one. A photo is shrunk on your phone and re-saved, which removes its location and camera data. Photos and voice notes can still show or record people, which is why we ask you not to include faces or names.",
    "The language you used, the version of this notice you agreed to, and the version of the app.",
  ] },
  { id: "not", title: "What we do not collect", body: [
    "Your name, phone number, email address, home address, an account, your phone's GPS position, or any device identifier. We set no cookies and run no advertising or analytics trackers.",
    "To limit abuse we make a one-way, salted hash of your network address. The salt changes every day. We use the hash only to count how many reports come from one connection in an hour. We do not store the address itself. Our hosting provider may keep ordinary server logs that include network addresses.",
  ] },
  { id: "use", title: "Why we collect it and who sees it", body: [
    "To compare what people near a flare see with satellite data. People at FlareWitness check each report before it counts.",
    "The public sees only totals for a site and a month, and only when at least 3 accepted reports exist for that site and month. A single report is never shown. Photos and voice notes are kept private and are not published.",
  ] },
  { id: "where", title: "Where it is stored", body: ["Reports and media are stored with Supabase in London (United Kingdom). The website is hosted on Vercel."] },
  { id: "keep", title: "How long we keep it", body: ["Not yet decided. The retention period will be set with legal review before public launch."] },
  { id: "rights", title: "Your choices", body: [
    "You can choose not to send a report, and you can leave the form at any time before you press Send.",
    "Because reports carry no name or account, we cannot find a report you sent earlier. For that reason we cannot delete one report on request. Do not include anything in a report that you would not want kept.",
  ] },
  { id: "children", title: "Children", body: ["The reporting form is meant for adults. Please do not send reports on behalf of children."] },
  { id: "changes", title: "Changes to this notice", body: [`This is version ${CONSENT_VERSION}. When the notice changes, the version changes, and each report records the version its sender agreed to.`] },
];

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const p = await getTranslations("privacyPage");
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl">{p("title")}</h1>
      <Notice variant="estimate" className="mt-5" title={p("draftTitle")}>{p("draftBody")}</Notice>
      {locale === "pcm" ? <Notice variant="info" className="mt-4" title={p("englishOnlyTitle")}>{p("englishOnly")}</Notice> : null}
      <div className="mt-8 space-y-8">
        {SECTIONS.map((s) => (
          <section key={s.id} aria-labelledby={s.id} className="space-y-3">
            <h2 id={s.id} className="text-2xl">{s.title}</h2>
            {s.body.map((b) => <p key={b}>{b}</p>)}
          </section>
        ))}
      </div>
    </article>
  );
}
