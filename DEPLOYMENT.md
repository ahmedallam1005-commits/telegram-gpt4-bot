# نشر البوت (موجز)

### خيارات مجانية جيدة
- Render (سهل ومستقر)
- Railway
- Fly.io

### مثال سريع باستخدام PM2 على VPS
1. انسخ المشروع للخادم
2. ثبت Node.js و npm
3. ثبت PM2: `npm i -g pm2`
4. شغل: `pm2 start bot-final.js --name telegram-bot`

### Dockerfile مثال
```dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
CMD ["node","bot-final.js"]
```

### نصائح
- استخدم متغيرات البيئة للمفاتيح (TELEGRAM_BOT_TOKEN & OPENAI_API_KEY)
- راقب استهلاك OpenAI لأن الخدمة مدفوعة حسب الاستخدام.

