import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Briefcase,
  Clock,
  ExternalLink,
  Eye,
  Heart,
  Image as ImageIcon,
  Layers,
  Palette,
  RefreshCw,
  ShieldCheck,
  Trophy,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCreatorStudioAnalytics } from '../services/analyticsService';
import { getThumbnailUrl } from '../utils/cloudinaryOptimize';
import CertificateModal from '../components/challenge/CertificateModal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorMessage from '../components/common/ErrorMessage';

function formatShortDate(timestamp) {
  if (!timestamp) return '—';
  const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function CreatorStudioPage() {
  const { user, userProfile } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCertificate, setActiveCertificate] = useState(null);

  const loadAnalytics = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    setError('');
    try {
      const data = await getCreatorStudioAnalytics(user.uid);
      setAnalytics(data);
    } catch (err) {
      console.error('Creator Studio load error:', err);
      setError('Unable to load your Creator Studio analytics right now.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const portfolioPath = userProfile?.username
    ? `/@${userProfile.username}`
    : `/artist/${user?.uid}`;

  if (loading) {
    return <LoadingSpinner fullScreen label="Loading your Creator Studio..." />;
  }

  if (error || !analytics) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorMessage message={error} onRetry={loadAnalytics} />
      </div>
    );
  }

  const { summary, categoryStats, topArtworks, certificates, pendingArtworks } = analytics;
  const maxCategoryVotes = Math.max(1, ...categoryStats.map((c) => c.votes));

  const kpiCards = [
    {
      label: 'Total Artwork Views',
      value: summary.totalViews,
      subtext: `Across ${summary.approvedCount} live ${summary.approvedCount === 1 ? 'piece' : 'pieces'}`,
      icon: Eye,
      accent: 'text-sky-400',
    },
    {
      label: 'Total Verified Votes',
      value: summary.totalVotes,
      subtext: `Avg ${summary.avgVotesPerArtwork} votes per artwork`,
      icon: Heart,
      accent: 'text-accent-violet',
    },
    {
      label: 'Approved Artworks',
      value: summary.approvedCount,
      subtext: `${summary.pendingCount} pending review`,
      icon: ImageIcon,
      accent: 'text-emerald-400',
    },
    {
      label: 'Official Certificates',
      value: summary.certificatesCount,
      subtext: `${summary.challengeEntriesCount} challenge ${summary.challengeEntriesCount === 1 ? 'entry' : 'entries'}`,
      icon: Award,
      accent: 'text-accent-gold',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-violet/40 bg-accent-violet/10 px-3 py-1 text-xs font-semibold text-accent-violet">
            <BarChart3 className="h-3.5 w-3.5" />
            Creator Analytics Studio
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-ink-primary sm:text-4xl">
            Welcome, {userProfile?.displayName || user?.displayName || 'Artist'}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Track your real artwork views, verified votes, challenge awards, and portfolio growth.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={loadAnalytics} className="btn-secondary py-2 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link to={portfolioPath} className="btn-secondary py-2 text-xs">
            View Portfolio
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link to="/submit" className="btn-primary py-2 text-xs">
            <Upload className="h-3.5 w-3.5" />
            Submit Artwork
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-secondary">{card.label}</span>
                <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} />
              </div>
              <p className="mt-3 text-3xl font-extrabold text-ink-primary">{card.value}</p>
              <p className="mt-1.5 text-[11px] text-ink-muted">{card.subtext}</p>
            </div>
          );
        })}
      </section>

      {/* Commission Inquiries Alert Strip */}
      {summary.totalInquiries > 0 && (
        <section className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent-gold/40 bg-accent-gold/5 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-gold/15 text-accent-gold">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-ink-primary">
                Commission Inbox: {summary.openInquiries} New / {summary.totalInquiries} Total
              </p>
              <p className="text-xs text-ink-secondary">
                Respond promptly to interested clients directly from your portfolio inquiries tab.
              </p>
            </div>
          </div>
          <Link to={`${portfolioPath}?tab=inquiries`} className="btn-gold py-2 text-xs">
            Open Commission Inbox
          </Link>
        </section>
      )}

      {/* Main Analytics Grid: Category Breakdown + Certificates Vault */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Category Performance Chart */}
        <section className="card-surface p-6 lg:col-span-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink-primary">
              <Layers className="h-4 w-4 text-accent-violet" />
              Category Performance
            </h2>
            <span className="text-xs text-ink-muted">Votes &amp; Views</span>
          </div>

          {categoryStats.length === 0 ? (
            <div className="rounded-xl border border-dashed border-surface-border py-10 text-center text-xs text-ink-muted">
              Publish approved artworks to see category-wise engagement bars here.
            </div>
          ) : (
            <div className="space-y-4">
              {categoryStats.map((row) => {
                const barWidth = Math.max(8, Math.round((row.votes / maxCategoryVotes) * 100));
                return (
                  <div key={row.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink-primary">
                        {row.category}{' '}
                        <span className="font-normal text-ink-muted">({row.count})</span>
                      </span>
                      <span className="text-ink-secondary">
                        <strong className="text-ink-primary">{row.votes}</strong> votes &bull;{' '}
                        {row.views} views
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-elevated">
                      <div
                        style={{ width: `${row.votes > 0 ? barWidth : 4}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-accent-violet to-accent-gold transition-all duration-300"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pending Queue Summary */}
          {pendingArtworks.length > 0 && (
            <div className="mt-6 border-t border-surface-border pt-5">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent-gold">
                <Clock className="h-3.5 w-3.5" />
                Awaiting Moderation ({pendingArtworks.length})
              </p>
              <div className="space-y-2">
                {pendingArtworks.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    to={`/artwork/${item.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-surface-border bg-canvas/60 px-3 py-2 text-xs hover:border-accent-violet/50"
                  >
                    <span className="truncate font-medium text-ink-primary">{item.title}</span>
                    <span className="shrink-0 rounded-full bg-accent-gold/15 px-2 py-0.5 text-[10px] font-semibold text-accent-gold">
                      Pending
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Official Verifiable Certificates Vault */}
        <section className="card-surface p-6 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink-primary">
              <Award className="h-4 w-4 text-accent-gold" />
              Your Official Certificates ({certificates.length})
            </h2>
            <Link
              to="/challenges"
              className="text-xs font-semibold text-accent-violet hover:text-accent-gold"
            >
              Join Challenges &rarr;
            </Link>
          </div>

          {certificates.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No certificates issued yet"
              description="Participate in official SketchStartup challenges. Once a challenge closes and results are published, your verifiable certificate appears here."
              action={
                <Link to="/challenges" className="btn-gold">
                  Browse Active Challenges
                </Link>
              }
            />
          ) : (
            <div className="space-y-3.5">
              {certificates.map((cert) => {
                const isWinner = cert.rank && cert.rank <= 3;
                return (
                  <article
                    key={cert.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                      isWinner
                        ? 'border-accent-gold/40 bg-accent-gold/5'
                        : 'border-surface-border bg-canvas/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            isWinner
                              ? 'bg-accent-gold/20 text-accent-gold'
                              : 'bg-accent-violet/20 text-accent-violet'
                          }`}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {cert.awardTitle}
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted">
                          {cert.certId || cert.id}
                        </span>
                      </div>
                      <h3 className="truncate text-sm font-bold text-ink-primary">
                        {cert.challengeTitle}
                      </h3>
                      <p className="text-xs text-ink-secondary">
                        Artwork: <strong className="text-ink-primary">{cert.artworkTitle}</strong>{' '}
                        &bull; Rank #{cert.rank} of {cert.totalEntries} &bull; {cert.voteCount ?? 0}{' '}
                        votes
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveCertificate(cert)}
                        className="btn-gold py-1.5 text-xs"
                      >
                        <Award className="h-3.5 w-3.5" />
                        Certificate PNG
                      </button>
                      <Link
                        to={`/verify/${cert.certId || cert.id}`}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Verify Link
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Top Performing Artworks Table */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-ink-primary">Top Performing Artworks</h2>
          <span className="text-xs text-ink-muted">Ranked by verified votes &amp; views</span>
        </div>

        {topArtworks.length === 0 ? (
          <EmptyState
            icon={Palette}
            title="No approved artworks to analyze yet"
            description="Submit your artwork and once approved, detailed performance metrics will appear here."
            action={
              <Link to="/submit" className="btn-primary">
                Submit Your First Artwork
              </Link>
            }
          />
        ) : (
          <div className="card-surface overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-surface-border bg-surface-elevated/60 text-xs uppercase text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5">Artwork</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Views</th>
                  <th className="px-5 py-3.5">Votes</th>
                  <th className="px-5 py-3.5">Published</th>
                  <th className="px-5 py-3.5 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-xs">
                {topArtworks.map((art) => (
                  <tr key={art.id} className="hover:bg-surface-elevated/30">
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/artwork/${art.id}`}
                        className="flex items-center gap-3 hover:text-accent-violet"
                      >
                        <img
                          src={getThumbnailUrl(art.imageUrl, 240)}
                          alt={art.title}
                          className="h-11 w-14 shrink-0 rounded-lg bg-surface-elevated object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink-primary">{art.title}</p>
                          {art.challengeTitle && (
                            <p className="truncate text-[11px] text-accent-gold">
                              Challenge: {art.challengeTitle}
                            </p>
                          )}
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-ink-secondary">{art.category}</td>
                    <td className="px-5 py-3.5 font-semibold text-sky-300">
                      {art.viewCount ?? 0}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-ink-primary">
                      {art.voteCount ?? 0}
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">
                      {formatShortDate(art.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link to={`/artwork/${art.id}`} className="btn-secondary py-1.5 text-xs">
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Official Certificate Modal */}
      <CertificateModal
        isOpen={Boolean(activeCertificate)}
        certificate={activeCertificate}
        onClose={() => setActiveCertificate(null)}
      />
    </div>
  );
}