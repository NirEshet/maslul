# מבנה הנתונים

כל הנתונים הם אובייקט `AppData` אחד (`src/domain/models.ts`), שנשמר כ-JSON תחת המפתח `maslul-planner:data` ב-LocalStorage. עותק קודם אחד נשמר תחת `maslul-planner:prev` לשחזור במקרה של שמירה פגומה.

תאריכים: `yyyy-MM-dd` (תאריך מקומי, לא UTC). חותמות זמן: ISO מלא. מזהים: UUID.

| ישות | שדות עיקריים | הערות |
|---|---|---|
| `profile` | name, year, areas[4], booksTarget, quotes[], onboarded | שם, שנת תכנון, שמות תחומי החיים, יעד ספרים, משפטים מתחלפים, האם הושלם תהליך ההגדרה |
| `Goal` | title, description, area, targetDate, status, progressMode, manualProgress, milestones[], notes, progressHistory[] | area: career / business / finance / personal. status: not_started / in_progress / completed / paused |
| `Milestone` | title, dueDate?, done | בתוך היעד. אבני דרך עם תאריך מופיעות גם במסך החודש המתאים |
| `Task` | title, description, month (1–12), dueDate?, status, goalId?, order, subtasks[] | status: todo / in_progress / done / postponed. `order` קובע סדר בתוך החודש |
| `MonthPlan` | month, focus[] (מטרות החודש), notes | 12 רשומות |
| `Habit` | name, description, frequency, days[] (0=ראשון), weeklyTarget, startDate, completions[] | daily = בימים קבועים; weekly = X פעמים בשבוע |
| `finance` | settings.annualSavingsGoal, months[]: income, sideIncome, expenses, savings, investments, notes | סכומים בשקלים, מספרים שלמים |
| `Book` | title, author, month?, status, startDate?, endDate?, summary, insights | status: planned / reading / done |
| `JournalEntry` | type, title, content, createdAt, updatedAt | createdAt נקבע ברגע השמירה הראשונה |
| `LifeEvent` | name, location, startDate, endDate, description, budget, status, tentative | `tentative` = לא ודאי; מוצג במסגרת מקווקוות ולא כמאושר |

## חישובים (src/logic)

- **התקדמות יעד (אוטומטי):** (אבני דרך שהושלמו + משימות מקושרות שהושלמו) ÷ (כל אבני הדרך + משימות מקושרות שלא נדחו). יעד "הושלם" = 100%.
- **התקדמות יעד (ידני):** הערך שהמשתמש קבע.
- **מדד שנתי:** ממוצע התקדמות היעדים, ללא יעדים בהשהיה. מוצג לצד אחוז השנה שחלף.
- **מדד חודשי:** משימות שהושלמו ÷ משימות החודש (ללא נדחו).
- **היסטוריית התקדמות:** נקודה אחת ליום לכל יעד, נרשמת אוטומטית כשההתקדמות משתנה.
- **הרגל – עמידה ביעד:** יומי – ימי ביצוע שסומנו ÷ ימי ביצוע מאז תאריך ההתחלה. שבועי – שבועות שעמדו ביעד ÷ שבועות. היום/השבוע הנוכחי נספר רק אם כבר הושלם.
- **הרגל – רצף:** ימי ביצוע (או שבועות) רצופים שהושלמו. ימים שאינם ימי ביצוע לא שוברים רצף.
- **חיסכון:** התקדמות ליעד = (חיסכון + השקעות) ÷ יעד שנתי.

## גרסאות Schema

`schemaVersion` נוכחי: **2** (v1→v2 מוסיף שנה, תחומי חיים ו-onboarded; נתונים קיימים משודרגים אוטומטית) (`src/data/schema.ts`). כל טעינה וכל ייבוא עוברים `migrate()` ואז אימות Zod מלא.
לשינוי מבני: מעלים את `SCHEMA_VERSION` ומוסיפים פונקציה ל-`MIGRATIONS` שממירה מהגרסה הקודמת.
