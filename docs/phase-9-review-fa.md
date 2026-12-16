# گزارش بازبینی فاز ۹ — آمادگی عملیاتی

## وضعیت

فاز ۹ روی شاخهٔ محلی `feature/phase-9-operations-readiness` برای بازبینی آماده است؛ هنوز commit، push یا merge نشده است. فاز ۸ در commit `7aeb6fd` باقی است.

## تغییرات

- job سرویس‌محور CI با PostgreSQL 16 و Redis 7 افزوده شد.
- CI زنجیرهٔ migration را روی PostgreSQL واقعی job، به‌ترتیب upgrade به head، downgrade به base و upgrade مجدد آزمایش می‌کند.
- تست integration اختیاری production readiness، PostgreSQL و Redis را بررسی می‌کند؛ rate limit بین دو نمونهٔ مستقل برنامه باید مشترک باشد.
- readiness اکنون هم query دیتابیس و هم سلامت backend rate limit را بررسی می‌کند؛ خرابی dependency پاسخ `503` می‌دهد، در حالی که `/health` فقط liveness است.
- در `APP_ENV=production` فقط URLهای `redis://` یا `rediss://` برای rate limit پذیرفته می‌شوند.
- job عملیاتی backup را با GPG رمز می‌کند، روی دیتابیس دوم restore می‌کند و وجود رکورد sentinel را با query تأیید می‌کند.
- Runbook فارسی انتشار، secretها، شبکه، readiness، backup/restore، rollback و رخدادها اضافه شد؛ README وضعیت شاخه‌ها و محدودیت‌ها به‌روز شد.

## راستی‌آزمایی محلی

- `ruff check backend/app backend/tests`: موفق.
- `JWT_SECRET=... pytest -q backend/tests`: **۳۹ موفق، ۱ مورد integration ردشده (skip)**.
- هشدار موجود: deprecation مربوط به استفادهٔ `httpx` در Starlette TestClient.
- YAML workflow با parser بررسی شد و jobهای backend، operations-integration و mobile قابل‌خواندن‌اند.

## موارد هنوز تأییدنشده

- سرور PostgreSQL، Redis، Docker/Podman و `actionlint` در محیط محلی موجود نیستند. بنابراین migration روی PostgreSQL، rate limit واقعی Redis و مسیر backup/restore واقعی هنوز اجرا نشده‌اند.
- این بررسی‌ها در job جدید GitHub Actions اجرا خواهند شد؛ چون push/merge مجاز نشده، اجرای remote CI در این مرحله انجام نشده است. نتیجهٔ job باید پس از اجرای مجاز CI بازبینی شود.
- backup/restore CI فقط از دادهٔ ساختگی و کلید test-only استفاده می‌کند؛ جایگزین تمرین restore محیط staging/production، تعیین RPO/RTO، retention، alerting یا تست incident نیست.
- استقرار HTTPS واقعی، محدودسازی شبکه/DB در cloud، Flutter/device tests و اتصال واقعی رادیو خارج از امکان این محیط‌اند.

## فایل‌های تغییرکرده

`.github/workflows/backend-ci.yml`, `README.md`, `backend/app/main.py`, `backend/tests/test_security_delivery.py`, `backend/tests/test_production_readiness.py`, `docs/phase-9-operations-runbook-fa.md`, `docs/phase-9-review-fa.md`.

**تصمیم لازم:** لطفاً این فاز را بازبینی کنید. هیچ commit، push یا merge نشده است. نتیجهٔ سرویس‌محور CI پس از اجرا باید جداگانه بررسی شود.
