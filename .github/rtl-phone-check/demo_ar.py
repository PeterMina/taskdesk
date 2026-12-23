"""Puts Arabic chats (and one English one, as the control) on top of the apps' built-in demo.
Usage: demo_ar.py <web/demo.json> <out.json>. Only for the phone pictures; the unit tests run with the real file.
No "##" in the texts: the demo passes them through tr(), which drops what follows it (a key's context)."""
import json
import sys

REPLY = """وجدت السبب. الدالة `save()` تُستدعى قبل أن يكتمل تحميل البيانات.

`web/App.tsx` هو الملف الذي يحتاج إلى التعديل:

- انقل استدعاء `save()` إلى داخل `useEffect`.
- أضف اختبارًا جديدًا في `web/save.test.ts`.
- شغّل `pnpm test` للتأكد.

```ts
useEffect(() => {
  if (loaded) save();
}, [loaded]);
```

> ملاحظة: لم أغيّر أي ملف بعد.

The fix is small: سطر واحد فقط."""

RICH = """# الخطوات

1. افتح الملف `web/App.tsx`.
2. انقل الاستدعاء:
   - داخل `useEffect`
   - بعد تحميل البيانات
3. شغّل `pnpm test`.

| الملف | التغيير |
| --- | --- |
| web/App.tsx | نقل سطر واحد |
| web/save.test.ts | اختبار جديد |
| الحالة | Ready. |
| الحجم | 3 files (web) |

- First item in English
- البند الثاني بالعربية.

* البند الأول بالعربية
* Second item in English.
* Run `pnpm test` first."""

CARD = """اتبع هذه الخطوات لتفعيل الحفظ:

1. افتح الإعدادات.
2. اختر `Logins` ثم اضغط حفظ.
3. Run `pnpm test` first.

> [!WARNING]
> هذا يغيّر الإعداد لكل المهام.

> مرحبا يا فريق، انتهيت من المراجعة وكل شيء جاهز للدمج.

| | |
| --- | --- |
| الملف | web/App.tsx |
| الحالة | Ready. |"""

ENGLISH = """# What I found

The `save()` call runs before the data has loaded. See `web/App.tsx`.

1. Move the call into `useEffect`.
2. Add a test in `web/save.test.ts`:
   - one for a slow load
   - one for a failed load

> Nothing is changed yet.

| File | Change |
| --- | --- |
| web/App.tsx | move one call |
| web/save.test.ts | new test |"""


def user(i, text):
    return {"id": i, "at": 1, "kind": "user", "text": text, "by": "person", "mode": "continue"}


def said(i, text):
    return {"id": i, "at": 2, "kind": "assistant", "text": text}


CHATS = [
    ("ar1", "إصلاح حفظ الإعدادات", "لم أغيّر أي ملف بعد.", None,
     [user("ar1a", "لماذا لا تُحفظ الإعدادات؟ انظر في `web/App.tsx`."), said("ar1b", REPLY)]),
    ("ar2", "خطوات التعديل وجدول الملفات المتأثرة في هذا التغيير", "شغّل الاختبارات أولًا.", None,
     [user("ar2a", "اكتب الخطوات في جدول."), said("ar2b", RICH)]),
    ("ar3", "تفعيل الحفظ التلقائي", "كل شيء جاهز للدمج.", "done",
     [user("ar3a", "فعّل الحفظ التلقائي."),
      {"id": "ar3b", "at": 4, "kind": "done", "summary": CARD, "links": [], "nextSteps": []}]),
    ("en1", "Fix saving the settings", "Nothing is changed yet.", None,
     [user("en1a", "Why are the settings not saved?"), said("en1b", ENGLISH)]),
]

with open(sys.argv[1], encoding="utf-8") as f:
    demo = json.load(f)
tasks = []
for n, (tid, title, preview, pending, events) in enumerate(CHATS):
    task = {"id": tid, "title": title, "folder": "web", "ago": 60000 * (n + 1), "preview": preview}
    if pending:
        task["pending"] = pending
    tasks.append(task)
    demo["events"][tid] = events
assert "##" not in json.dumps([c[4] for c in CHATS])
demo["tasks"] = tasks + demo["tasks"]
with open(sys.argv[2], "w", encoding="utf-8") as f:
    json.dump(demo, f, ensure_ascii=False)
print("demo:", [t["id"] for t in demo["tasks"]])
