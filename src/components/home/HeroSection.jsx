import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Heart, Palette, Sparkles, Trophy } from 'lucide-react';
import CosmicCanvas3D from '../visuals/CosmicCanvas3D';
import { STUDIO_EASE } from '../visuals/MotionPrimitives';
import { getThumbnailUrl } from '../../utils/cloudinaryOptimize';

function formatCompactCount(num) {
  const n = Number(num) || 0;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

export default function HeroSection({ showcaseArtworks = [] }) {
  const mainArt = showcaseArtworks[0] || null;
  const secondaryArt = showcaseArtworks[1] || null;
  const tertiaryArt = showcaseArtworks[2] || null;

  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-canvas bg-studio-grid">
      {/* Interactive Three.js 3D Stardust & Wireframe Crystal */}
      <CosmicCanvas3D variant="hero" />

      {/* Ambient Neon Radial Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-8 h-80 w-80 rounded-full bg-accent-violet/25 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-accent-magenta/20 blur-[140px]"
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8 lg:py-24">
        {/* Left Headline & CTAs */}
        <div className="space-y-6 lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: STUDIO_EASE }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-accent-violet/40 bg-accent-violet/15 px-3.5 py-1.5 text-xs font-semibold text-purple-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-accent-gold" />
              Artist-First Community &amp; Live Challenges
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: STUDIO_EASE }}
            className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Discover Art.
            <br />
            Take Challenges.
            <br />
            <span className="text-gradient-brand">Get Recognised.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: STUDIO_EASE }}
            className="max-w-lg text-sm leading-relaxed text-ink-secondary sm:text-base"
          >
            A creative space where artists showcase their talent, participate in transparent
            community challenges, earn QR-verifiable certificates, and get discovered.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24, ease: STUDIO_EASE }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            <Link to="/explore" className="btn-primary px-6 py-3 text-sm">
              Explore Gallery
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/challenges" className="btn-secondary px-6 py-3 text-sm">
              <Trophy className="h-4 w-4 text-accent-gold" />
              View Challenges
            </Link>
          </motion.div>
        </div>

        {/* Right Floating 3D Showcase Collage */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15, ease: STUDIO_EASE }}
          className="relative mx-auto w-full max-w-lg lg:col-span-6 lg:max-w-none"
        >
          {/* Floating Editorial Tagline */}
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-5 left-2 z-20 hidden rounded-2xl border border-white/15 bg-[#120F24]/85 px-4 py-2 backdrop-blur-xl shadow-glow sm:block"
          >
            <p className="font-display text-sm font-bold italic leading-tight text-white">
              Art Brings Us
              <span className="block text-gradient-gold">Together</span>
            </p>
          </motion.div>

          <div className="relative grid grid-cols-12 gap-3.5 sm:gap-4">
            {/* Left Stacked Cards */}
            <div className="col-span-5 flex flex-col justify-center gap-3.5 pt-8 sm:gap-4">
              {secondaryArt ? (
                <Link
                  to={`/artwork/${secondaryArt.id}`}
                  className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/15 bg-surface shadow-glass transition-all duration-300 hover:-translate-y-1.5 hover:border-accent-violet/70 hover:shadow-glow"
                >
                  <img
                    src={getThumbnailUrl(secondaryArt.imageUrl, 500)}
                    alt={secondaryArt.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="pill-badge-vote absolute right-2.5 top-2.5 text-[11px]">
                    <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
                    {formatCompactCount(secondaryArt.voteCount)}
                  </span>
                </Link>
              ) : (
                <div className="flex aspect-[4/5] flex-col items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-accent-violet/20 via-surface to-canvas p-4 text-center shadow-glass">
                  <Palette className="h-8 w-8 text-accent-violet" />
                  <p className="mt-2 text-xs font-semibold text-ink-secondary">Sketches &amp; Ink</p>
                </div>
              )}

              {tertiaryArt ? (
                <Link
                  to={`/artwork/${tertiaryArt.id}`}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/15 bg-surface shadow-glass transition-all duration-300 hover:-translate-y-1.5 hover:border-accent-gold/70 hover:shadow-goldGlow"
                >
                  <img
                    src={getThumbnailUrl(tertiaryArt.imageUrl, 500)}
                    alt={tertiaryArt.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2">
                    <p className="truncate text-[11px] font-semibold text-white">
                      {tertiaryArt.title}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-tr from-accent-gold/15 via-surface to-canvas p-4 text-center shadow-glass">
                  <span className="text-xs font-semibold text-accent-gold">
                    Digital &amp; Traditional
                  </span>
                </div>
              )}
            </div>

            {/* Right Featured Tall Artwork Card */}
            <div className="col-span-7">
              {mainArt ? (
                <Link
                  to={`/artwork/${mainArt.id}`}
                  className="group relative block aspect-[3/4] overflow-hidden rounded-3xl border border-accent-violet/45 bg-surface shadow-glow transition-all duration-300 hover:-translate-y-1.5 hover:border-accent-violet hover:shadow-glowStrong"
                >
                  <img
                    src={getThumbnailUrl(mainArt.imageUrl, 750)}
                    alt={mainArt.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07060D]/90 via-transparent to-transparent" />

                  <span className="pill-badge-vote absolute right-3 top-3">
                    <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                    {formatCompactCount(mainArt.voteCount)}
                  </span>

                  <div className="absolute inset-x-4 bottom-4">
                    <span className="inline-block rounded-full border border-accent-violet/40 bg-accent-violet/25 px-2.5 py-0.5 text-[10px] font-semibold text-purple-100 backdrop-blur-md">
                      {mainArt.category}
                    </span>
                    <p className="mt-1.5 line-clamp-1 font-display text-base font-bold text-white">
                      {mainArt.title}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      by <span className="font-semibold text-accent-gold">{mainArt.artistName}</span>
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex aspect-[3/4] flex-col items-center justify-center rounded-3xl border border-accent-violet/40 bg-gradient-to-b from-accent-violet/20 via-surface to-canvas p-8 text-center shadow-glow">
                  <Sparkles className="h-12 w-12 text-accent-gold" />
                  <p className="mt-4 font-display text-lg font-bold text-white">
                    Your Masterpiece Here
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                    Top-voted community artworks shine right here on the SketchStartup stage.
                  </p>
                  <Link to="/submit" className="btn-primary mt-5 py-2 text-xs">
                    Submit First Art
                  </Link>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}