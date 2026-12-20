import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// Register PWA service worker with immediate update checks
registerSW({
  immediate: true,
  onNeedRefresh() {
    console.info('New Restaurant Manager PWA content available');
  },
  onOfflineReady() {
    console.info('Restaurant Manager PWA is ready to work offline with static assets');
  },
});

createRoot(document.getElementById('root')!).render(<App />);

