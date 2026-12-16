# فاز ۹ — آمادگی عملیاتی، آزمون PostgreSQL/Redis و Runbook

## هدف و دامنه

این فاز فاصلهٔ بین تست‌های SQLite محلی و سرویس‌های موردنیاز production را کم می‌کند: CI با PostgreSQL و Redis موقت بالا می‌آید، migrationها را روی PostgreSQL upgrade/downgrade/upgrade می‌کند، endpoint آمادگی DB و Redis و rate limit مشترک بین دو worker را می‌آزماید، و backup/restore رمزگذاری‌شده را با دادهٔ واقعی آزمایشی در PostgreSQL اجرا و نتیجه را می‌خواند. این کار، استقرار production یا تمرین restore دادهٔ مشتری نیست.

## پیش از استقرار واقعی

مقادیر واقعی را فقط از secret manager و تنظیمات زیرساخت وارد کنید؛ هرگز در Git یا log pipeline قرار ندهید:

- `APP_ENV=production`
- `DATABASE_URL=postgresql+psycopg://...` با TLS اجباری در شبکهٔ عملیاتی و کاربر DB با حداقل دسترسی لازم
- `RATE_LIMIT_STORAGE_URI=rediss://...` ترجیحاً با TLS، احراز هویت و شبکهٔ خصوصی
- `JWT_SECRET` تصادفی و حداقل ۳۲ بایت؛ `JWT_ISSUER` و زمان انقضای token طبق سیاست مصوب
- `CORS_ALLOW_ORIGINS` شامل originهای دقیق UI؛ نه wildcard
- `RATE_LIMIT_TRUSTED_PROXIES` فقط CIDRهای proxyهای تحت کنترل؛ proxy باید forwarding header را بازنویسی کند
- مسیر ذخیرهٔ رسانه و backup روی volume خصوصی، رمزگذاری‌شده و جدا از ماشین/volume پایگاه داده

PostgreSQL و Redis را از اینترنت عمومی قابل دسترسی نکنید. TLS ورودی باید در reverse proxy / load balancer دارای مدیریت گواهی terminate شود؛ خود FastAPI در این مخزن پیکربندی TLS ورودی نمی‌کند. فقط پورت HTTPS را منتشر کنید و forwarding headers را از proxy قابل اعتماد محدود کنید.

## بررسی سلامت و انتشار

1. نسخهٔ پشتیبان قابل‌خواندن و checksum آن را پیش از تغییر schema بررسی کنید.
2. روی staging، image/version جدید را با همان نوع PostgreSQL و Redis اجرا کنید.
3. migration را با هویت عملیاتی محدود اجرا کنید؛ اگر migration با نسخهٔ قبلی سازگار نیست، ترتیب expand/migrate/contract را رعایت کنید.
4. `/health` فقط زنده‌بودن process را می‌سنجد. `/health/ready` باید query پایگاه داده و ping storage محدودیت درخواست را هر دو موفق کند؛ در غیر این صورت `503` می‌دهد.
5. پس از استقرار، ورود آزمایشی، CORS از origin مجاز و نامجاز، limit مشترک بین workerها، ثبت ممیزی، cleanup زمان‌بندی‌شده و ارسال log/هشدار را در staging بررسی کنید.
6. پس از معیارهای پذیرش و تأیید اپراتور، ترافیک را تدریجی منتقل کنید؛ در این مخزن تنظیمات load balancer یا rollout خودکار تعریف نشده است.

## Backup، Restore و Rollback

### Backup زمان‌بندی‌شده

- `backend/scripts/backup_postgres.sh` را در scheduler بیرونی اجرا کنید.
- `DATABASE_URL`، `BACKUP_DIR` روی volume مستقل، و `BACKUP_PASSPHRASE_FILE` با دسترسی محدود لازم‌اند.
- archive با GPG AES-256 رمز می‌شود و فایل checksum کنار آن تولید می‌شود. فایل passphrase را کنار archive نگه ندارید؛ کلید را جدا، قابل چرخش و قابل بازیابی از secret manager نگه دارید.
- انتقال نسخه به storage بیرونی/immutable و آزمون دوره‌ای checksum و restore مسئولیت زیرساخت است و در کد برنامه خودکار نشده.
- نگهداری، rotation، RPO/RTO و هشدار شکست backup باید توسط مالک عملیات تعیین و پایش شوند.

### Restore آزمایشی/واقعی

1. هرگز مقصد را از روی حدس انتخاب نکنید؛ `DATABASE_URL` باید به دیتابیس restore مجزا اشاره کند.
2. پیش از اجرا checksum را بررسی کنید؛ اسکریپت در صورت نبود `ALLOW_DESTRUCTIVE_RESTORE=yes`، checksum نامعتبر یا passphrase ناموجود متوقف می‌شود.
3. ابتدا restore را روی staging از archive رمزگذاری‌شده انجام دهید و شمارش/سازگاری داده‌ها و login/readiness را تأیید کنید.
4. restore اسکریپت `--clean --if-exists` دارد و روی مقصد مخرب است. archive رمزگذاری‌شده، hash، log عملیات و تأیید اپراتور را ثبت کنید؛ هرگز روی production تمرین نکنید.
5. در رخداد، با DBA و مسئول incident هماهنگ کنید. برای schema ناسازگار، rollback کد به‌تنهایی کافی نیست. از migration downgrade مخرب به‌عنوان rollback پیش‌فرض استفاده نکنید؛ ترجیح با forward-fix یا بازگردانی هماهنگ‌شده به DB جدید و تغییر کنترل‌شدهٔ اتصال است.

## بازیابی و پاسخ به رخداد

- **Readiness برابر 503:** بررسی شبکه/DNS/TLS/credential و سلامت PostgreSQL و Redis؛ secrets را در log چاپ نکنید. اگر Redis در دسترس نیست، rate limiting را با storage حافظه‌ای جایگزین نکنید؛ سرویس را طبق سیاست fail closed نگه دارید.
- **Rate limit نامتعارف:** ابتدا IP واقعی اتصال و زنجیرهٔ proxy را بررسی کنید؛ CIDR ناشناس را trusted نکنید و X-Forwarded-For را از کاربر نپذیرید.
- **Backup نامعتبر یا restore ناموفق:** فایل را حذف/بازنویسی نکنید؛ checksum، archive جایگزین و وضعیت کلید را بررسی کنید. داده را بدون آزمون روی production overwrite نکنید.
- **Rollback انتشار:** ابتدا نسخهٔ قبلی برنامه را فقط در صورت سازگاری schema بازگردانید؛ در غیر این صورت ترافیک را محدود، schema/data را ارزیابی و تصمیم forward-fix یا restore را با DBA بگیرید.
- هر رخداد دسترسی/افشای secret یا داده باید طبق سیاست سازمان ثبت و به مسئول امنیت ارجاع شود.

## شواهد و محدودیت‌ها

Workflow `.github/workflows/backend-ci.yml` اکنون job مجزای `operations-integration` دارد که PostgreSQL 16 و Redis 7 را به‌صورت disposable اجرا می‌کند. این job migration واقعی، readiness، عبور rate limit مشترک بین دو app instance، و backup/restore GPG و تأیید ردیف بازیابی‌شده را بررسی می‌کند. اعتبارنامه‌های آن صرفاً test-only هستند.

در محیط توسعهٔ فعلی Docker/Podman و سرور PostgreSQL/Redis محلی موجود نیست؛ بنابراین job سرویس‌محور در اینجا قابل اجرا نبود. فقط تست‌های محلی backend اجرا می‌شوند؛ integration job باید در اجرای GitHub Actions پس از push/PR بررسی شود. هیچ backup/restore روی دیتابیس واقعی مشتری یا deployment واقعی انجام نشده است.
