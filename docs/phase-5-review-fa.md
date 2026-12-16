# بازبینی فاز ۵ — تماس صوتی (Duplex و PTT)

**شاخه:** `feature/phase-5-calls`  
**وضعیت:** پیاده‌سازی اولیه آمادهٔ بازبینی کد است؛ فاز از نظر عملیاتی/پذیرش نهایی تکمیل نشده.  
**Commit فاز ۵:** هنوز ساخته نشده؛ push و merge هم انجام نشده‌اند.

## هدف و تصمیم دامنه
به انتخاب مالک محصول، هر دو حالت تماس صوتی در این فاز پیاده‌سازی شده‌اند:

- **Duplex:** انتشار/دریافت صوت زنده با اتصال LiveKit.
- **PTT:** درخواست نوبت، نگه‌داشتن دکمه برای صحبت، تمدید lease، و آزادسازی نوبت هنگام رهاکردن دکمه یا خروج/رفتن برنامه به پس‌زمینه.

تماس‌ها در محدودهٔ tenant و تیم اعمال می‌شوند. کاربر Viewer از انتخاب عضو، دعوت و دریافت توکن تماس منع شده است. ضبط تماس در این پیاده‌سازی وجود ندارد.

## آنچه در کد آمده است

- Backend: ایجاد و دریافت تماس، دعوت/پذیرش/رد، صدور توکن کوتاه‌عمر LiveKit با مجوزهای محدود، خروج از تماس و مدیریت نوبت PTT. آدرس سرویس رسانه الزاماً `wss://` است؛ رقابت بر سر lease با قفل و بررسی مجدد وضعیت کنترل می‌شود.
- Mobile: صفحهٔ مدیریت تماس و انتخاب حالت duplex/PTT؛ صفحهٔ تماس زنده با کنترل میکروفن، وضعیت شرکت‌کنندگان/نوبت و مدیریت چرخهٔ عمر برنامه.
- Migration برای جلسه‌ها و شرکت‌کنندگان تماس، تنظیمات اختیاری LiveKit در `.env.example` و مجوزهای صوت/شبکهٔ Android اضافه شده‌اند.
- وقتی LiveKit پیکربندی نشده باشد، backend توکن صادر نمی‌کند و اتصال صوتی واقعی برقرار نمی‌شود؛ این حالت در UI نیز توضیح داده شده است.

## شواهد آزمون فعلی

| بررسی | نتیجه |
|---|---|
| `ruff format app tests` و `ruff check app tests` | موفق |
| `JWT_SECRET=… pytest -q` در backend | **۲۵ موفق**؛ یک هشدار deprecation مربوط به Starlette/httpx |
| `flutter analyze --no-pub` | **No issues found**؛ حدود ۱۱ دقیقه زمان برد |
| آزمون `call_management_screen_test.dart` | **۲ تست موفق**: operator و انتخاب حالت/اعضا؛ viewer و محدودیت شروع تماس |
| اجرای کامل `flutter test --no-pub --concurrency=1` | در سقف ۲۵ دقیقه تمام نشد؛ این نتیجه نه قبولی کامل است و نه نشان‌دهندهٔ شکست قطعی آزمون‌های باقی‌مانده |
| آزمون‌های migration | پیش‌تر upgrade، downgrade و upgrade مجدد و `alembic check` موفق بودند؛ پس از آخرین تغییرات تماس، migration تغییر نکرده است |

## معیارهای فاز ۵ که هنوز اثبات نشده‌اند

1. اتصال به LiveKit واقعی و مکالمهٔ دوطرفه؛ اندازه‌گیری تأخیر یک‌طرفه زیر ۳۰۰ms.
2. تماس گروهی با حداقل ۵ نفر و ارزیابی کیفیت، RTT، jitter و packet loss.
3. تست قطع/وصل شبکه، مجوز میکروفن، خروجی صوت، background/صفحهٔ خاموش و آزمون روی دستگاه واقعی.
4. تأیید عملی DTLS-SRTP و پیکربندی امن سرویس در محیط استقرار.
5. اجرای کامل مجموعهٔ آزمون Flutter؛ اجرای قبلی به‌علت زمان طولانی محیط به سقف اجرا رسید.

**بنابراین:** وضعیت درست «پیاده‌سازی و آزمون‌های بخشی آمادهٔ بازبینی» است، نه «فاز ۵ پذیرفته/آمادهٔ تولید».

## فایل‌های اصلی برای بازبینی

- `backend/app/calls.py`
- `backend/app/models.py` و `backend/app/schemas.py`
- `backend/migrations/versions/5b7a1c9d4e20_add_call_sessions_and_participants.py`
- `backend/tests/test_calls.py`
- `mobile/lib/features/call/data/call_repository.dart`
- `mobile/lib/features/call/presentation/call_management_screen.dart`
- `mobile/lib/features/call/presentation/live_call_screen.dart`
- `mobile/test/call_management_screen_test.dart`
- `docs/phase-0-spec-fa.md` و `README.md`

## وضعیت تغییرات Git

تمام تغییرات فاز ۵ هنوز در شاخهٔ محلی `feature/phase-5-calls` هستند و Commit نشده‌اند. هیچ push یا merge انجام نشده است. طبق روال بازبینی، تا دریافت نظر شما به فاز بعدی نمی‌روم.
