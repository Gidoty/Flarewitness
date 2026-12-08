import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Notice } from "@/components/ui/notice";
import { SourceNotice } from "@/components/ui/source-notice";
import { loadDataMode } from "@/lib/data";
import { MODEL_VERSION, PARAMETERS as P } from "@/lib/generated/parameters";

export const metadata: Metadata = {
  title: "About and method",
  description:
    "How FlareWitness turns satellite detections and community reports into monthly estimates, every assumption we make, and what the estimates cannot tell you.",
};

const ASSUMPTIONS: { name: string; value: string; why: string }[] = [
  { name: "Flare temperature floor", value: `${P.min_flare_temp_k} K`, why: "Detections cooler than this are treated as other heat sources, such as bush fires. Applied only when the source file gives a temperature." },
  { name: "Minimum detections to count as a site", value: `${P.site_min_detection_nights} nights`, why: "A location needs detections on at least this many nights in the whole record before it becomes a site. This removes one-off fires." },
  { name: "Place name distance", value: `${P.place_max_km} km`, why: "A site is named after the nearest place in the gazetteer only if that place is this close. Otherwise it keeps its site code." },
  { name: "Boundary tolerance", value: `${P.boundary_tolerance_deg}° (about 3 km)`, why: "The state boundaries we use are generalised, so sites just outside the line are kept." },
  { name: "Neighbour radius", value: `${P.neighbour_radius_km} km`, why: "A night counts as observed at a site if nearby sites were detected or the site itself was." },
  { name: "Neighbours needed", value: `${P.neighbour_min_sites} sites`, why: "Fewer neighbours than this and the night is marked unobserved, because we cannot tell clear sky from cloud." },
  { name: "Neighbour detection share", value: `${Math.round(P.neighbour_detect_share * 100)}%`, why: "If at least this share of neighbours were detected, the sky was clear, so a missing detection at the site is a real quiet night." },
  { name: "Minimum nights of data in a month", value: `${P.min_file_nights_per_month} nights`, why: "Months with fewer nights of satellite files are not published." },
  { name: "Minimum observable nights for a monthly rate", value: `${P.min_observable_nights} nights`, why: "Below this, we publish no rate and say so." },
  { name: "Baseline window", value: `${P.baseline_months} months`, why: "The comparison period is the trailing twelve months before the month shown." },
  { name: "Minimum observable nights in the baseline", value: `${P.baseline_min_observable_nights} nights`, why: "Without enough baseline nights, no unusual-drop flag is raised." },
  { name: "Confidence interval", value: `95% (z = ${P.ci_z})`, why: "Wilson interval on the share of observable nights with a detection." },
  { name: "Unlit reports needed to corroborate", value: `${P.corroboration_min_unlit_reports} reports`, why: "A satellite drop is marked corroborated only when at least this many witnesses report an unlit flare at the site in that month." },
  { name: "Smallest public witness group", value: `${P.public_min_cell} reports`, why: "Witness counts below this are hidden, to protect the people who made them." },
];

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const mode = await loadDataMode();

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl">About and method</h1>
      <p className="mt-3 text-lg text-ink-2">
        FlareWitness lets people near oil-field gas flares in Rivers and Bayelsa States compare three kinds of evidence
        for each flare site. This page explains how each figure is made, every assumption behind it, and what it cannot
        tell you.
      </p>

      {locale === "pcm" ? <Notice variant="info" className="mt-6" title={t("englishOnlyTitle")}>{t("englishOnly")}</Notice> : null}

      <Notice variant="estimate" className="mt-6" title="Estimates, not verified">
        Every figure here is an estimate with a stated uncertainty. A difference between sources is a question to ask. It
        is not evidence that anyone broke a rule, and we make no claim about any company.
      </Notice>

      <nav aria-label="On this page" className="mt-8 rounded-md border border-line bg-surface p-4 text-sm">
        <p className="font-semibold">On this page</p>
        <ol className="mt-2 grid gap-1 sm:grid-cols-2">
          {[
            ["three-sources", "Three sources"],
            ["satellite", "What the satellite sees"],
            ["monthly", "The monthly figure"],
            ["drop", "The unusual-drop flag"],
            ["witness", "Community reports"],
            ["operator", "Operator figures"],
            ["assumptions", "Every assumption"],
            ["limits", "What this cannot tell you"],
            ["sources", "Data sources and licences"],
            ["references", "References"],
          ].map(([id, label]) => (
            <li key={id}><a className="inline-block min-h-11 py-2.5 text-action underline underline-offset-2" href={`#${id}`}>{label}</a></li>
          ))}
        </ol>
      </nav>

      <div className="mt-10 space-y-12">
        <section aria-labelledby="three-sources" className="space-y-3">
          <h2 id="three-sources" className="text-2xl">Three sources</h2>
          <p>Each site page can show up to three things side by side.</p>
          <ul className="list-disc space-y-2 pl-6">
            <li><strong>Satellite detections.</strong> Heat from flares recorded by the VIIRS Nightfire product, summarised by month.</li>
            <li><strong>Community reports.</strong> What trained witnesses saw, smelled and heard near the site, collected anonymously.</li>
            <li><strong>Operator or regulator figures.</strong> Shown only where an official public source exists. We never estimate or fill in an operator figure. Where none is published, the site shows &ldquo;No operator figure published&rdquo; as a neutral state.</li>
          </ul>
        </section>

        <section aria-labelledby="satellite" className="space-y-3">
          <h2 id="satellite" className="text-2xl">What the satellite sees</h2>
          <p>
            A weather satellite passes over the Niger Delta once a night, at roughly 01:30 local time. Its infrared
            sensors pick up the heat of a burning flare. The Nightfire method fits the heat signal to estimate the
            temperature and size of the hot source (Elvidge et al., 2013). A global survey of gas flaring built on the
            same data is described in Elvidge et al. (2016).
          </p>
          <p>
            A satellite sees heat. It does not see gas. A flare that has gone out and is releasing raw methane gives off
            no heat, so the satellite records it as quiet. Residents can smell and hear it. This gap is the reason
            FlareWitness combines satellite data with community reports.
          </p>
        </section>

        <section aria-labelledby="monthly" className="space-y-3">
          <h2 id="monthly" className="text-2xl">The monthly figure</h2>
          <p>
            On any one night the satellite either detects a flare at a site, sees it quiet, or cannot tell because of
            cloud or a gap in coverage. We cannot read cloud cover directly, so we use a proxy. A night counts as{" "}
            <strong>observable</strong> at a site when the site was detected, or when at least{" "}
            {Math.round(P.neighbour_detect_share * 100)}% of at least {P.neighbour_min_sites} sites within {P.neighbour_radius_km} km
            were detected that night. Other nights are unobserved and are left out, not counted as quiet.
          </p>
          <p>
            The monthly figure is the share of observable nights with a detection, with a 95% Wilson confidence
            interval. Example: a site detected on 9 of 12 observable nights in a month has a rate of 75%, with an
            interval of roughly 47% to 91%. The interval is wide because 12 nights is a small sample, and the page
            shows the width instead of hiding it.
          </p>
          <p>We publish monthly figures only. Nightly records stay internal and are never shown or offered for download.</p>
        </section>

        <section aria-labelledby="drop" className="space-y-3">
          <h2 id="drop" className="text-2xl">The unusual-drop flag</h2>
          <p>
            For each month we compute a baseline from the trailing {P.baseline_months} months. The flag is raised when
            the whole confidence interval for the month sits below the whole interval for the baseline. It means the
            site was detected much less often than usual. It does not say why. A flare can be shut down for repairs,
            turned off because production stopped, or have gone out while gas keeps venting.
          </p>
          <p>The flag is a prompt to look closer, and the map labels it that way.</p>
        </section>

        <section aria-labelledby="witness" className="space-y-3">
          <h2 id="witness" className="text-2xl">Community reports</h2>
          <p>
            Witnesses record whether the flare was lit, the smoke colour, smell, noise and time, with an optional photo
            or voice note. Reports are anonymous by default. We store a location no finer than the site, with site
            centroids rounded to 0.01 degrees, and we show locations to roughly 1 km at most.
          </p>
          <p>
            A satellite drop is marked <strong>corroborated</strong> only when at least {P.corroboration_min_unlit_reports}{" "}
            witnesses reported an unlit flare at that site in the same month. One report is shown as a report, not as
            confirmation. Witness counts below {P.public_min_cell} are hidden. Demonstration reports are always labelled
            &ldquo;Test data&rdquo;.
          </p>
        </section>

        <section aria-labelledby="operator" className="space-y-3">
          <h2 id="operator" className="text-2xl">Operator figures and the discrepancy score</h2>
          <p>
            The discrepancy score compares a satellite estimate of flared gas volume with the volume an operator
            reports. Two conditions apply.
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>Operator figures appear only where an official public source exists, with operator names exactly as the source prints them. We do not estimate missing figures.</li>
            <li>The satellite data licence does not allow us to publish volume or CO2 estimates for the current or previous year, unless the data provider has already published that year. Because the score depends on volume, it is withheld for those years. Until the licence conditions change, FlareWitness shows detection-based figures only.</li>
          </ul>
          <p>Where the score is withheld, the site says so and gives the reason.</p>
        </section>

        <section aria-labelledby="assumptions" className="space-y-4">
          <h2 id="assumptions" className="text-2xl">Every assumption</h2>
          <p>
            These are the settings used by model version <code className="rounded bg-sunken px-1">{MODEL_VERSION}</code>. They are read from
            the engine, so this list cannot drift from the code. Each published file records a hash of these values.
            Changing any of them is a model change and gets a new version.
          </p>
          <dl className="divide-y divide-line rounded-md border border-line bg-surface">
            {ASSUMPTIONS.map((a) => (
              <div key={a.name} className="grid gap-1 p-4 sm:grid-cols-[14rem_1fr] sm:gap-4">
                <dt className="font-semibold">{a.name}<span className="mt-0.5 block font-normal text-ink-2">{a.value}</span></dt>
                <dd className="text-ink-2">{a.why}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="limits" className="space-y-3">
          <h2 id="limits" className="text-2xl">What this cannot tell you</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li><strong>Heat is not methane.</strong> The satellite cannot measure gas that is vented without burning.</li>
            <li><strong>One pass a night.</strong> A flare that goes out at 03:00 and relights by dawn is not seen.</li>
            <li><strong>Cloud is a guess.</strong> Our observable-night proxy is an approximation. In the wet season, cloud can leave few observable nights, and many months will show no rate.</li>
            <li><strong>Site locations are approximate.</strong> Detections are matched to sites by position, and the boundary data is generalised.</li>
            <li><strong>Small samples.</strong> Community reports are sparse in most places. Absence of reports is not evidence of absence.</li>
            <li><strong>No volumes for recent years.</strong> See above. This is a licence condition, not a modelling choice.</li>
            <li><strong>Not a legal finding.</strong> Nothing here is a verdict about any operator.</li>
          </ul>
          <p>If you find an error, tell us. The source code and the model parameters are public.</p>
        </section>

        <section aria-labelledby="sources" className="space-y-3">
          <h2 id="sources" className="text-2xl">Data sources and licences</h2>
          <ul className="list-disc space-y-2 pl-6">
            <li><strong>VIIRS Nightfire</strong>, from the Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines. Used under the VIIRS Nightfire Academic Licence. We publish only our own monthly summaries, never the raw records.</li>
            <li><strong>NASA VIIRS near-real-time active fire data</strong> may be used as a fallback. It shows where and when a fire burns, but not flare temperature or gas volume, so anything built on it is labelled a lower-detail source.</li>
            <li><strong>State boundaries</strong> from Natural Earth (public domain), generalised.</li>
            <li><strong>Community reports</strong> collected by FlareWitness.</li>
          </ul>
          <p>
            FlareWitness is independent. Naming the Earth Observation Group and the Colorado School of Mines credits the
            data source and does not mean they endorse this project.
          </p>
          <SourceNotice mode={mode} className="rounded-md border border-line bg-sunken p-3" />
        </section>

        <section aria-labelledby="references" className="space-y-3">
          <h2 id="references" className="text-2xl">References</h2>
          <ul className="space-y-3 text-ink-2">
            <li>Elvidge, C.D., et al. (2013). VIIRS Nightfire: Satellite pyrometry at night. <i>Remote Sensing</i>, 5(9), 4423&ndash;4449.{" "}<a className="text-action underline underline-offset-2" href="https://doi.org/10.3390/rs5094423">https://doi.org/10.3390/rs5094423</a></li>
            <li>Elvidge, C.D., et al. (2016). Methods for global survey of natural gas flaring from Visible Infrared Imaging Radiometer Suite data. <i>Energies</i>, 9(1), 14.{" "}<a className="text-action underline underline-offset-2" href="https://doi.org/10.3390/en9010014">https://doi.org/10.3390/en9010014</a></li>
          </ul>
          <p className="text-sm text-ink-3">The citations and DOIs are as given in the VIIRS Nightfire Academic Licence.</p>
        </section>
      </div>
    </article>
  );
}
