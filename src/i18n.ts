import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const en = {
  brand: 'Haj Khalil Dastaviz & Sons', tagline: 'Traditional herbal apothecary', loading: 'Loading…',
  nav: { dashboard: 'Dashboard', orders: 'Orders', products: 'Products', parcels: 'Parcels', profile: 'Profile', wallet: 'Wallet', chat: 'Chat', tokens: 'Basalam API', users: 'Users', about: 'Developer' },
  role: { admin: 'Admin', operator: 'Operator' },
  auth: { setupTitle: 'Initial Sign Up', setupHint: 'Create the Admin account. This is shown only once.', setup: 'Sign Up', loginTitle: 'Sign In', login: 'Sign In', logout: 'Sign Out', username: 'Username', password: 'Password', passwordHint: 'At least 8 characters' },
  offline: { title: 'No internet connection', body: 'This application works online only. Check your connection and try again.', retry: 'Retry' },
  dash: { welcome: 'Welcome', jalali: 'Jalali date', gregorian: 'Gregorian date', clock: 'Local time', internet: 'Internet', api: 'Basalam API', online: 'Connected', down: 'Unreachable', brandText: 'Heritage of herbs, trusted by generations of customers.' },
  ops: { refresh: 'Refresh', empty: 'Nothing to show.', confirm: 'Confirm preparation', confirmAsk: 'Confirm parcel {{id}} on Basalam?', stock: 'Set stock', save: 'Save', done: 'Done.', id: 'ID', name: 'Name', status: 'Status', amount: 'Price / amount', qty: 'Stock', date: 'Date' },
  tok: { title: 'Basalam API tokens', hint: 'Saved tokens are encrypted and cannot be viewed again. Leave a field empty to keep the saved value.', access: 'Access Token', refresh: 'Refresh Token', label: 'Label', stored: 'Saved (encrypted)', test: 'Test connection', save: 'Save', remove: 'Remove', ok: 'Connected', invalid: 'Rejected', untested: 'Not verified', client: 'OAuth client (optional, for token refresh)', clientId: 'Client ID', clientSecret: 'Client Secret' },
  users: { title: 'Users and operators', add: 'Add user', role: 'Role', tabs: 'Allowed tabs', newPassword: 'New password', setPassword: 'Change password', remove: 'Delete', removeAsk: 'Delete user {{name}}?' },
  err: { UNKNOWN: 'Something went wrong.', OFFLINE: 'No internet connection.', BAD_LOGIN: 'Wrong username or password.', LOCKED: 'Too many attempts. Wait one minute.', BAD_USERNAME: 'Username: 3–32 letters, digits, dot, dash or underscore.', BAD_PASSWORD: 'Password must be 8–128 characters.', USERNAME_TAKEN: 'That username already exists.', REGISTRATION_CLOSED: 'Registration is closed.', FORBIDDEN: 'You do not have access.', UNAUTHENTICATED: 'Please sign in again.', ENCRYPTION_UNAVAILABLE: 'Windows encryption is unavailable.', ACCESS_REQUIRED: 'Enter an access token.', NO_TOKEN: 'No usable token for this action. Ask the admin.', NETWORK: 'Could not reach Basalam.', UNAUTHORIZED: 'Basalam rejected the token.', SCOPE_DENIED: 'This token lacks the required permission.', ENDPOINT_NOT_FOUND: 'Basalam did not recognise this address.', RATE_LIMITED: 'Too many requests. Try again shortly.', REFRESH_FAILED: 'Token refresh failed.', API_ERROR: 'Basalam returned an error.', NO_VENDOR: 'No vendor account was found for this token.', BAD_INPUT: 'Invalid value.', STORE_CORRUPT: 'A local data file is damaged.', TOKEN_ONLY: 'Token accepted; this specific scope was not checked.' },
};

const fa: typeof en = {
  brand: 'عطاری پسران حاج خلیل دست آویز', tagline: 'عطاری و داروهای گیاهی سنتی', loading: 'در حال بارگذاری…',
  nav: { dashboard: 'داشبورد', orders: 'سفارش‌ها', products: 'محصولات', parcels: 'مرسوله‌ها', profile: 'پروفایل', wallet: 'کیف پول', chat: 'گفتگو', tokens: 'API باسلام', users: 'کاربران', about: 'توسعه‌دهنده' },
  role: { admin: 'مدیر', operator: 'اپراتور' },
  auth: { setupTitle: 'ثبت‌نام اولیه', setupHint: 'حساب مدیر را بسازید. این صفحه فقط یک‌بار نمایش داده می‌شود.', setup: 'ثبت‌نام', loginTitle: 'ورود', login: 'ورود', logout: 'خروج', username: 'نام کاربری', password: 'رمز عبور', passwordHint: 'حداقل ۸ نویسه' },
  offline: { title: 'اتصال اینترنت برقرار نیست', body: 'این برنامه فقط به‌صورت آنلاین کار می‌کند. اتصال خود را بررسی کنید و دوباره تلاش کنید.', retry: 'تلاش دوباره' },
  dash: { welcome: 'خوش آمدید', jalali: 'تاریخ شمسی', gregorian: 'تاریخ میلادی', clock: 'ساعت', internet: 'اینترنت', api: 'API باسلام', online: 'متصل', down: 'در دسترس نیست', brandText: 'میراث گیاهان دارویی، مورد اعتماد نسل‌ها.' },
  ops: { refresh: 'به‌روزرسانی', empty: 'موردی برای نمایش نیست.', confirm: 'تأیید آماده‌سازی', confirmAsk: 'مرسوله {{id}} در باسلام تأیید شود؟', stock: 'ثبت موجودی', save: 'ذخیره', done: 'انجام شد.', id: 'شناسه', name: 'نام', status: 'وضعیت', amount: 'قیمت / مبلغ', qty: 'موجودی', date: 'تاریخ' },
  tok: { title: 'توکن‌های API باسلام', hint: 'توکن‌های ذخیره‌شده رمزنگاری می‌شوند و دوباره قابل مشاهده نیستند. برای حفظ مقدار قبلی، فیلد را خالی بگذارید.', access: 'توکن دسترسی', refresh: 'توکن تازه‌سازی', label: 'برچسب', stored: 'ذخیره‌شده (رمزنگاری‌شده)', test: 'آزمایش اتصال', save: 'ذخیره', remove: 'حذف', ok: 'متصل', invalid: 'رد شده', untested: 'تأیید نشده', client: 'کلاینت OAuth (اختیاری، برای تازه‌سازی توکن)', clientId: 'شناسه کلاینت', clientSecret: 'رمز کلاینت' },
  users: { title: 'کاربران و اپراتورها', add: 'افزودن کاربر', role: 'نقش', tabs: 'تب‌های مجاز', newPassword: 'رمز جدید', setPassword: 'تغییر رمز', remove: 'حذف', removeAsk: 'کاربر {{name}} حذف شود؟' },
  err: { UNKNOWN: 'خطایی رخ داد.', OFFLINE: 'اینترنت قطع است.', BAD_LOGIN: 'نام کاربری یا رمز عبور نادرست است.', LOCKED: 'تلاش بیش از حد. یک دقیقه صبر کنید.', BAD_USERNAME: 'نام کاربری: ۳ تا ۳۲ حرف، عدد، نقطه، خط تیره یا زیرخط.', BAD_PASSWORD: 'رمز عبور باید ۸ تا ۱۲۸ نویسه باشد.', USERNAME_TAKEN: 'این نام کاربری وجود دارد.', REGISTRATION_CLOSED: 'ثبت‌نام بسته است.', FORBIDDEN: 'دسترسی ندارید.', UNAUTHENTICATED: 'دوباره وارد شوید.', ENCRYPTION_UNAVAILABLE: 'رمزنگاری ویندوز در دسترس نیست.', ACCESS_REQUIRED: 'توکن دسترسی را وارد کنید.', NO_TOKEN: 'توکن قابل استفاده‌ای برای این کار نیست. به مدیر اطلاع دهید.', NETWORK: 'ارتباط با باسلام برقرار نشد.', UNAUTHORIZED: 'باسلام توکن را نپذیرفت.', SCOPE_DENIED: 'این توکن مجوز لازم را ندارد.', ENDPOINT_NOT_FOUND: 'باسلام این نشانی را نشناخت.', RATE_LIMITED: 'تعداد درخواست‌ها زیاد است. کمی بعد تلاش کنید.', REFRESH_FAILED: 'تازه‌سازی توکن ناموفق بود.', API_ERROR: 'باسلام خطا برگرداند.', NO_VENDOR: 'غرفه‌ای برای این توکن پیدا نشد.', BAD_INPUT: 'مقدار نامعتبر است.', STORE_CORRUPT: 'یکی از فایل‌های داده آسیب دیده است.', TOKEN_ONLY: 'توکن پذیرفته شد؛ خود این دسترسی بررسی نشد.' },
};

const saved = (() => { try { return localStorage.getItem('lang'); } catch { return null; } })();

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === 'fa' ? 'rtl' : 'ltr';
  try { localStorage.setItem('lang', lng); } catch { /* preference only */ }
});

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fa: { translation: fa } },
  lng: saved === 'en' ? 'en' : 'fa',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
