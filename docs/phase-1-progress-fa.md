# فاز ۱ — گزارش پیشرفت: هسته سامانه و ورود موبایل

## دامنه انجام‌شده در این گام
- تغییرات روی Branch `feature/phase-1-core`؛ فایل‌های قبلی سایت شخصی حفظ شده‌اند.
- Backend FastAPI با سازمان چندمستاجری، کاربران/نقش‌ها، تیم، زون، کانال، عضویت‌ها و Audit Log.
- ورود نام‌کاربری/رمز با کد سازمان، JWT کوتاه‌عمر و Refresh چرخشی، کنترل مجوز سمت سرور و Bootstrap یک‌باره Owner.
- اپ Flutter: ورود فارسی RTL، تم تاکتیکی تیره، Riverpod، Dio، نگهداری توکن در Secure Storage، بازیابی نشست و refresh/retry خودکار 401؛ Owner/Admin مدیریت کاربران/تیم/زون/کانال و Team Lead مدیریت اعضای تیم‌های تخصیص‌یافته را می‌بیند. قابلیت‌های آینده صریحاً غیرفعال نمایش داده می‌شوند.

## قراردادهای فعلی
- مسیر API: `/api/v1`; سلامت سرویس: `/health`.
- `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`؛ `GET /api/v1/me`.
- Login فعلاً `organization_code`, `login`, `password` می‌گیرد و صفحه موبایل کد سازمان را دستی می‌پرسد؛ روش نهایی انتخاب سازمان (کد/لینک/QR) پیش از پایلوت بازبینی شود.
- Owner/Admin مدیریت کاربران و ساختار سازمانی را انجام می‌دهند. کاربر غیرمدیر فقط تیم/کانال تخصیص‌یافته را می‌بیند. Admin نمی‌تواند Owner یا Admin جدید بسازد؛ فقط Owner می‌تواند Admin بسازد.
- Access token فقط هویت/tenant را حمل می‌کند؛ نقش از DB خوانده می‌شود تا تغییر نقش فوراً اثر کند.
- Access JWT کوتاه‌عمر (پیش‌فرض ۱۵ دقیقه) و Refresh Token تصادفیِ opaque با Hash سمت DB، انقضای ۳۰ روزه و rotation پیاده‌سازی شده است. استفاده مجدد از Refresh باطل‌شده باعث ابطال خانواده توکن می‌شود؛ Logout، Refresh همان نشست را باطل می‌کند. Access JWT صادرشده تا پایان عمر کوتاهش معتبر می‌ماند؛ ابطال بلادرنگ Access Token هنوز وجود ندارد.
- CRUD اولیه سازمان/کاربر/تیم/زون/کانال شامل ایجاد، فهرست tenant-scoped، تغییر و غیرفعال‌سازی نرم (soft disable) اضافه شده است. ویرایش سازمان فقط برای Owner است؛ سرپرست تیم فقط اعضای همان تیم را مدیریت می‌کند؛ نقش‌های بالاتر فقط توسط Owner تخصیص می‌یابند. کاربر عادی، تیم/کانال غیرفعال یا خارج از انتساب خود را دریافت نمی‌کند.
- مسیرهای مدیریتی افزوده‌شده: `GET/PATCH /api/v1/organization`, `PATCH /api/v1/users/{id}`, `PATCH /api/v1/teams/{id}`, `PATCH /api/v1/zones/{id}`, `PATCH /api/v1/channels/{id}`, و افزودن/حذف عضویت تیم/کانال. سرپرست تیم roster تیم خود و جست‌وجوی کاربران واجد شرایط همان tenant را دریافت می‌کند. حذف داده عملیاتی در این گام فیزیکی نیست؛ از وضعیت disabled استفاده می‌شود.
- GitHub Actions برای Ruff، تست Backend، رفت‌وبرگشت Migration و `flutter analyze/test` افزوده شده است؛ workflow هنوز روی GitHub راه‌دور اجرا نشده است.

## اجرای محلی و تست
1. در `backend/` یک محیط مجازی بسازید و `pip install -r requirements-dev.txt` اجرا کنید (شامل Ruff برای lint/format است).
2. `JWT_SECRET` تصادفی حداقل ۳۲ بایتی و `DATABASE_URL` را در محیط تنظیم کنید؛ مقادیر واقعی هرگز وارد Git نشوند.
3. Migrationها را با `alembic upgrade head` از مسیر `backend/` اعمال کنید.
4. برای پایگاه‌داده‌ای که Migration شده، `python -m app.bootstrap` را با `BOOTSTRAP_ORG_CODE`, `BOOTSTRAP_ORG_NAME`, `BOOTSTRAP_OWNER_LOGIN`, `BOOTSTRAP_OWNER_NAME`, `BOOTSTRAP_OWNER_PASSWORD` اجرا کنید.
5. `pytest -q` و سپس `uvicorn app.main:app --reload` را از مسیر `backend/` اجرا کنید.
6. در `mobile/`، `flutter pub get`, `flutter analyze`, `flutter test` را اجرا کنید؛ برای اتصال، `--dart-define=API_BASE_URL=<آدرس>/api/v1/` لازم است. جزئیات emulator و دستگاه فیزیکی در `mobile/README.md` است.

## وضعیت آزمون‌های این گام
- Backend: ۱۱ تست موفق؛ Ruff check/format؛ Migration upgrade/downgrade/upgrade و `alembic check` موفق روی SQLite.
- Flutter: `flutter analyze` بدون issue؛ ۸ تست (۵ widget/صفحه، شامل Owner/Admin و Team Lead و عضویت تیم؛ ۳ repository/token-refresh) موفق روی Flutter 3.50.3.
- Android APK و iOS build روی ابزار native اجرا نشده‌اند؛ Android SDK و Xcode در محیط حاضر نیستند. تست native، signing و یکپارچگی API با سرور زنده هنوز لازم‌اند.

## موارد باز پیش از تکمیل فاز ۱
- Migration اولیه Alembic افزوده و مسیر Bootstrap از `create_all` جدا شده است؛ آزمون Upgrade/Downgrade و تولید Migration اختصاصی PostgreSQL/PostGIS هنوز باید در CI/محیط PostgreSQL انجام شود. `create_all` فقط برای آزمون‌های SQLite استفاده شده است.
- Rate limiting توزیع‌شده ورود، سیاست قفل حساب، تغییر/بازیابی رمز و Audit ورود ناموفق.
- ابطال فوری Access Token در Logout؛ در حال حاضر فقط Refresh نشست باطل می‌شود و Access JWT حداکثر تا پایان TTL کوتاهش قابل استفاده است.
- آزمون‌های PostgreSQL و تست واقعی tenant-isolation در سطح دیتابیس، نه فقط SQLite.
- موبایل: ایجاد/فهرست/فعال‌سازی کاربران و موجودیت‌های سازمانی، و جست‌وجو/افزودن/برداشتن عضویت تیم (برای Team Lead فقط تیم‌های مجاز) پیاده شده است؛ ویرایش نام/نقش و رابط مدیریت عضویت کانال هنوز باقی است. هیچ تست end-to-end با سرور زنده اجرا نشده است.
- ساخت Native APK/IPA، signing، حداقل نسخه‌های پشتیبانی و شناسه نهایی بسته پیش از انتشار تعیین/آزموده شوند.
