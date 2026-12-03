import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Crown,
  Download,
  Heart,
  Medal,
  Scale,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { CHALLENGE_STATUS } from '../../constants/appConfig';
import { getChallengeCertificates } from '../../services/certificateService';
import { getThumbnailUrl } from '../../utils/cloudinaryOptimize';
import ShareCardModal from '../artwork/ShareCardModal';
import CertificateModal from './CertificateModal';

function toMillis(timestamp) {
  if (!timestamp) return Number.MAX_SAFE_INTEGER;
  if (typeof timestamp.toMillis === 'function') return timestamp.toMillis();
  return new Date(timestamp).getTime() || Number.MAX_SAFE_INTEGER;
}

const PODIUM_STYLES = [
  {
    rankLabel: '1st Place',
    badgeClass: 'border-accent-gold/50 bg-accent-gold/15 text-accent-gold',
    cardBorder: 'border-accent-gold/50 shadow-goldGlow',
    icon: Crown,
  },
  {
    rankLabel: '2nd Place',
    badgeClass: 'border-slate-300/40 bg-slate-300/10 text-slate-200',
    cardBorder: 'border-slate-400/35',
    icon: Medal,
  },
  {
    rankLabel: '3rd Place',
    badgeClass: 'border-amber-600/50 bg-amber-700/15 text-amber-400',
    cardBorder: 'border-amber-700/40',
    icon: Award,
  },
];

export default function ChallengeLeaderboard({ challenge, entries = [] }) {
  const isClosed = challenge?.status === CHALLENGE_STATUS.CLOSED;
  const [selectedCard, setSelectedCard] = useState(null);
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [certificates, setCertificates] = useState([]);

  useEffect(() => {
    let active = true;
    if (!isClosed || !challenge?.id) {
      setCertificates([]);
      return;
    }

    getChallengeCertificates(challenge.id)
      .then((list) => {
        if (active) setCertificates(list);
      })
      .catch(() => {
        if (active) setCertificates([]);
      });

    return () => {
      active = false;
    };
  }, [isClosed, challenge?.id]);

  const certByArtworkId = useMemo(() => {
    const map = new Map();
    certificates.forEach((c) => {
      if (c.artworkId) map.set(c.artworkId, c);
    });
    return map;
  }, [certificates]);

  const rankedEntries = useMemo(() => {
    return [...entries].sort((a, b) => {
      const voteDiff = (b.voteCount || 0) - (a.voteCount || 0);
      if (voteDiff !== 0) return voteDiff;
      return toMillis(a.createdAt) - toMillis(b.createdAt);
    });
  }, [entries]);

  const topThree = rankedEntries.slice(0, 3);
  const totalVotes = useMemo(
    () => rankedEntries.reduce((sum, item) => sum + (item.voteCount || 0), 0),
    [rankedEntries]
  );

  const openWinnerCard = (entry, rank) => {
    setSelectedCard({
      title: entry.title,
      artistName: entry.artistName || 'Artist',
      artistUsername: '',
      imageUrl: entry.imageUrl,
      category: entry.category,
      voteCount: entry.voteCount ?? 0,
      challengeTitle: challenge?.title || '',
      rank,
      isClosed,
    });
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-accent-gold">
            <Trophy className="h-3.5 w-3.5" />
            {isClosed ? 'Official Challenge Winners' : 'Live Community Standings'}
          </span>
          <h2 className="mt-1 text-2xl font-bold text-ink-primary">
            {isClosed ? 'Winners & Final Leaderboard' : 'Challenge Leaderboard'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {certificates.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Official Certificates Issued
            </span>
          )}
          <div className="rounded-xl border border-surface-border bg-surface-elevated px-4 py-2 text-xs text-ink-secondary">
            Total Votes Cast: <strong className="text-ink-primary">{totalVotes}</strong>
          </div>
        </div>
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {topThree.map((entry, idx) => {
            const rank = idx + 1;
            const style = PODIUM_STYLES[idx];
            const Icon = style.icon;
            const cert = certByArtworkId.get(entry.id);

            return (
              <article
                key={entry.id}
                className={`card-surface flex flex-col overflow-hidden ${style.cardBorder}`}
              >
                <div className="relative aspect-[4/3] bg-surface-elevated">
                  <Link to={`/artwork/${entry.id}`}>
                    <img
                      src={getThumbnailUrl(entry.imageUrl, 700)}
                      alt={entry.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </Link>
                  <span
                    className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold backdrop-blur-md ${style.badgeClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {isClosed && idx === 0 ? 'Winner • 1st' : style.rankLabel}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <Link
                    to={`/artwork/${entry.id}`}
                    className="line-clamp-1 text-base font-bold text-ink-primary hover:text-accent-violet"
                  >
                    {entry.title}
                  </Link>
                  <p className="mt-1 text-xs text-ink-secondary">
                    by{' '}
                    <Link
                      to={`/artist/${entry.artistId}`}
                      className="font-medium text-ink-primary hover:text-accent-gold"
                    >
                      {entry.artistName || 'Artist'}
                    </Link>
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink-primary">
                      <Heart className="h-4 w-4 fill-accent-violet text-accent-violet" />
                      {entry.voteCount ?? 0} {entry.voteCount === 1 ? 'vote' : 'votes'}
                    </span>

                    <div className="flex items-center gap-2.5">
                      {cert && (
                        <button
                          type="button"
                          onClick={() => setSelectedCertificate(cert)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                        >
                          <Award className="h-3.5 w-3.5" />
                          Certificate
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openWinnerCard(entry, rank)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-accent-gold transition hover:text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {isClosed ? 'Card' : 'Story'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Ranked Table */}
      {rankedEntries.length > 0 && (
        <div className="card-surface overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead className="border-b border-surface-border bg-surface-elevated/60 text-xs uppercase text-ink-muted">
              <tr>
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-5 py-3.5">Artwork</th>
                <th className="px-5 py-3.5">Artist</th>
                <th className="px-5 py-3.5">Votes</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-xs">
              {rankedEntries.map((entry, idx) => {
                const rank = idx + 1;
                const cert = certByArtworkId.get(entry.id);
                const voteShare =
                  totalVotes > 0 ? Math.round(((entry.voteCount || 0) / totalVotes) * 100) : 0;

                return (
                  <tr key={entry.id} className="hover:bg-surface-elevated/30">
                    <td className="px-5 py-3.5 font-extrabold text-ink-primary">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${
                          rank === 1
                            ? 'bg-accent-gold/20 text-accent-gold'
                            : rank === 2
                            ? 'bg-slate-300/15 text-slate-200'
                            : rank === 3
                            ? 'bg-amber-700/20 text-amber-400'
                            : 'bg-surface-elevated text-ink-muted'
                        }`}
                      >
                        #{rank}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/artwork/${entry.id}`}
                        className="flex items-center gap-3 hover:text-accent-violet"
                      >
                        <img
                          src={getThumbnailUrl(entry.imageUrl, 200)}
                          alt={entry.title}
                          className="h-10 w-12 shrink-0 rounded-lg bg-surface-elevated object-cover"
                        />
                        <span className="font-semibold text-ink-primary">{entry.title}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-ink-secondary">
                      <Link
                        to={`/artist/${entry.artistId}`}
                        className="hover:text-accent-gold"
                      >
                        {entry.artistName || 'Artist'}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink-primary">{entry.voteCount ?? 0}</span>
                        {totalVotes > 0 && (
                          <span className="text-[11px] text-ink-muted">({voteShare}%)</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {cert && (
                          <button
                            type="button"
                            onClick={() => setSelectedCertificate(cert)}
                            className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
                            title="View Official Verifiable Certificate"
                          >
                            <Award className="h-3.5 w-3.5" />
                            Certificate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openWinnerCard(entry, rank)}
                          className="btn-secondary py-1.5 text-xs"
                          title="Download Instagram Story Card"
                        >
                          <Download className="h-3.5 w-3.5 text-accent-gold" />
                          Card
                        </button>
                        <Link
                          to={`/artwork/${entry.id}`}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          {isClosed ? 'Inspect' : 'Vote'}
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Transparent Voting & Ranking Rules */}
      <div className="rounded-2xl border border-accent-violet/30 bg-accent-violet/5 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
          <Scale className="h-4 w-4 text-accent-gold" />
          Transparent Voting &amp; Ranking Rules
        </div>
        <ul className="mt-3 grid grid-cols-1 gap-2.5 text-xs leading-relaxed text-ink-secondary sm:grid-cols-2">
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet" />
            <span>
              <strong className="text-ink-primary">One vote per user per artwork:</strong> Verified
              logged-in accounts can cast 1 vote per entry; duplicate votes are blocked at the
              database layer.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet" />
            <span>
              <strong className="text-ink-primary">Approved entries only:</strong> Only
              moderator-approved entries submitted before the deadline qualify for rankings.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet" />
            <span>
              <strong className="text-ink-primary">Fair tie-breaker:</strong> If two artworks hold
              the exact same vote count, the earlier submission ranks higher.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-violet" />
            <span>
              <strong className="text-ink-primary">Verifiable certificates:</strong> Once closed and
              certified by moderators, winners and approved participants receive QR-verifiable
              certificates.
            </span>
          </li>
        </ul>
      </div>

      {/* Shareable Story / Winner Card Modal */}
      <ShareCardModal
        isOpen={Boolean(selectedCard)}
        onClose={() => setSelectedCard(null)}
        cardData={selectedCard}
      />

      {/* Official Verifiable Certificate Modal */}
      <CertificateModal
        isOpen={Boolean(selectedCertificate)}
        certificate={selectedCertificate}
        onClose={() => setSelectedCertificate(null)}
      />
    </div>
  );
}