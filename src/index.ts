import * as xb from 'xrblocks';
import { MuseumApp } from './museum/MuseumApp';
import { MuseumHud } from './components/MuseumHud';

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';

  const museum = new MuseumApp();
  const hud = new MuseumHud(museum);

  const options = new xb.Options();
  options.formFactor = 'auto';
  options.xrButton.appTitle = 'Meridian Spatial Museum';
  options.xrButton.appDescription =
    'Inspect scale-accurate architectural landmarks and planetary worlds side by side in your space.';
  options.xrButton.startText = 'Enter Museum XR';
  options.xrButton.startSimulatorText = 'Open Gallery Preview';
  options.xrButton.showEnterSimulatorButton = true;
  options.simulator.instructions.overlayEnabled = false;
  if (autostart) {
    options.xrButton.alwaysAutostartSimulator = true;
  }

  xb.add(museum);
  void xb.init(options).catch((err) => {
    console.error('Meridian Spatial Museum initialization failed:', err);
  });

  window.addEventListener('beforeunload', () => {
    hud.dispose();
  });
});
