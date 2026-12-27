import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/hud.css';
import { App } from './app.js';
import { repaintSigns } from './models/signs.js';

try {
  const app = new App();
  app.start();
  if (import.meta.env.DEV) window.app = app;
  Promise.all(['700', '800'].map((weight) => document.fonts.load(`${weight} 40px "Baloo 2"`))).then(
    repaintSigns,
    () => {},
  );
} catch (error) {
  console.error(error);
  document.querySelector('#loading-text').textContent =
    'This browser cannot show 3D graphics. Please turn on WebGL or try another browser.';
}
