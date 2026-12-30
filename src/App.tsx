import { useState } from 'react';
import {
  MessageSquare,
  Phone,
  ArrowUpRight,
  Clock,
  MapPin,
  Mail,
} from 'lucide-react';
import { Header } from './components/Header';
import { ResilientImage } from './components/ResilientImage';
import { InquiryForm } from './components/InquiryForm';
import { AssistantDrawer, AssistantTab } from './components/AssistantDrawer';
import {
  ACADEMIC_PROGRAMS,
  ADMISSION_STEPS,
  ATHLETICS_FEATURE,
  CAMPUS_SPACES,
  HERO_MEDIA,
  SAMPLE_FEES,
  SCHOOL_PROFILE,
} from './data/schoolData';

type DivisionFilter = 'all' | 'early-years' | 'primary' | 'middle' | 'senior';

const DIVISION_TABS: Array<{ id: DivisionFilter; label: string }> = [
  { id: 'all', label: 'All Divisions' },
  { id: 'early-years', label: 'Early Years' },
  { id: 'primary', label: 'Primary' },
  { id: 'middle', label: 'Middle Years' },
  { id: 'senior', label: 'Senior Secondary' },
];

export default function App() {
  const [deskOpen, setDeskOpen] = useState(false);
  const [deskTab, setDeskTab] = useState<AssistantTab>('chat');
  const [divisionFilter, setDivisionFilter] = useState<DivisionFilter>('all');

  const openDesk = (tab: AssistantTab) => {
    setDeskTab(tab);
    setDeskOpen(true);
  };

  const visiblePrograms =
    divisionFilter === 'all'
      ? ACADEMIC_PROGRAMS
      : ACADEMIC_PROGRAMS.filter((p) => p.id === divisionFilter);

  return (
    <div id="top" className="min-h-screen bg-[#FAFAF8] text-[#181A1F] flex flex-col">
      <Header onOpenDesk={openDesk} />

      <main className="flex-1">
        {/* Hero Section: Balanced 2-Column Split */}
        <section id="about" className="max-w-7xl mx-auto px-6 lg:px-10 pt-10 lg:pt-16 pb-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-sm text-[#565A64] flex flex-wrap items-center gap-2">
                  <span className="font-medium text-[#9A7434]">{SCHOOL_PROFILE.instagramHandle}</span>
                  <span aria-hidden="true">·</span>
                  <span>Interactive Demo Prospectus</span>
                </p>

                <h1 className="mt-5 font-serif text-[clamp(2.4rem,4.4vw,3.85rem)] font-medium leading-[1.08] tracking-tight text-[#162B49]">
                  {SCHOOL_PROFILE.tagline}
                </h1>

                <p className="mt-6 text-base lg:text-[17px] leading-[1.68] text-[#565A64] max-w-xl">
                  {SCHOOL_PROFILE.description}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => openDesk('chat')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#162B49] hover:bg-[#0F1F36] rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#162B49]"
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" />
                    <span>Chat with AI Advisor</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDesk('voice')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-[#162B49] bg-white hover:bg-[#F2F1EC] border border-[#E2E0D8] rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#162B49]"
                  >
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Start Live Voice Call</span>
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-[#E2E0D8] flex flex-wrap items-center justify-between gap-4 text-sm">
                <a
                  href={SCHOOL_PROFILE.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#162B49] hover:text-[#9A7434] transition-colors"
                >
                  <span>Visit {SCHOOL_PROFILE.instagramHandle} on Instagram</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <span className="text-[#565A64]">Sample Academic Year 2026–27</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] sm:min-h-[380px] lg:min-h-[460px] rounded-lg overflow-hidden bg-[#ECEAE2]">
                <ResilientImage
                  src={HERO_MEDIA.image}
                  alt={HERO_MEDIA.alt}
                  loading="eager"
                  className="w-full h-full lg:h-full object-cover object-center"
                />
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Hairline Strip Below Hero Split */}
          <div className="mt-12 lg:mt-14 pt-8 border-t border-[#E2E0D8] grid grid-cols-2 lg:grid-cols-4 gap-8">
            {SCHOOL_PROFILE.stats.map((stat) => (
              <div key={stat.label}>
                <p className="text-xs font-medium text-[#565A64]">{stat.label}</p>
                <p className="font-serif text-2xl font-medium text-[#162B49] mt-1.5 tabular-nums">
                  {stat.value}
                </p>
                <p className="text-xs text-[#565A64] mt-1">{stat.note}</p>
              </div>
            ))}
          </div>

          {/* Quiet Transparent Demo Note */}
          <div className="mt-10 px-5 py-4 bg-[#F2F1EC] rounded-md text-xs sm:text-sm text-[#565A64] leading-relaxed">
            {SCHOOL_PROFILE.demoNotice}
          </div>
        </section>

        {/* Section 01: Academics & Divisions */}
        <section
          id="academics"
          className="border-t border-[#E2E0D8] bg-white py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-[#E2E0D8]">
              <div className="max-w-2xl">
                <p className="text-sm font-medium text-[#9A7434]">01. Academics</p>
                <h2 className="mt-2 font-serif text-3xl lg:text-4xl font-medium tracking-tight text-[#162B49]">
                  Structured progression from early years through senior honours
                </h2>
              </div>

              {/* Interactive Segmented Filter Bar */}
              <div
                className="flex items-center gap-1 p-1 bg-[#F2F1EC] rounded-lg overflow-x-auto max-w-full"
                role="tablist"
                aria-label="Filter academic divisions"
              >
                {DIVISION_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={divisionFilter === tab.id}
                    onClick={() => setDivisionFilter(tab.id)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      divisionFilter === tab.id
                        ? 'bg-white text-[#162B49] shadow-sm'
                        : 'text-[#565A64] hover:text-[#181A1F]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
              {visiblePrograms.map((program) => (
                <article
                  key={program.id}
                  className="flex flex-col justify-between pb-8 border-b border-[#E2E0D8]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#565A64] tabular-nums">
                      <span className="font-semibold text-[#162B49]">{program.index}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.grades}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.ages}</span>
                      <span aria-hidden="true">·</span>
                      <span>{program.schedule}</span>
                    </div>

                    <h3 className="mt-3 font-serif text-2xl font-medium text-[#162B49]">
                      {program.title}
                    </h3>

                    <p className="mt-3 text-[15px] leading-relaxed text-[#565A64] max-w-xl">
                      {program.summary}
                    </p>
                  </div>

                  <p className="mt-5 text-xs sm:text-sm text-[#181A1F]">
                    {program.focusAreas.join('  ·  ')}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Section 02: Campus Spaces & Athletics */}
        <section id="campus" className="border-t border-[#E2E0D8] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#9A7434]">02. Campus &amp; Facilities</p>
              <h2 className="mt-2 font-serif text-3xl lg:text-4xl font-medium tracking-tight text-[#162B49]">
                Spaces built for quiet reading, practical lab work, and daily movement
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-8">
              {CAMPUS_SPACES.map((space) => (
                <article key={space.id} className="flex flex-col">
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#ECEAE2]">
                    <ResilientImage
                      src={space.image}
                      alt={space.alt}
                      fallbackTitle={space.title}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                    />
                  </div>
                  <p className="mt-4 text-xs text-[#565A64]">{space.wing}</p>
                  <h3 className="mt-1 font-serif text-xl font-medium text-[#162B49]">
                    {space.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#565A64]">
                    {space.caption}
                  </p>
                  <p className="mt-3 text-xs text-[#181A1F]">
                    {space.highlights.join(' · ')}
                  </p>
                </article>
              ))}
            </div>

            {/* Athletics Feature Band */}
            <div className="mt-16 pt-12 border-t border-[#E2E0D8] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7">
                <div className="aspect-[16/9] rounded-lg overflow-hidden bg-[#ECEAE2]">
                  <ResilientImage
                    src={ATHLETICS_FEATURE.image}
                    alt={ATHLETICS_FEATURE.alt}
                    fallbackTitle={ATHLETICS_FEATURE.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-5">
                <p className="text-xs text-[#565A64]">{ATHLETICS_FEATURE.wing}</p>
                <h3 className="mt-2 font-serif text-2xl lg:text-3xl font-medium text-[#162B49]">
                  {ATHLETICS_FEATURE.title}
                </h3>
                <p className="mt-4 text-[15px] leading-relaxed text-[#565A64]">
                  {ATHLETICS_FEATURE.caption}
                </p>

                <dl className="mt-6 pt-6 border-t border-[#E2E0D8] space-y-3">
                  {ATHLETICS_FEATURE.metrics.map((m) => (
                    <div key={m.label} className="flex items-baseline justify-between gap-4 text-sm">
                      <dt className="text-[#565A64] shrink-0">{m.label}</dt>
                      <dd className="text-[#181A1F] font-medium text-right tabular-nums">{m.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Section 03: Admissions & Inquiry */}
        <section
          id="admissions"
          className="border-t border-[#E2E0D8] bg-[#F2F1EC] py-16 lg:py-24"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
              <div className="lg:col-span-6 space-y-10">
                <div>
                  <p className="text-sm font-medium text-[#9A7434]">03. Admissions</p>
                  <h2 className="mt-2 font-serif text-3xl lg:text-4xl font-medium tracking-tight text-[#162B49]">
                    A straightforward four-step enrolment journey
                  </h2>
                  <p className="mt-4 text-[15px] leading-relaxed text-[#565A64]">
                    Have an immediate question before booking a visit? Start an instant AI chat or
                    live voice call with our admissions advisor directly from this page.
                  </p>
                </div>

                <div className="space-y-6">
                  {ADMISSION_STEPS.map((step) => (
                    <div
                      key={step.index}
                      className="pb-6 border-b border-[#DCD9CE] last:border-b-0 last:pb-0 flex gap-5"
                    >
                      <span className="font-serif text-xl font-medium text-[#9A7434] tabular-nums shrink-0">
                        {step.index}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-baseline gap-2.5">
                          <h3 className="font-serif text-lg font-medium text-[#162B49]">
                            {step.title}
                          </h3>
                          <span className="text-xs text-[#565A64]">· {step.window}</span>
                        </div>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#565A64]">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Sample Fee Structure Table */}
                <div>
                  <h3 className="font-serif text-xl font-medium text-[#162B49] mb-4">
                    Tuition schedule overview
                  </h3>
                  <div className="overflow-x-auto border-t border-[#DCD9CE]">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#DCD9CE] text-xs text-[#565A64]">
                          <th className="py-3 pr-4 font-medium">Division</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 pl-4 font-medium text-right">Cadence</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DCD9CE]">
                        {SAMPLE_FEES.map((row) => (
                          <tr key={row.division}>
                            <td className="py-3 pr-4 font-medium text-[#181A1F] whitespace-nowrap">
                              {row.division}
                            </td>
                            <td className="py-3 px-4 text-[#565A64]">{row.tuition}</td>
                            <td className="py-3 pl-4 text-[#565A64] text-right tabular-nums whitespace-nowrap">
                              {row.cadence}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 lg:sticky lg:top-24">
                <InquiryForm />
              </div>
            </div>
          </div>
        </section>

        {/* Section 04: Direct Contact & Live Desk CTA */}
        <section id="contact" className="border-t border-[#E2E0D8] bg-[#162B49] text-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-6">
                <p className="text-sm font-medium text-[#E0C186]">04. Speak With Us</p>
                <h2 className="mt-2 font-serif text-3xl lg:text-4xl font-medium tracking-tight text-white">
                  Talk to our admissions desk anytime via chat or live voice
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-white/80 max-w-lg">
                  Explore how families experience Wisdom Crest School with instant typed answers or
                  a natural two-way voice conversation right in the browser.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => openDesk('chat')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-white text-[#162B49] hover:bg-[#F2F1EC] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Open AI Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDesk('voice')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white border border-white/30 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Start Live Call</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 lg:pl-12 space-y-5 text-sm text-white/85">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-[#E0C186]" />
                  <span>{SCHOOL_PROFILE.contact.address}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 mt-0.5 shrink-0 text-[#E0C186]" />
                  <span className="tabular-nums">{SCHOOL_PROFILE.contact.phone}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 mt-0.5 shrink-0 text-[#E0C186]" />
                  <span>{SCHOOL_PROFILE.contact.email}</span>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 mt-0.5 shrink-0 text-[#E0C186]" />
                  <span className="tabular-nums">{SCHOOL_PROFILE.contact.hours}</span>
                </div>
                <div className="pt-4 border-t border-white/15">
                  <a
                    href={SCHOOL_PROFILE.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-white hover:text-[#E0C186] transition-colors"
                  >
                    <span>Instagram · {SCHOOL_PROFILE.instagramHandle}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-[#0F1F36] text-white/70 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif text-sm font-medium text-white">
              {SCHOOL_PROFILE.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>Interactive Demo Website</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#academics" className="hover:text-white transition-colors">
              Academics
            </a>
            <a href="#campus" className="hover:text-white transition-colors">
              Campus
            </a>
            <a href="#admissions" className="hover:text-white transition-colors">
              Admissions
            </a>
            <a
              href={SCHOOL_PROFILE.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              {SCHOOL_PROFILE.instagramHandle}
            </a>
          </div>
        </div>
      </footer>

      {/* Compact Floating Quick Access Dock (hidden while drawer is open) */}
      {!deskOpen && (
        <div className="fixed bottom-4 right-4 z-30 flex items-center gap-1 p-1 bg-white border border-[#E2E0D8] rounded-lg shadow-lg">
          <button
            type="button"
            onClick={() => openDesk('chat')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#181A1F] hover:bg-[#F2F1EC] rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-[#162B49]" />
            <span>AI Chat</span>
          </button>
          <div className="w-px h-5 bg-[#E2E0D8]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => openDesk('voice')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#162B49] hover:bg-[#0F1F36] rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <Phone className="w-4 h-4" />
            <span>Live Call</span>
          </button>
        </div>
      )}

      {/* Admissions Desk Slide-Over Drawer (Chat + Live Voice Call) */}
      <AssistantDrawer
        isOpen={deskOpen}
        activeTab={deskTab}
        onTabChange={setDeskTab}
        onClose={() => setDeskOpen(false)}
      />
    </div>
  );
}
