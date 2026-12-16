# گزارش بازبینی فاز ۸ — امنیت و تحویل

## وضعیت

تغییرات فاز ۸ روی شاخهٔ محلی `feature/phase-8-security-delivery` آمادهٔ بازبینی است؛ هنوز commit، push یا merge نشده است. فاز ۷ در commit محلی `24e228b` باقی است.

## تغییرات این فاز

- CORS فقط با originهای صریح پیکربندی‌شده فعال می‌شود؛ wildcard رد می‌شود.
- rate limit سراسری با storage قابل‌تنظیم افزوده شد؛ endpoint ورود محدودیت جداگانه و سخت‌گیرانه‌تر دارد. پاسخ‌های سلامت از محدودیت سراسری مستثنا هستند.
- آدرس forwarded فقط هنگامی پذیرفته می‌شود که اتصال از CIDR یک proxy مورد اعتماد آمده باشد؛ CIDR نامعتبر هنگام شروع برنامه خطا می‌دهد.
- endpoint زنده‌بودن `/health` و endpoint آمادگی `/health/ready` از هم جدا هستند؛ readiness اتصال DB را می‌آزماید.
- محیط production هنگام ساخت برنامه، SQLite و rate-limit storage حافظه‌ای را رد می‌کند. نمونهٔ env تنظیمات و مقادیر توسعه را مستند می‌کند.
- وابستگی `slowapi[redis]` برای پشتیبانی backend مشترک Redis درج شد.
- اسکریپت زمان‌بندی‌شدهٔ پاک‌سازی batchی داده‌های مکانی منقضی‌شده افزوده و با آزمون واحد پوشش داده شد.
- اسکریپت‌های backup/restore PostgreSQL افزوده شدند: dump رمزگذاری‌شده با AES-256، checksum، مجوز فایل محدود و محافظت صریح برای restore مخرب.

## راستی‌آزمایی

- `ruff check backend/app backend/tests`: موفق.
- `JWT_SECRET=... pytest -q backend/tests`: **۳۸ موفق**.
- آزمون‌های تازهٔ امنیت و نگهداشت، شامل rate limit عمومی و ورود، CORS، readiness، proxy مورد اعتماد، رد تنظیمات production و پاک‌سازی رکورد منقضی: موفق.
- `git diff --check`: موفق.
- `bash -n` برای اسکریپت‌های نگهداشت: موفق.
- مسیر رمزگذاری backup و کنترل جریان restore به‌صورت محلی با ابزارهای ساختگی `pg_dump`/`pg_restore` آزمایش شد؛ این آزمایش جای restore واقعی PostgreSQL را نمی‌گیرد.

هشدار تست: Starlette دربارهٔ استفاده از `httpx` در TestClient هشدار deprecation می‌دهد؛ تست‌ها سبز هستند، اما این هشدار وابستگی در تغییرات فاز حاضر رفع نشده است.

## نیازهای عملیاتی و موارد خارج از امکان این محیط

- در استقرار واقعی باید `APP_ENV=production`، PostgreSQL و Redis مشترک تنظیم شوند؛ secretها باید از secret manager بیایند. حافظهٔ in-memory فقط برای توسعه/تست است.
- اگر reverse proxy استفاده می‌شود، فقط CIDRهای واقعی و تحت‌کنترل آن را در `RATE_LIMIT_TRUSTED_PROXIES` قرار دهید و پیکربندی proxy باید هدر forwarding را بازنویسی کند.
- اجرای backup واقعی نیازمند PostgreSQL قابل‌دسترسی، volume جداگانهٔ محافظت‌شده، passphrase خارج از مخزن و زمان‌بندی بیرون از برنامه است. restore باید ابتدا روی محیط staging با archive واقعی تمرین شود؛ اجرای واقعی در این محیط انجام نشده است.
- آستانه‌های rate limit، originهای واقعی CORS، مانیتورینگ/هشدارها و سیاست نگهداری archive باید با محیط عملیاتی نهایی تنظیم شوند.
- آزمون‌های Flutter هنوز به‌علت timeout/compiler failure محیط تأیید نشده‌اند؛ تغییر موقتی Flutter بازگردانده شده است. اتصال رادیوی واقعی نیز بدون سخت‌افزار و SDK/protocol و مجوز رسمی قابل‌تأیید نیست.

## فایل‌های تغییرکرده

`backend/app/main.py`, `backend/app/maintenance.py`, `backend/requirements.txt`, `backend/.env.example`, `backend/tests/test_security_delivery.py`, `backend/tests/test_maintenance.py`, `backend/scripts/purge_expired_locations.sh`, `backend/scripts/backup_postgres.sh`, `backend/scripts/restore_postgres.sh`.

**تصمیم لازم:** پس از بازبینی این گزارش و تغییرات، برای رفتن به فاز بعدی تأیید کاربر لازم است. هیچ push یا merge انجام نشده است.
