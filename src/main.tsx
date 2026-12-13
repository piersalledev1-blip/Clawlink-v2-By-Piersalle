import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AppearanceProvider } from './imessage/appearance';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <AppearanceProvider>
    <App />
  </AppearanceProvider>
);
