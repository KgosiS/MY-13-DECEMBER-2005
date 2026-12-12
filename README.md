# MY-13-DECEMBER-2005

# The Tlotlang Experience

A private-link-friendly, mobile-first birthday experience built as static HTML, CSS, and JavaScript.

## Run locally

From the project directory:

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`.

## Deploy

Upload the repository contents to any static host, such as GitHub Pages, Netlify, or Cloudflare Pages. No Node.js server or backend is required.

The page loads Three.js and jsPDF from CDNs. Internet access is required on first load for the 3D scene and PDF exporter. The experience includes a non-WebGL gift-box fallback.
