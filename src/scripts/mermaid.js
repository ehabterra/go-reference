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
    fontFamily: '"Atkinson Hyperlegible Next", ui-sans-serif, system-ui, sans-serif',
    themeVariables: light
      ? {
          background: '#fffaf1',
          primaryColor: '#fffaf1',
          primaryTextColor: '#231b14',
          primaryBorderColor: '#2a2018',
          secondaryColor: '#f7eedf',
          tertiaryColor: '#f4ead9',
          clusterBkg: '#f7eedf',
          clusterBorder: '#b9a586',
          lineColor: '#007a99',
          edgeLabelBackground: '#fffaf1',
          noteBkgColor: '#fff3d1',
          noteBorderColor: '#b86e00',
          actorBkg: '#fffaf1',
          actorBorder: '#2a2018',
          fontSize: '15px',
        }
      : {
          darkMode: true,
          background: '#221c17',
          primaryColor: '#2b241e',
          primaryTextColor: '#f6eee3',
          primaryBorderColor: '#5a4c3f',
          secondaryColor: '#372e26',
          tertiaryColor: '#1b1713',
          clusterBkg: '#1b1713',
          clusterBorder: '#3e352c',
          lineColor: '#3fc8ea',
          textColor: '#f6eee3',
          edgeLabelBackground: '#221c17',
          noteBkgColor: '#3a2f1c',
          noteTextColor: '#f6eee3',
          noteBorderColor: '#ffbe4d',
          actorBkg: '#2b241e',
          actorBorder: '#5a4c3f',
          actorTextColor: '#f6eee3',
          signalColor: '#bcac9a',
          signalTextColor: '#f6eee3',
          fontSize: '15px',
        },
  });
  // Mermaid sizes nodes by measuring label text: wait for the web font, or
  // boxes are sized for the fallback and labels overflow once it swaps in.
  try { await document.fonts.load('15px "Atkinson Hyperlegible Next"'); } catch {}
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
