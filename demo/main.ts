// Page de démonstration autonome (sans SvelteKit), embarquée en iframe, par exemple par un portfolio.
//   ?p=<pièce>   boutons | listes | parametres | analytics | analytics-compact | mobile | champs | overlays | calendrier | plage-dates
//   ?theme=light|dark, puis message { kotboTheme } du parent pour changer le thème à chaud.
// Le parent reçoit { kotboDemoHeight, piece } pour ajuster la hauteur de l'iframe.
import { mount } from 'svelte';
import '../src/lib/styles/index.css';
import Demo from './Demo.svelte';

const params = new URLSearchParams(location.search);
const piece = params.get('p') ?? 'boutons';
const root = document.documentElement;

// Thème posé explicitement : la feuille de style suit aussi prefers-color-scheme,
// donc sans attribut un système sombre imposerait le sombre quoi qu'on fasse.
function setTheme(theme: string) {
  const dark = theme === 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  root.classList.toggle('dark', dark);
  root.classList.toggle('light', !dark);
}
setTheme(params.get('theme') === 'dark' ? 'dark' : 'light');
addEventListener('message', (e) => {
  if (e.origin === location.origin && typeof e.data?.kotboTheme === 'string') setTheme(e.data.kotboTheme);
});

document.body.style.cssText =
  'margin:0;background:var(--background);color:var(--on-surface);font-family:var(--font-body);-webkit-font-smoothing:antialiased;display:flow-root';
mount(Demo, { target: document.getElementById('app')!, props: { piece } });

new ResizeObserver(() => {
  parent.postMessage({ kotboDemoHeight: document.body.offsetHeight, piece }, location.origin);
}).observe(document.body);
