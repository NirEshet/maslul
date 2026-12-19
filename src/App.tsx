import { useState } from 'react';
import { useRoute, navigate } from './state/router';
import { useStore } from './state/store';
import { IS_PRODUCT } from './config/edition';
import { Welcome } from './pages/Welcome';
import { Onboarding } from './pages/Onboarding';
import { useFeedback } from './ui/feedback';
import { AppShell } from './ui/layout/AppShell';
import { Dashboard } from './pages/Dashboard';
import { Goals } from './pages/Goals';
import { Months } from './pages/Months';
import { Month } from './pages/Month';
import { Habits } from './pages/Habits';
import { Finance } from './pages/Finance';
import { Books } from './pages/Books';
import { Journal } from './pages/Journal';
import { Events } from './pages/Events';
import { Settings, ImportDialog } from './pages/Settings';

export default function App() {
  const { data, replaceAll } = useStore();
  if (IS_PRODUCT && !data.profile.onboarded) return <FirstRun onDone={replaceAll} />;
  return <MainApp />;
}

/** גרסת המוצר: דף פתיחה ← תהליך הגדרה ← המערכת */
function FirstRun({ onDone }: { onDone: ReturnType<typeof useStore>['replaceAll'] }) {
  const [stage, setStage] = useState<'welcome' | 'setup'>('welcome');
  const [restoring, setRestoring] = useState(false);
  const { toast } = useFeedback();
  if (stage === 'welcome') return (
    <>
      <Welcome onStart={() => setStage('setup')} onRestore={() => setRestoring(true)} />
      {restoring && (
        <ImportDialog
          onClose={() => setRestoring(false)}
          onImport={(d) => { onDone({ ...d, profile: { ...d.profile, onboarded: true } }); navigate({ page: 'dashboard' }); toast('התוכנית שוחזרה מהגיבוי'); }}
        />
      )}
    </>
  );
  return (
    <Onboarding
      onBack={() => setStage('welcome')}
      onDone={(d) => { onDone(d); navigate({ page: 'dashboard' }); toast('התוכנית שלך מוכנה. בהצלחה!'); }}
    />
  );
}

function MainApp() {
  const route = useRoute();
  let page;
  switch (route.page) {
    case 'goals': page = <Goals />; break;
    case 'months': page = <Months />; break;
    case 'month': page = <Month key={route.month} month={route.month} />; break;
    case 'habits': page = <Habits />; break;
    case 'finance': page = <Finance />; break;
    case 'books': page = <Books />; break;
    case 'journal': page = <Journal />; break;
    case 'events': page = <Events />; break;
    case 'settings': page = <Settings />; break;
    default: page = <Dashboard />;
  }
  return <AppShell route={route}>{page}</AppShell>;
}
