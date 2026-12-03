import { Link } from 'react-router-dom';
import { FileText, Scale, ShieldCheck } from 'lucide-react';
import usePageMeta from '../hooks/usePageMeta';

const POLICY_CONTENT = {
  guidelines: {
    metaTitle: 'Community Guidelines',
    metaDescription:
      'Originality rules, WIP process standards, respectful critique guidelines, and fair voting policies for SketchStartup artists.',
    eyebrow: 'Community Standards',
    title: 'Community Guidelines',
    updated: 'December 2026',
    icon: ShieldCheck,
    intro:
      'SketchStartup is built on trust, original craftsmanship, and constructive encouragement. Every member agrees to follow these standards when submitting artwork, voting, or commenting.',
    sections: [
      {
        heading: '1. Original Human Artwork Only',
        points: [
          'Submit only artwork that you personally sketched, painted, sculpted, or illustrated.',
          'Do not upload stolen art, uncredited copies, or AI-generated images disguised as hand-drawn or painted work.',
          'Uploading 1–2 Work-in-Progress (WIP) sketch or layer photos is strongly encouraged and helps moderators verify authenticity faster.',
        ],
      },
      {
        heading: '2. Respectful & Constructive Feedback',
        points: [
          'Keep comments helpful, specific, and respectful—focus on composition, lighting, technique, or storytelling.',
          'Harassment, hate speech, personal attacks, spam links, and self-promotion spam in other artists’ comment threads are strictly prohibited.',
          'If you spot inappropriate content or comments, use the Report button so moderators can review it promptly.',
        ],
      },
      {
        heading: '3. Fair Challenge Voting',
        points: [
          'Every logged-in user gets one verified vote per artwork. Creating fake duplicate accounts or attempting to manipulate votes results in disqualification and account suspension.',
          'You are welcome to share your official Story Card and portfolio link on social media to invite genuine supporters to view and vote.',
          'Only moderator-approved entries submitted before the challenge deadline are eligible for rankings and verifiable certificates.',
        ],
      },
      {
        heading: '4. Safe-for-Work Showcase',
        points: [
          'Avoid sexually explicit content, graphic gore, or depictions promoting self-harm or illegal acts.',
          'Moderators reserve the right to reject or remove submissions that violate these standards.',
        ],
      },
    ],
  },
  privacy: {
    metaTitle: 'Privacy Policy',
    metaDescription:
      'How SketchStartup collects, stores, and protects your account information, uploaded artworks, and private inquiries.',
    eyebrow: 'Data & Privacy',
    title: 'Privacy Policy',
    updated: 'December 2026',
    icon: FileText,
    intro:
      'We collect only the minimum information required to operate your artist portfolio, verify fair voting, deliver notifications, and keep the community safe.',
    sections: [
      {
        heading: '1. Information We Collect',
        points: [
          'Account Data: Your email address, display name, optional profile photo, and authentication identifiers managed securely through Google Firebase Authentication.',
          'Portfolio & Content Data: Artworks, WIP process photos, titles, descriptions, tags, collections, comments, and optional profile fields (bio, specialty, location, website link, @username).',
          'Activity Data: Votes cast, saved artworks, reports submitted, commission inquiries, and anonymized artwork view counts.',
        ],
      },
      {
        heading: '2. Public vs. Private Information',
        points: [
          'Public: Approved artworks, artist display name, @username, bio, specialty, portfolio collections, comments, challenge leaderboards, and issued certificate verification pages (/verify/:certId).',
          'Private: Your Saved Artworks board, Notification Center, pending/rejected submissions, and Commission Inquiries inbox are accessible only to you (and platform moderators where necessary for safety).',
        ],
      },
      {
        heading: '3. Third-Party Infrastructure',
        points: [
          'Firebase (Google Cloud): Powers secure authentication, Firestore database storage, and hosting.',
          'Cloudinary: Stores and delivers optimized artwork, avatar, and challenge banner images.',
          'We never sell your personal information or email address to third-party advertisers.',
        ],
      },
      {
        heading: '4. Your Choices & Control',
        points: [
          'You can edit your profile details, commission availability, collections, and @username at any time from your portfolio page.',
          'You can delete your own comments, collections, saved items, notifications, and received commission inquiries directly inside the app.',
        ],
      },
    ],
  },
  terms: {
    metaTitle: 'Terms of Service',
    metaDescription:
      'Artist copyright ownership, acceptable platform use, challenge rules, and commission disclaimers for SketchStartup.',
    eyebrow: 'Platform Terms',
    title: 'Terms of Service',
    updated: 'December 2026',
    icon: Scale,
    intro:
      'By creating an account or using SketchStartup, you agree to the following terms governing artwork ownership, community conduct, challenges, and commissions.',
    sections: [
      {
        heading: '1. You Own 100% of Your Art',
        points: [
          'Artists retain full copyright and intellectual property ownership of every artwork they upload to SketchStartup.',
          'By submitting artwork, you grant SketchStartup a non-exclusive, royalty-free license solely to display, optimize, and promote your work on the platform (including leaderboards, Spotlights, and shareable Story/Certificate cards) with full artist attribution.',
        ],
      },
      {
        heading: '2. Content Responsibility & Moderation',
        points: [
          'You confirm that any image or text you upload is your own original work or that you hold all necessary permissions to share it.',
          'Administrators may approve, reject, or permanently remove artworks, comments, or accounts that breach Community Guidelines, copyright law, or fair-voting integrity.',
        ],
      },
      {
        heading: '3. Challenges & Certificates',
        points: [
          'Challenge rankings are determined by verified community votes with earlier approved submission timestamp as tie-breaker.',
          'Official certificates are issued after a challenge closes and may be revoked if an entry is later proven to be plagiarized or fraudulent.',
        ],
      },
      {
        heading: '4. Commissions Disclaimer',
        points: [
          'SketchStartup provides the "Open for Commissions" badge and inquiry form solely as an introduction tool between clients and artists.',
          'SketchStartup is not a party to any commission agreement, pricing, delivery schedule, or payment transaction between users.',
        ],
      },
    ],
  },
};

const POLICY_TABS = [
  { key: 'guidelines', to: '/guidelines', label: 'Community Guidelines' },
  { key: 'privacy', to: '/privacy', label: 'Privacy Policy' },
  { key: 'terms', to: '/terms', label: 'Terms of Service' },
];

export default function PolicyPage({ policyKey = 'guidelines' }) {
  const doc = POLICY_CONTENT[policyKey] || POLICY_CONTENT.guidelines;
  const Icon = doc.icon;

  usePageMeta({
    title: doc.metaTitle,
    description: doc.metaDescription,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Quick Policy Switcher */}
      <div className="mb-8 flex flex-wrap gap-2">
        {POLICY_TABS.map((tab) => (
          <Link
            key={tab.key}
            to={tab.to}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
              policyKey === tab.key
                ? 'bg-accent-violet text-white shadow-glow'
                : 'border border-surface-border bg-surface text-ink-secondary hover:border-accent-violet/50 hover:text-ink-primary'
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <article className="card-surface p-6 sm:p-10">
        <div className="border-b border-surface-border pb-6">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent-gold">
            <Icon className="h-3.5 w-3.5" />
            {doc.eyebrow}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-ink-primary sm:text-4xl">
            {doc.title}
          </h1>
          <p className="mt-2 text-xs text-ink-muted">Last updated: {doc.updated}</p>
          <p className="mt-4 text-sm leading-relaxed text-ink-secondary">{doc.intro}</p>
        </div>

        <div className="mt-8 space-y-8">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-lg font-bold text-ink-primary">{section.heading}</h2>
              <ul className="mt-3 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-ink-secondary">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}