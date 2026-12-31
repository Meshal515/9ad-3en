# صاد عين

لعبة أسئلة عربية لفريقين: 6 فئات، 36 سؤال، بنقاط 200 و400 و600. تشتغل على Cloudflare Workers مع قاعدة بيانات D1.

## التشغيل محليًا

```sh
npm install
npm run dev
```

## النشر

كل دفعة على الفرع المربوط في Cloudflare تنشر الموقع بالأمر `npx wrangler deploy`.
ملفات `migrations/` الجديدة تنزل على قاعدة البيانات بالأمر `npx wrangler d1 migrations apply DB --remote`.

## توليد الأسئلة

```sh
node tools/generate.mjs --all --dry-run     # يعرض الخطة بدون أي طلب
OPENAI_API_KEY=... node tools/generate.mjs geography
```

النموذج الافتراضي `gpt-6-luna`، ويتغير من `OPENAI_MODEL`. كل فئة موزعة على 12 موضوع. كل سؤال يمر على إجابة ثانية مستقلة، وينحذف إذا اختلفت الإجابتين أو تشابه مع سؤال موجود. راجع الملف الناتج قبل ما تنزله.

في جلسات Claude Code المفتاح محفوظ في إعدادات البيئة، فاستخدم `NODE_USE_ENV_PROXY=1 OPENAI_API_KEY=proxy-injected`.

## منع التكرار

كل سؤال ينفتح ينحفظ مع رمز الجمعة في جدول `plays`. اللعبة الجديدة تختار الأسئلة اللي ما انفتحت أول، وإذا خلصت ترجع الأقدم.

الخط: Alexandria برخصة SIL OFL، نصها في `public/fonts/LICENSE`.
