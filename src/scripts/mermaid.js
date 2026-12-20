/* Lazily render Mermaid diagrams only on pages that contain them. */
let mermaidImport = null;

async function renderMermaid() {
  const nodes = document.querySelectorAll('pre.mermaid');
  if (!nodes.length) return;
  // Keep the source so a theme toggle can re-render from scratch. NB: must NOT
  // be `data-src` — Prism's file-highlight plugin (bundled with the playground)
  // treats any `<pre data-src>` as a file URL to fetch, which fails noisily
  // ("File does not exist or is empty") on the diagram text.
  nodes.forEach((n) => {
    if (!n.dataset.mermaidSrc) n.dataset.mermaidSrc = n.textContent;
  });
  const { default: mermaid } = await (mermaidImport ??= import('mermaid'));
  const light = document.documentElement.dataset.theme === 'light';
  mermaid.initialize({
    startOnLoad: false,
    // "base" is the one Mermaid theme that takes a full custom palette; these
    // values are the site's soil (dark) and sand (light) tokens.
    theme: 'base',
    securityLevel: 'loose',
    fontFamily: 'Archivo, ui-sans-serif, system-ui, sans-serif',
    themeVariables: light
      ? {
          background: '#fcfdfe',
          primaryColor: '#f6f8fb',
          primaryTextColor: '#222d39',
          primaryBorderColor: '#5b6878',
          secondaryColor: '#eef1f5',
          tertiaryColor: '#e8edf3',
          clusterBkg: '#eef2f7',
          clusterBorder: '#a5b0be',
          lineColor: '#00758f',
          edgeLabelBackground: '#fcfdfe',
          noteBkgColor: '#fff4e5',
          noteBorderColor: '#c2631a',
          actorBkg: '#f6f8fb',
          actorBorder: '#5b6878',
          fontSize: '15px',
        }
      : {
          darkMode: true,
          background: '#151d27',
          primaryColor: '#1b2531',
          primaryTextColor: '#d6dde6',
          primaryBorderColor: '#4a5b70',
          secondaryColor: '#243040',
          tertiaryColor: '#111821',
          clusterBkg: '#111821',
          clusterBorder: '#3a4a5e',
          lineColor: '#5cc8e6',
          textColor: '#d6dde6',
          edgeLabelBackground: '#151d27',
          noteBkgColor: '#2a2418',
          noteTextColor: '#d6dde6',
          noteBorderColor: '#f2a04e',
          actorBkg: '#1b2531',
          actorBorder: '#4a5b70',
          actorTextColor: '#d6dde6',
          signalColor: '#9ba7b5',
          signalTextColor: '#d6dde6',
          fontSize: '15px',
        },
  });
  // Mermaid sizes nodes by measuring label text: wait for the web font, or
  // boxes are sized for the fallback and labels overflow once it swaps in.
  try { await document.fonts.load('15px Archivo'); } catch {}
  await mermaid.run({ nodes });
}

// theme toggled: restore each diagram's source and render in the new palette
window.addEventListener('dp:theme', () => {
  const nodes = document.querySelectorAll('pre.mermaid');
  if (!nodes.length) return;
  nodes.forEach((n) => {
    if (n.dataset.mermaidSrc) {
      n.removeAttribute('data-processed');
      n.textContent = n.dataset.mermaidSrc;
    }
  });
  renderMermaid();
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderMermaid);
else renderMermaid();
