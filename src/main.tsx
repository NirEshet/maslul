import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/heebo/index.css';
import '@fontsource-variable/rubik/index.css';
import './styles/tokens.css';
import './styles/base.css';
import App from './App';
import { IS_PRODUCT } from './config/edition';
import { StoreProvider } from './state/store';
import { FeedbackProvider } from './ui/feedback';

// כיווניות ושפה גם כשהעמוד מוטמע בסביבה אחרת
document.documentElement.lang = 'he';
document.documentElement.dir = 'rtl';
document.title = IS_PRODUCT ? 'מסלול · מתכנן השנה האישי' : 'מסלול · נתוני דוגמה';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FeedbackProvider>
      <StoreProvider>
        <App />
      </StoreProvider>
    </FeedbackProvider>
  </StrictMode>,
);
