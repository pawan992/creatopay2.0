import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Briefcase,
  Compass,
  Heart,
  Layers,
  Palette,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
} from 'lucide-react';
import usePageMeta from '../hooks/usePageMeta';

const PILLARS = [
  {
    icon: Palette,
    title: 'Artist-First Portfolios',
    description:
      'Claim a custom /@username portfolio URL, curate themed artwork collections, showcase WIP process sliders, and let visitors explore your auto-extracted color palettes.',
    accent: 'text-accent-violet',
  },
  {
    icon: Trophy,
    title: 'Transparent Art Challenges',
    description:
      'Compete in curated community challenges with database-enforced one-vote-per-user fairness, clear tie-breakers, and official leaderboards.',
    accent: 'text-accent-gold',
  },
  {
    icon: Award,
    title: 'QR-Verifiable Certificates',
    description:
      'Winners and approved challenge participants receive high-resolution downloadable certificates backed by a public /verify credential page.',
    accent: 'text-emerald-400',
  },
  {
    icon: Briefcase,
    title: 'Zero-Fee Commissions',
    description:
      'Turn on Open for Commissions on your portfolio to receive direct client briefs in your private inbox without platform middlemen or hidden cuts.',
    accent: 'text-accent-gold',
  },
  {
    icon: BarChart3,
    title: 'Creator Analytics Studio',
    description:
      'Track real artwork views, verified votes, category performance, and earned certificates from a single distraction-free Creator Studio.',
    accent: 'text-sky-400',
  },
  {
    icon: ShieldCheck,
    title: 'Human-Moderated Quality',
    description:
      'Every submission is reviewed before going public. WIP process proof photos and community reporting keep the gallery authentic and spam-free.',
    accent: 'text-accent-violet',
  },
];

export default function AboutPage() {
  usePageMeta({
    title: 'About SketchStartup',
    description:
      'Learn how SketchStartup empowers independent artists with custom portfolios, fair community challenges, verifiable certificates, and creator analytics.',
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="card-surface relative overflow-hidden p-8 sm:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent-violet/20 blur-[100px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-accent-gold/10 blur-[100px]"
        />

        <div className="relative max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/40 bg-accent-violet/15 px-3.5 py-1 text-xs font-semibold text-accent-violet">
            <Sparkles className="h-3.5 w-3.5" />
            Built for Visual Creators
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink-primary sm:text-5xl">
            A Dedicated Home Where Original Art Gets Real Recognition.
          </h1>
          <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
            SketchStartup was created to give sketch artists, painters, illustrators, and digital
            creators a focused space beyond noisy social algorithms. Here, your craft is presented
            cleanly, judged fairly by a real community, and backed by verifiable credentials you can
            share anywhere.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/submit" className="btn-primary">
              <Upload className="h-4 w-4" />
              Submit Your Artwork
            </Link>
            <Link to="/challenges" className="btn-gold">
              <Trophy className="h-4 w-4" />
              Explore Challenges
            </Link>
            <Link to="/explore" className="btn-secondary">
              <Compass className="h-4 w-4" />
              Browse Gallery
            </Link>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="mt-16">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent-gold">
            What Makes SketchStartup Different
          </p>
          <h2 className="mt-1 text-2xl font-bold text-ink-primary sm:text-3xl">
            Designed Around Craft, Fairness &amp; Growth
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="card-surface p-6">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-surface-border bg-canvas">
                  <Icon className={`h-5 w-5 ${item.accent}`} />
                </span>
                <h3 className="mt-4 text-base font-bold text-ink-primary">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="mt-16 rounded-3xl border border-surface-border bg-surface p-6 sm:p-10">
        <h2 className="text-2xl font-bold text-ink-primary">How SketchStartup Works</h2>
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-surface-border bg-canvas/60 p-5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-violet/20 text-xs font-extrabold text-accent-violet">
              01
            </span>
            <h3 className="mt-3 text-sm font-bold text-ink-primary">Build Your Portfolio</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Sign up in seconds with Google or email, claim your custom @username link, and upload
              original artworks with optional WIP process shots.
            </p>
          </div>

          <div className="rounded-2xl border border-surface-border bg-canvas/60 p-5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent-gold/20 text-xs font-extrabold text-accent-gold">
              02
            </span>
            <h3 className="mt-3 text-sm font-bold text-ink-primary">Compete &amp; Get Feedback</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Join active challenges or tackle the Daily Sketch Prompt. Earn verified votes, receive
              constructive comments, and climb live leaderboards.
            </p>
          </div>

          <div className="rounded-2xl border border-surface-border bg-canvas/60 p-5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/20 text-xs font-extrabold text-emerald-300">
              03
            </span>
            <h3 className="mt-3 text-sm font-bold text-ink-primary">Share &amp; Grow</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
              Download 9:16 Instagram Story cards, share QR-verifiable challenge certificates on
              LinkedIn, and accept direct commission inquiries.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-surface-border pt-6 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-2">
            <Layers className="h-4 w-4 text-accent-violet" />
            Want to read our originality and moderation standards?
          </span>
          <div className="flex flex-wrap gap-3">
            <Link to="/guidelines" className="font-semibold text-accent-gold hover:underline">
              Community Guidelines
            </Link>
            <Link to="/privacy" className="font-semibold text-ink-primary hover:text-accent-violet">
              Privacy Policy
            </Link>
            <Link to="/terms" className="font-semibold text-ink-primary hover:text-accent-violet">
              Terms of Service
            </Link>
          </div>
        </div>
      </section>

      {/* Bottom Note */}
      <div className="mt-12 text-center text-xs text-ink-muted">
        <p className="inline-flex items-center gap-1.5">
          Made with <Heart className="h-3.5 w-3.5 text-accent-violet" /> for artists who value
          original craft.
        </p>
      </div>
    </div>
  );
}