export function parseProcessVideoUrl(rawUrl) {
  const clean = String(rawUrl || '').trim();
  if (!clean) {
    return {
      valid: true,
      url: '',
      platform: null,
      label: '',
      embedUrl: '',
      isVertical: false,
      error: '',
    };
  }

  if (clean.length > 240) {
    return {
      valid: false,
      url: clean,
      platform: null,
      label: '',
      embedUrl: '',
      isVertical: false,
      error: 'Process video link must be 240 characters or fewer.',
    };
  }

  let parsed;
  try {
    parsed = new URL(clean);
  } catch {
    return {
      valid: false,
      url: clean,
      platform: null,
      label: '',
      embedUrl: '',
      isVertical: false,
      error: 'Please enter a valid https:// video link (Instagram Reel, YouTube Short, or Video).',
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      valid: false,
      url: clean,
      platform: null,
      label: '',
      embedUrl: '',
      isVertical: false,
      error: 'Video link must start with https://',
    };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const path = parsed.pathname;

  // 1. YouTube Shorts
  if ((host === 'youtube.com' || host === 'm.youtube.com') && path.startsWith('/shorts/')) {
    const id = path.split('/shorts/')[1]?.split(/[/?#]/)[0] || '';
    if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        valid: true,
        url: clean,
        platform: 'youtube_shorts',
        label: 'YouTube Short',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        isVertical: true,
        error: '',
      };
    }
  }

  // 2. Standard YouTube Video (youtube.com/watch?v= or youtu.be/)
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
    let id = '';
    if (host === 'youtu.be') {
      id = path.replace(/^\/+/, '').split(/[/?#]/)[0] || '';
    } else if (path === '/watch') {
      id = parsed.searchParams.get('v') || '';
    } else if (path.startsWith('/embed/')) {
      id = path.split('/embed/')[1]?.split(/[/?#]/)[0] || '';
    }

    if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return {
        valid: true,
        url: clean,
        platform: 'youtube',
        label: 'YouTube Timelapse',
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
        isVertical: false,
        error: '',
      };
    }
  }

  // 3. Instagram Reel or Post
  if (host === 'instagram.com' || host === 'instagr.am') {
    const reelMatch = path.match(/^\/(?:reel|reels)\/([a-zA-Z0-9_-]+)/);
    if (reelMatch?.[1]) {
      return {
        valid: true,
        url: clean,
        platform: 'instagram_reel',
        label: 'Instagram Reel',
        embedUrl: `https://www.instagram.com/reel/${reelMatch[1]}/embed/`,
        isVertical: true,
        error: '',
      };
    }

    const postMatch = path.match(/^\/p\/([a-zA-Z0-9_-]+)/);
    if (postMatch?.[1]) {
      return {
        valid: true,
        url: clean,
        platform: 'instagram_post',
        label: 'Instagram Post',
        embedUrl: `https://www.instagram.com/p/${postMatch[1]}/embed/`,
        isVertical: true,
        error: '',
      };
    }
  }

  // 4. Vimeo
  if (host === 'vimeo.com') {
    const vimeoMatch = path.match(/^\/(\d+)/);
    if (vimeoMatch?.[1]) {
      return {
        valid: true,
        url: clean,
        platform: 'vimeo',
        label: 'Vimeo Process Video',
        embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
        isVertical: false,
        error: '',
      };
    }
  }

  // Fallback: valid external HTTPS link
  return {
    valid: true,
    url: clean,
    platform: 'external',
    label: 'Process Video',
    embedUrl: '',
    isVertical: false,
    error: '',
  };
}