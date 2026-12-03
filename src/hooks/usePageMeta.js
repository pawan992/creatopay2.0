import { useEffect } from 'react';

const SITE_NAME = 'SketchStartup';
const DEFAULT_TITLE = 'SketchStartup — Discover Art, Take Challenges & Build Your Portfolio';
const DEFAULT_DESCRIPTION =
  'Discover original sketches, paintings, and digital art. Compete in transparent community challenges, build your portfolio, and earn verifiable certificates.';

function upsertMetaTag(attribute, key, content) {
  if (!content) return;
  let tag = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(url) {
  if (!url) return;
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export default function usePageMeta({
  title,
  description,
  image,
  type = 'website',
  noIndex = false,
} = {}) {
  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
    const cleanDesc = (description || DEFAULT_DESCRIPTION).trim().slice(0, 160);
    const currentUrl =
      typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

    document.title = fullTitle;

    upsertMetaTag('name', 'description', cleanDesc);
    upsertMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    upsertMetaTag('property', 'og:title', fullTitle);
    upsertMetaTag('property', 'og:description', cleanDesc);
    upsertMetaTag('property', 'og:type', type);
    if (currentUrl) {
      upsertMetaTag('property', 'og:url', currentUrl);
      upsertCanonical(currentUrl);
    }

    upsertMetaTag('name', 'twitter:title', fullTitle);
    upsertMetaTag('name', 'twitter:description', cleanDesc);

    if (image) {
      upsertMetaTag('property', 'og:image', image);
      upsertMetaTag('name', 'twitter:image', image);
    }
  }, [title, description, image, type, noIndex]);
}