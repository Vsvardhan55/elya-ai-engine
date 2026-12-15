import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (typeof document !== 'undefined') {
  try {
    const savedTheme = window.localStorage.getItem('elya_theme');
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch {
    // Ignore storage access errors
  }
}

createRoot(document.getElementById('root')!).render(<App />);
