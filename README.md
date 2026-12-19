<div dir="rtl">

# מסלול · מתכנן השנה האישי

**השנה שלך, במסלול.** מתכנן שנתי אישי בעברית שהופך יעדים גדולים לצעדים קטנים, ומראה בכל בוקר איפה עומדים ומה הצעד הבא.

- **יעדים בארבעה תחומי חיים** – עם אבני דרך, משימות מקושרות והתקדמות שמחושבת לבד.
- **12 חודשים** – מטרות חודשיות, משימות עם תתי-משימות, לוח חודשי, אבני דרך ואירועים.
- **הרגלים** – סימון יומי או שבועי, אחוז עמידה ביעד ורצף ביצוע.
- **כספים, ספרים, יומן ונסיעות** – יעד חיסכון שנתי, ספריית קריאה, יומן אישי ולוח חוויות.
- **"קשת השנה"** – השמש מראה כמה מהשנה חלף, הדגל כמה מהיעדים הושגו.

**פרטיות:** אין שרת, אין חשבון ואין מעקב. כל המידע נשמר בדפדפן של המשתמש, עם ייצוא וייבוא גיבוי מלא.

בכניסה הראשונה מוצג דף פתיחה ואחריו תהליך הגדרה קצר (שם ושנה, תחומי חיים, יעדים, הרגלים, יעד חיסכון ויעד ספרים, משפט אישי). המערכת נפתחת רק אחרי שהכל הוגדר.

## הרצה מקומית

דרישות: Node.js 20 ומעלה.

```bash
npm install
npm run dev            # http://localhost:5173
npm run dev:demo       # פתיחה ישירה עם נתוני דוגמה, בלי תהליך ההגדרה
npm test               # 26 בדיקות יחידה
npm run build          # אתר סטטי לתיקיית dist/
npm run build:single   # קובץ HTML יחיד: dist-single/index.html
```

## פרסום

**GitHub Pages (מומלץ, חינם):** הריפו כולל workflow מוכן (`.github/workflows/deploy.yml`) שבונה, מריץ בדיקות ומפרסם בכל push ל-`main`. הפעלה חד-פעמית: Settings → Pages → Source: **GitHub Actions**. האתר יעלה בכתובת `https://<username>.github.io/<repo>/`.

**חלופות:** Netlify או Vercel – מחברים את הריפו, פקודת build: `npm run build`, תיקיית פרסום: `dist`. אפשר גם לשלוח את `dist-single/index.html` כקובץ יחיד שנפתח בכל דפדפן.

## מבנה

```
src/
  domain/   מבני נתונים ותוויות
  logic/    חישובים טהורים: התקדמות, הרגלים, כספים, תאריכים, פעולות
  data/     StorageAdapter, סכמה ומיגרציות, גיבוי, נתוני דוגמה
  state/    Store (טעינה ושמירה אוטומטית) וניתוב
  ui/       רכיבים, איורים ומעטפת
  pages/    המסכים, כולל דף הפתיחה ותהליך ההגדרה
  styles/   Design System (tokens + רכיבים)
docs/       מבנה נתונים, גיבוי, בדיקות, מגבלות והרחבה
```

React · TypeScript · Vite · date-fns · Lucide · Zod · Vitest. גופנים (Heebo, Rubik) מוטמעים בבנייה – בלי קריאות לשירותים חיצוניים.

תיעוד: [מבנה הנתונים](docs/DATA_MODEL.md) · [גיבוי ושחזור](docs/BACKUP.md) · [בדיקות](docs/TESTING.md) · [מגבלות](docs/LIMITATIONS.md) · [הרחבה עתידית](docs/EXTENDING.md)

</div>

---

## Maslul – personal year planner (Hebrew, RTL)

A local-first yearly planner: goals across four life areas, 12 monthly plans, habits with streaks, finances, reading list, journal and trips. No server, no account – data lives in the browser with full JSON backup/restore. First run shows a landing page and a 6-step setup that must be completed before the app opens.

```bash
npm install && npm run dev
```

Deploys to GitHub Pages via the included workflow (Settings → Pages → Source: GitHub Actions).

## License

[MIT](LICENSE)
