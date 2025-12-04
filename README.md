# Telegram GPT-4 Bot

ملف المشروع يحتوي ثلاث نسخ: نسخة بسيطة، نسخة متقدمة، ونسخة نهائية موصى بها.

## المتطلبات
- Node.js 18+
- npm
- مفتاح OpenAI API
- توكن بوت تيليجرام

## تثبيت
```bash
npm install
```

## تشغيل النسخ
- بسيطة:
```bash
node bot.js
```
- متقدمة:
```bash
node bot-advanced.js
```
- نهائية (موصى بها):
```bash
node bot-final.js
```

## ملاحظة أمنية
لا تحفظ المفاتيح داخل المشروع في Git. استخدم متغيرات البيئة.



## نشر على Render (مستحسن)

1. ادفع الكود إلى GitHub.
2. اربط المستودع مع Render.
3. استخدم `web` service وادخل `npm install` و `node bot-final.js`.
4. في Environment Variables ضع `TELEGRAM_BOT_TOKEN`, `OPENAI_API_KEY`, و `WEBHOOK_URL` (مثال: https://<your-service>.onrender.com)

ملاحظة: لعمل Webhook ضع `WEBHOOK_URL` (بدون path) و Render سيربطه مع التطبيق، وسيجري البوت في وضع Webhook — أسرع وأقل استهلاكًا.
