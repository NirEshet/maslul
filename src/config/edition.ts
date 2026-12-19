/**
 * גרסה: product – דף פתיחה ותהליך הגדרה שבו המשתמש קובע את כל המשתנים.
 * אפשר להריץ עם VITE_EDITION=demo כדי לפתוח ישירות עם נתוני דוגמה (לפיתוח ולצילומי מסך).
 */
export type Edition = 'demo' | 'product';

export const EDITION: Edition = import.meta.env.VITE_EDITION === 'demo' ? 'demo' : 'product';
export const IS_PRODUCT = EDITION === 'product';

export const BRAND = {
  name: 'מסלול',
  tagline: 'מתכנן השנה האישי',
};

/** מפתח אחסון נפרד לכל גרסה, כדי ששתי הגרסאות לא ידרסו זו את זו באותו דפדפן */
export const STORAGE_PREFIX = IS_PRODUCT ? 'maslul-planner' : 'maslul-demo';
