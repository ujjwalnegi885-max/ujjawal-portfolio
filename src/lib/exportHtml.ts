import { getMediaBlobUrl } from './storage';
import { parseVideoSource } from './videoUtils';
import type { PortfolioState, VideoProject } from '../types/portfolio';

const MAX_EMBED_BYTES = 25 * 1024 * 1024; // 25 MB per video safety cap for single HTML export

function escapeHtml(raw: string | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttrUrl(raw: string | undefined): string {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  if (/^(https?:|data:|mailto:|tel:|\/|\.)/i.test(val)) return escapeHtml(val);
  return '';
}

async function resolveToEmbedSrc(ref: string | undefined): Promise<string> {
  if (!ref) return '';
  if (!ref.startsWith('idb:')) {
    if (ref.startsWith('/') && typeof window !== 'undefined') {
      return `${window.location.origin}${ref}`;
    }
    return ref;
  }

  try {
    const objectUrl = await getMediaBlobUrl(ref);
    if (!objectUrl) return '';
    const res = await fetch(objectUrl);
    const blob = await res.blob();
    if (blob.size > MAX_EMBED_BYTES) {
      return ''; // too large to inline inside one HTML file
    }
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

export async function generateStandaloneHtml(state: PortfolioState): Promise<{
  html: string;
  skippedLargeVideos: string[];
}> {
  const skippedLargeVideos: string[] = [];

  const heroPoster = await resolveToEmbedSrc(state.hero.showreelPosterUrl);
  const heroVideo = await resolveToEmbedSrc(state.hero.showreelVideoUrl);
  if (state.hero.showreelVideoUrl?.startsWith('idb:') && !heroVideo) {
    skippedLargeVideos.push('Hero Showreel Video');
  }

  const aboutPortrait = await resolveToEmbedSrc(state.about.portraitUrl);
  const aboutVideo = await resolveToEmbedSrc(state.about.introVideoUrl);
  if (state.about.introVideoUrl?.startsWith('idb:') && !aboutVideo) {
    skippedLargeVideos.push('About Intro Video');
  }

  const resolvedProjects: Array<
    VideoProject & { resolvedThumb: string; resolvedVideo: string; embedUrl: string | null; videoKind: string }
  > = [];

  for (const proj of state.projects.filter((p) => p.published)) {
    const resolvedThumb = await resolveToEmbedSrc(proj.thumbnailUrl);
    const resolvedVideo = await resolveToEmbedSrc(proj.videoUrl);
    if (proj.videoUrl?.startsWith('idb:') && !resolvedVideo) {
      skippedLargeVideos.push(proj.title);
    }
    const parsed = parseVideoSource(resolvedVideo);
    resolvedProjects.push({
      ...proj,
      resolvedThumb,
      resolvedVideo,
      embedUrl: parsed.embedUrl,
      videoKind: parsed.type,
    });
  }

  const fontHeading = encodeURIComponent(state.theme.headingFont).replace(/%20/g, '+');
  const fontBody = encodeURIComponent(state.theme.bodyFont).replace(/%20/g, '+');
  const whatsAppDigits = state.contact.whatsappNumber.replace(/\D/g, '');

  const projectCardsHtml = resolvedProjects
    .map((p) => {
      const ratioCss =
        p.aspectRatio === '9:16'
          ? '9/16'
          : p.aspectRatio === '4:5'
          ? '4/5'
          : p.aspectRatio === '1:1'
          ? '1/1'
          : p.aspectRatio === '21:9'
          ? '21/9'
          : '16/9';

      const mediaHtml =
        p.videoKind === 'direct' && p.resolvedVideo
          ? `<video src="${escapeAttrUrl(p.resolvedVideo)}" poster="${escapeAttrUrl(p.resolvedThumb)}" muted loop playsinline controls preload="metadata" style="width:100%;height:100%;object-fit:cover;display:block;"></video>`
          : (p.videoKind === 'youtube' || p.videoKind === 'vimeo') && p.embedUrl
          ? `<iframe src="${escapeAttrUrl(p.embedUrl)}" title="${escapeHtml(p.title)}" allow="autoplay;fullscreen;picture-in-picture" allowfullscreen style="width:100%;height:100%;border:0;display:block;"></iframe>`
          : p.resolvedThumb
          ? `<img src="${escapeAttrUrl(p.resolvedThumb)}" alt="${escapeHtml(p.title)}" style="width:100%;height:100%;object-fit:cover;display:block;" />`
          : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:var(--text-secondary);font-size:14px;">${escapeHtml(p.title)}</div>`;

      return `<article class="card">
        <div class="media" style="aspect-ratio:${ratioCss};">${mediaHtml}</div>
        <div class="card-meta">
          <h3>${escapeHtml(p.title)}</h3>
          <p class="sub">${escapeHtml(p.client)} · ${escapeHtml(p.category)} · ${escapeHtml(p.year)} · ${escapeHtml(p.duration)}</p>
          ${p.description ? `<p class="desc">${escapeHtml(p.description)}</p>` : ''}
        </div>
      </article>`;
    })
    .join('\n');

  const servicesHtml = state.services
    .filter((s) => s.visible)
    .map(
      (s, i) => `<div class="service-item">
        <span class="num">${String(i + 1).padStart(2, '0')}.</span>
        <h3>${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.description)}</p>
        ${s.price ? `<div class="price">${escapeHtml(s.price)}</div>` : ''}
      </div>`
    )
    .join('\n');

  const toolsHtml = state.software
    .filter((t) => t.visible)
    .map(
      (t) => `<div class="tool">
        <div class="code">${escapeHtml(t.shortCode)}</div>
        <div class="name">${escapeHtml(t.name)}</div>
        <div class="spec">${escapeHtml(t.specialty)}</div>
      </div>`
    )
    .join('\n');

  const aboutRows = [
    ['Experience', state.about.experience],
    ['Location', state.about.location],
    ['Languages', state.about.languages],
    ['Core Craft', state.about.skills],
    ['Recognition', state.about.achievements],
  ]
    .filter(([, v]) => v && v.trim())
    .map(
      ([label, val]) =>
        `<div class="row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(val)}</dd></div>`
    )
    .join('\n');

  const socialsHtml = state.contact.socialLinks
    .map(
      (soc) =>
        `<a href="${escapeAttrUrl(soc.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(soc.label)}</a>`
    )
    .join(' · ');

  const displayPhone = (state.contact.phone || state.contact.whatsappNumber || '').trim();
  const telHref = displayPhone ? `tel:${displayPhone.replace(/[^\d+]/g, '')}` : '';
  const instaLink = state.contact.socialLinks.find((s) =>
    /instagram/i.test(s.label) || /instagram\.com/i.test(s.url)
  );
  const instaUrl = instaLink?.url || '';
  const instaDisplay = instaUrl
    ? instaUrl.replace(/^https?:\/\/(www\.)?instagram\.com\/?/i, '@').replace(/\/$/, '') || 'Instagram'
    : '';
  const otherSocialsHtml = state.contact.socialLinks
    .filter((s) => s !== instaLink)
    .map(
      (s) =>
        `<a class="social-pill" href="${escapeAttrUrl(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)} ↗</a>`
    )
    .join('');

  const contactCardsHtml = [
    `<a class="c-card" href="mailto:${escapeHtml(state.contact.email)}">
       <span class="c-label">Email</span>
       <span class="c-val">${escapeHtml(state.contact.email)}</span>
       <span class="c-cta">Send an email →</span>
     </a>`,
    displayPhone
      ? `<a class="c-card" href="${escapeAttrUrl(telHref)}">
           <span class="c-label">Phone Number</span>
           <span class="c-val">${escapeHtml(displayPhone)}</span>
           <span class="c-cta">Call now →</span>
         </a>`
      : '',
    whatsAppDigits
      ? `<a class="c-card" href="https://wa.me/${escapeHtml(whatsAppDigits)}" target="_blank" rel="noopener noreferrer">
           <span class="c-label">WhatsApp</span>
           <span class="c-val">${escapeHtml(state.contact.whatsappNumber)}</span>
           <span class="c-cta">Chat on WhatsApp →</span>
         </a>`
      : '',
    instaUrl
      ? `<a class="c-card" href="${escapeAttrUrl(instaUrl)}" target="_blank" rel="noopener noreferrer">
           <span class="c-label">Instagram</span>
           <span class="c-val">${escapeHtml(instaDisplay)}</span>
           <span class="c-cta">Follow & DM →</span>
         </a>`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const heroMediaHtml = heroVideo
    ? `<video src="${escapeAttrUrl(heroVideo)}" poster="${escapeAttrUrl(heroPoster)}" autoplay loop muted playsinline class="hero-bg"></video>`
    : heroPoster
    ? `<img src="${escapeAttrUrl(heroPoster)}" alt="${escapeHtml(state.hero.brandName)}" class="hero-bg" />`
    : '';

  const aboutMediaHtml = aboutVideo
    ? `<video src="${escapeAttrUrl(aboutVideo)}" poster="${escapeAttrUrl(aboutPortrait)}" controls playsinline class="about-img"></video>`
    : aboutPortrait
    ? `<img src="${escapeAttrUrl(aboutPortrait)}" alt="${escapeHtml(state.about.sectionTitle)}" class="about-img" />`
    : '';

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(state.seo.metaTitle || state.hero.brandName)}</title>
  <meta name="description" content="${escapeHtml(state.seo.metaDescription)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=${fontHeading}:wght@400;600;700&family=${fontBody}:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-primary: ${escapeHtml(state.theme.bgPrimary)};
      --bg-secondary: ${escapeHtml(state.theme.bgSecondary)};
      --text-primary: ${escapeHtml(state.theme.textPrimary)};
      --text-secondary: ${escapeHtml(state.theme.textSecondary)};
      --accent: ${escapeHtml(state.theme.accent)};
      --font-heading: "${escapeHtml(state.theme.headingFont)}", sans-serif;
      --font-body: "${escapeHtml(state.theme.bodyFont)}", sans-serif;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body { background: var(--bg-primary); color: var(--text-primary); font-family: var(--font-body); line-height: 1.6; }
    h1, h2, h3, h4, .brand { font-family: var(--font-heading); }
    a { color: inherit; text-decoration: none; }
    header { position: fixed; top: 0; left: 0; right: 0; z-index: 50; padding: 18px 28px; display: flex; justify-content: space-between; align-items: center; background: rgba(9,9,9,0.82); backdrop-filter: blur(14px); border-bottom: 1px solid rgba(255,255,255,0.08); }
    .brand { font-weight: 700; font-size: 18px; letter-spacing: -0.02em; }
    nav { display: flex; gap: 24px; font-size: 13px; color: var(--text-secondary); }
    nav a:hover { color: var(--text-primary); }
    .hero { position: relative; min-height: 92vh; display: flex; align-items: flex-end; padding: 140px 28px 64px; overflow: hidden; }
    .hero-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; }
    .hero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, var(--bg-primary), rgba(9,9,9,0.45) 55%, rgba(9,9,9,0.35)); z-index: 1; }
    .hero-inner { position: relative; z-index: 2; max-width: 1320px; width: 100%; margin: 0 auto; }
    .badge { display: inline-block; font-size: 13px; color: var(--accent); border-bottom: 1px solid var(--accent); padding-bottom: 4px; margin-bottom: 20px; }
    .hero h1 { font-size: clamp(2.4rem, 5.8vw, 4.8rem); line-height: 1.04; letter-spacing: -0.03em; max-width: 960px; margin-bottom: 20px; }
    .hero p.lead { font-size: clamp(1rem, 1.8vw, 1.25rem); color: var(--text-secondary); max-width: 640px; margin-bottom: 32px; }
    .btn { display: inline-block; padding: 14px 28px; border-radius: 6px; font-weight: 600; font-size: 14px; background: var(--accent); color: #090909; }
    section { max-width: 1320px; margin: 0 auto; padding: 92px 28px; border-top: 1px solid rgba(255,255,255,0.08); }
    section h2 { font-size: clamp(2rem, 4vw, 3.2rem); letter-spacing: -0.03em; margin-bottom: 12px; }
    .sec-sub { color: var(--text-secondary); max-width: 620px; margin-bottom: 42px; font-size: 15px; }
    .grid { columns: 1; column-gap: 28px; }
    @media (min-width: 760px) { .grid { columns: 2; } }
    @media (min-width: 1120px) { .grid { columns: 3; } }
    .card { break-inside: avoid; margin-bottom: 32px; }
    .media { width: 100%; background: var(--bg-secondary); border-radius: 10px; overflow: hidden; border: 1px solid rgba(255,255,255,0.08); }
    .card-meta { padding-top: 12px; }
    .card-meta h3 { font-size: 17px; margin-bottom: 4px; }
    .card-meta .sub { font-size: 12px; color: var(--text-secondary); }
    .card-meta .desc { font-size: 13px; color: var(--text-secondary); margin-top: 6px; }
    .about-grid { display: grid; gap: 48px; align-items: start; }
    @media (min-width: 900px) { .about-grid { grid-template-columns: 5fr 7fr; } }
    .about-img { width: 100%; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); object-fit: cover; display: block; }
    .bio { font-size: 17px; color: var(--text-secondary); margin-bottom: 32px; line-height: 1.7; }
    dl { border-top: 1px solid rgba(255,255,255,0.08); }
    .row { display: grid; grid-template-columns: 140px 1fr; gap: 16px; padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 14px; }
    dt { color: var(--text-secondary); }
    .services-grid { display: grid; gap: 1px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; overflow: hidden; }
    @media (min-width: 760px) { .services-grid { grid-template-columns: repeat(2, 1fr); } }
    .service-item { background: var(--bg-primary); padding: 32px; }
    .service-item .num { font-size: 12px; color: var(--accent); display: block; margin-bottom: 12px; }
    .service-item h3 { font-size: 22px; margin-bottom: 10px; }
    .service-item p { color: var(--text-secondary); font-size: 14px; }
    .price { margin-top: 20px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.08); font-size: 13px; font-weight: 600; }
    .tools-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(125px, 1fr)); gap: 12px; }
    .tool { padding: 18px; border-radius: 8px; background: var(--bg-secondary); border: 1px solid rgba(255,255,255,0.08); }
    .tool .code { font-family: var(--font-heading); font-size: 20px; font-weight: 700; margin-bottom: 12px; }
    .tool .name { font-size: 12px; font-weight: 600; }
    .tool .spec { font-size: 11px; color: var(--text-secondary); margin-top: 2px; }
    .contact-layout { display: grid; gap: 36px; align-items: start; }
    @media (min-width: 900px) { .contact-layout { grid-template-columns: 5fr 7fr; } }
    .c-cards { display: grid; gap: 12px; }
    .c-card { display: flex; flex-direction: column; gap: 4px; padding: 18px 20px; border-radius: 10px; background: var(--bg-secondary); border: 1px solid rgba(255,255,255,0.1); transition: border-color 0.2s ease; }
    .c-card:hover { border-color: var(--accent); }
    .c-label { font-size: 11px; color: var(--text-secondary); letter-spacing: 0.04em; }
    .c-val { font-family: var(--font-heading); font-size: 18px; font-weight: 600; word-break: break-word; }
    .c-cta { font-size: 12px; color: var(--accent); margin-top: 2px; }
    .social-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 18px; }
    .social-pill { font-size: 12px; padding: 8px 14px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.14); color: var(--text-secondary); }
    .social-pill:hover { color: var(--text-primary); border-color: var(--accent); }
    .c-form { padding: 28px; border-radius: 12px; background: var(--bg-secondary); border: 1px solid rgba(255,255,255,0.1); display: grid; gap: 14px; }
    .c-form-row { display: grid; gap: 14px; }
    @media (min-width: 600px) { .c-form-row { grid-template-columns: 1fr 1fr; } }
    .c-form label { display: block; font-size: 11px; color: var(--text-secondary); margin-bottom: 5px; }
    .c-form input, .c-form textarea, .c-form select { width: 100%; padding: 11px 13px; border-radius: 6px; background: var(--bg-primary); border: 1px solid rgba(255,255,255,0.14); color: var(--text-primary); font: inherit; font-size: 13px; }
    .c-form input:focus, .c-form textarea:focus, .c-form select:focus { outline: none; border-color: var(--accent); }
    .c-submit { border: none; cursor: pointer; padding: 13px 24px; border-radius: 6px; font-weight: 700; font-size: 13px; background: var(--accent); color: #090909; justify-self: start; }
    footer { border-top: 1px solid rgba(255,255,255,0.08); padding: 80px 28px 40px; max-width: 1320px; margin: 0 auto; }
    footer h2 { font-size: clamp(2.4rem, 5.5vw, 4.5rem); letter-spacing: -0.04em; margin-bottom: 16px; }
    .foot-bottom { margin-top: 48px; padding-top: 24px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; font-size: 12px; color: var(--text-secondary); }
    .wa { position: fixed; right: 24px; bottom: 24px; background: var(--accent); color: #090909; padding: 12px 18px; border-radius: 999px; font-weight: 700; font-size: 13px; box-shadow: 0 12px 32px rgba(0,0,0,0.5); }
    @media (max-width: 640px) { nav { display: none; } }
  </style>
</head>
<body>
  <header>
    <a class="brand" href="#home">${escapeHtml(state.hero.brandName)}</a>
    <nav>
      <a href="#work">Selected Work</a>
      <a href="#about">About</a>
      <a href="#services">Services</a>
      <a href="#contact">Contact</a>
    </nav>
  </header>

  <main>
    <div id="home" class="hero">
      ${heroMediaHtml}
      <div class="hero-inner">
        ${state.hero.availabilityBadge ? `<div class="badge">${escapeHtml(state.hero.availabilityBadge)}</div>` : ''}
        <h1>${escapeHtml(state.hero.headline)}</h1>
        <p class="lead">${escapeHtml(state.hero.supportingText)}</p>
        <a href="#work" class="btn">${escapeHtml(state.hero.primaryCta || 'Explore My Work')}</a>
      </div>
    </div>

    <section id="work">
      <h2>${escapeHtml(state.workHeading)}</h2>
      <p class="sec-sub">${escapeHtml(state.workSubheading)}</p>
      <div class="grid">${projectCardsHtml}</div>
    </section>

    <section id="about">
      <div class="about-grid">
        <div>${aboutMediaHtml}</div>
        <div>
          <h2>${escapeHtml(state.about.sectionTitle)}</h2>
          <p class="bio">${escapeHtml(state.about.bio)}</p>
          ${aboutRows ? `<dl>${aboutRows}</dl>` : ''}
        </div>
      </div>
    </section>

    <section id="services">
      <h2>${escapeHtml(state.servicesHeading)}</h2>
      <p class="sec-sub">${escapeHtml(state.servicesSubheading)}</p>
      <div class="services-grid">${servicesHtml}</div>
    </section>

    <section id="tools">
      <h2>${escapeHtml(state.softwareHeading)}</h2>
      <p class="sec-sub">${escapeHtml(state.softwareSubheading)}</p>
      <div class="tools-grid">${toolsHtml}</div>
    </section>

    <section id="contact">
      <h2>${escapeHtml(state.contact.sectionTitle)}</h2>
      <p class="sec-sub">${escapeHtml(state.contact.subtitle)}</p>
      <div class="contact-layout">
        <div>
          <div class="c-cards">${contactCardsHtml}</div>
          ${state.contact.availabilityNote ? `<p style="color:var(--accent);font-size:13px;margin-top:16px;">${escapeHtml(state.contact.availabilityNote)}</p>` : ''}
          ${otherSocialsHtml ? `<div class="social-row">${otherSocialsHtml}</div>` : ''}
        </div>

        <form class="c-form" id="enquiryForm">
          <div class="c-form-row">
            <div><label>Name *</label><input name="name" required placeholder="Your name" /></div>
            <div><label>Email *</label><input name="email" type="email" required placeholder="you@email.com" /></div>
          </div>
          <div class="c-form-row">
            <div><label>Phone / WhatsApp</label><input name="phone" type="tel" placeholder="+91 ..." /></div>
            <div><label>Project Type</label>
              <select name="type">
                <option>Instagram Reels</option>
                <option>YouTube Videos</option>
                <option>Brand Commercials</option>
                <option>Motion Graphics</option>
                <option>Cinematic Films</option>
                <option>Music Videos</option>
              </select>
            </div>
          </div>
          <div><label>Project Details *</label><textarea name="message" rows="4" required placeholder="Tell me about your video, deadline, and style..."></textarea></div>
          <button type="submit" class="c-submit">Send Project Brief →</button>
        </form>
      </div>
    </section>
  </main>

  <footer>
    <h2>${escapeHtml(state.footer.headline)}</h2>
    <p class="sec-sub">${escapeHtml(state.footer.introText)}</p>
    <div class="foot-bottom">
      <span>© ${new Date().getFullYear()} ${escapeHtml(state.footer.copyrightName)}</span>
      <span>${socialsHtml}</span>
    </div>
  </footer>

  ${whatsAppDigits ? `<a class="wa" href="https://wa.me/${escapeHtml(whatsAppDigits)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}
  <script>
    (function(){
      var form = document.getElementById('enquiryForm');
      if (!form) return;
      form.addEventListener('submit', function(e){
        e.preventDefault();
        var d = new FormData(form);
        var subject = encodeURIComponent('New Video Enquiry: ' + (d.get('type') || 'Project') + ' — ' + (d.get('name') || ''));
        var body = encodeURIComponent(
          'Name: ' + (d.get('name') || '') + '\\n' +
          'Email: ' + (d.get('email') || '') + '\\n' +
          'Phone/WhatsApp: ' + (d.get('phone') || '') + '\\n' +
          'Project Type: ' + (d.get('type') || '') + '\\n\\n' +
          'Details:\\n' + (d.get('message') || '')
        );
        window.location.href = 'mailto:${escapeHtml(state.contact.email)}?subject=' + subject + '&body=' + body;
      });
    })();
  </script>
</body>
</html>`;

  return { html, skippedLargeVideos };
}

export async function downloadStandaloneHtml(state: PortfolioState): Promise<{
  skippedLargeVideos: string[];
}> {
  const { html, skippedLargeVideos } = await generateStandaloneHtml(state);
  const slug =
    state.hero.brandName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'portfolio';
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}-portfolio.html`;
  a.click();
  URL.revokeObjectURL(url);
  return { skippedLargeVideos };
}
