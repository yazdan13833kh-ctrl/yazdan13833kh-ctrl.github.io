# فاز ۱ — گزارش گام نخست: هسته API

## دامنه این گام
- آغاز تغییرات در Branch `feature/phase-1-core` روی مخزن معرفی‌شده، بدون تغییر فایل‌های فعلی سایت شخصی.
- پایه FastAPI، سازمان چندمستاجری، کاربر/نقش پایه، تیم، زون، کانال، عضویت‌ها و Audit Log.
- ورود نام‌کاربری/رمز با کد سازمان، JWT دسترسی کوتاه‌عمر، و کنترل مجوز سمت سرور.
- Bootstrap یک‌باره مالک سازمان از متغیرهای محیطی؛ ثبت‌نام عمومی وجود ندارد.

## قراردادهای فعلی
- مسیر API: `/api/v1`; سلامت سرویس: `/health`.
- Login فعلاً `organization_code`, `login`, `password` می‌گیرد. شکل نهایی انتخاب/ورود کد سازمان در UX موبایل پیش از اتصال اپ بازبینی می‌شود.
- Owner/Admin مدیریت کاربران و ساختار سازمانی را انجام می‌دهند. کاربر غیرمدیر فقط تیم/کانال تخصیص‌یافته را می‌بیند. Admin نمی‌تواند Owner یا Admin جدید بسازد؛ فقط Owner می‌تواند Admin بسازد.
- Access token فقط هویت/tenant را حمل می‌کند؛ نقش از DB خوانده می‌شود تا تغییر نقش فوراً اثر کند.

## اجرای محلی و تست
1. در `backend/` یک محیط مجازی بسازید و `pip install -r requirements.txt` اجرا کنید.
2. `JWT_SECRET` تصادفی حداقل ۳۲ بایتی و `DATABASE_URL` را در محیط تنظیم کنید؛ مقادیر واقعی هرگز وارد Git نشوند.
3. Migrationها را با `alembic upgrade head` از مسیر `backend/` اعمال کنید.
4. برای پایگاه‌داده‌ای که Migration شده، `python -m app.bootstrap` را با `BOOTSTRAP_ORG_CODE`, `BOOTSTRAP_ORG_NAME`, `BOOTSTRAP_OWNER_LOGIN`, `BOOTSTRAP_OWNER_NAME`, `BOOTSTRAP_OWNER_PASSWORD` اجرا کنید.
5. `pytest -q` و سپس `uvicorn app.main:app --reload` را از مسیر `backend/` اجرا کنید.

## موارد باز پیش از تکمیل فاز ۱
- Migration اولیه Alembic افزوده و مسیر Bootstrap از `create_all` جدا شده است؛ آزمون Upgrade/Downgrade و تولید Migration اختصاصی PostgreSQL/PostGIS هنوز باید در CI/محیط PostgreSQL انجام شود. `create_all` فقط برای آزمون‌های SQLite استفاده شده است.
- افزودن Refresh rotation / logout و ابطال session؛ فعلاً فقط access token کوتاه‌عمر پیاده‌سازی شده.
- Rate limiting ورود، سیاست قفل حساب، تغییر/بازیابی رمز، مدیریت وضعیت کاربر و Audit ورود ناموفق.
- آزمون‌های PostgreSQL و تست واقعی tenant-isolation در سطح دیتابیس، نه فقط SQLite.
- اتصال اپ Flutter و فرم/سیاست انتخاب کد سازمان.

## محدودیت تحویل مخزن
این محیط مخزن عمومی را Clone و Branch محلی می‌کند، اما GitHub connector در این گفتگو در دسترس نیست؛ بنابراین Push به GitHub انجام‌پذیر نیست. پس از تست/Commit، باید Branch با دسترسی مالک مخزن Push شود یا Patch ارائه‌شده اعمال شود. هیچ Secret در مخزن اضافه نشده است.
