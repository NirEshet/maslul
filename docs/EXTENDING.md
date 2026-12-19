# הרחבת המערכת בעתיד

## מעבר ל-Supabase / Backend
1. לממש `StorageAdapter` חדש (`src/data/storage.ts`): `load()`, `save(data)`, `clear()`.
2. להחליף את ההחזרה ב-`createStorage()`.
3. ה-UI וה-Store לא משתנים – הם כבר עובדים מול ממשק אסינכרוני.

כשהנתונים יגדלו, אפשר לפצל את `save` לשמירה לפי ישות (goals, tasks...) – כל הפעולות כבר מרוכזות ב-`src/logic/actions.ts`, כך שקל לזהות איזו ישות השתנתה.
ב-Supabase: טבלה לכל ישות עם `user_id`, Row Level Security לפי `auth.uid()`, ושדה `updated_at` לסנכרון.

## משתמשים והתחברות
- להוסיף `AuthProvider` מעל `StoreProvider` ב-`main.tsx`.
- ה-Adapter יקבל את המשתמש המחובר; הנתונים המקומיים הקיימים יועלו בפעם הראשונה (ייבוא גיבוי כבר מאמת אותם).

## שינוי מבנה נתונים
להעלות `SCHEMA_VERSION` ולהוסיף מיגרציה ב-`MIGRATIONS` (`src/data/schema.ts`), ולעדכן את סכמת Zod. גיבויים ישנים ימשיכו להיטען.

## מודול חדש
1. טיפוס ב-`domain/models.ts` ושדה ב-`AppData`.
2. סכמה ב-`data/schema.ts` + מיגרציה שמוסיפה מערך ריק.
3. פעולות ב-`logic/actions.ts`, חישובים בקובץ לוגיקה משלו.
4. מסך ב-`pages/`, נתיב ב-`state/router.tsx`, פריט ב-`NAV` שב-`ui/layout/AppShell.tsx`.

## עיצוב
כל הצבעים, הרדיוסים והצללים ב-`src/styles/tokens.css`. החלפת צבע ההדגשה = שינוי `--sage*`.

## רעיונות שהארכיטקטורה מוכנה להם
תבניות יעדים (seed נוסף), תזכורות (שכבת שירות שקוראת `upcomingTasks`), עוזר AI (מקבל `AppData` ומחזיר פעולות מ-`actions.ts`), אפליקציית מובייל (שכבות domain/logic/data טהורות ב-TypeScript וניתנות לשימוש חוזר).
