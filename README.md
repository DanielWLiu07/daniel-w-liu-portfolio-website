# danielwliu.com

My personal portfolio site. Each page has its own visual identity - watercolor backgrounds, manga-style intros, 3D carousels - all tied together with custom page transitions.

## 🍎 Pomme — featured project

Autonomous produce-harvesting robot (HT6 hackathon): a rover + robotic arm with live fruit-ripeness classification and a SLAM / 3D-LIDAR control dashboard.

<video src="https://raw.githubusercontent.com/DanielWLiu07/daniel-w-liu-portfolio-website/main/public/pomme/pomme-demo.mp4" poster="https://raw.githubusercontent.com/DanielWLiu07/daniel-w-liu-portfolio-website/main/public/pomme/pomme-poster.jpg" controls muted playsinline width="360"></video>

▶️ [Watch the Pomme demo](https://raw.githubusercontent.com/DanielWLiu07/daniel-w-liu-portfolio-website/main/public/pomme/pomme-demo.mp4) — the inline player appears once `public/pomme/` is committed and pushed to `main`.

![Landing Page](/public/projects/projects/portfolio_website/main.webp)

## Pages

**Home** - One static page with everything on it: experience, projects, résumé and links. Served from `public/home.html` through a rewrite in `next.config.ts`, so it loads no framework bundle. It opens on an ink landscape; styles are in `public/home/css`, the moving parts in `public/home/js` and `public/home/hero`, and the files are linked with a `?v=` tag of their contents

**Landing** - Parallax mountains with animated sun, ink splash transitions (the 2026 home page, kept at `/editions/2026`; see `app/editions`)

**About** - Watercolor reveal animation, sparkle overlays

**Experience** - Anime-style background with floating timeline cards

**Projects** - 3D card carousel with video thumbnails, manga intro sequence

**Resume** - Interactive desk scene with clickable elements

![About Page](/public/projects/projects/portfolio_website/about.webp)

## Stack

- Next.js 16 / React / TypeScript
- Three.js for 3D scenes
- GSAP for animations
- Tailwind CSS
- Blender for 3D assets and video sequences

## Run locally

```bash
npm install
npm run dev
```

## Performance

The site has a quality selector - high quality loads all videos and animations, low quality uses static images for faster load times on slower connections.

![Projects Page](/public/projects/projects/portfolio_website/title.webp)

## Links

- Live: [danielwliu.com](https://danielwliu.com)
- LinkedIn: [/in/danielwliu](https://linkedin.com/in/danielwliu)
- GitHub: [@DanielWLiu07](https://github.com/DanielWLiu07)
