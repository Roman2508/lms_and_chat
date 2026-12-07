# LMS — ЖБФФК (розбита версія)

Відкривати `index.html` у браузері (збірка не потрібна). Усі `<script>` — звичайні, тому
глобальні `const`/`let` спільні між файлами; **порядок підключення в index.html важливий**.

## Де що правити

| Фіча / сторінка (hash) | JS | CSS |
|---|---|---|
| Ядро: тема, іконки, `$`, `I`, меню, `R`, `toast` | js/00-core.js | css/base.css, components.css |
| Курси `#courses` | js/10-courses-data.js, 12-page-courses.js | css/components.css |
| Категорії `#category` | js/11-categories-data.js, 13-page-category.js | css/category-tree.css |
| Курс `#course` (перегляд/редагування) | js/20-course-data.js, 21-page-course.js | css/course-contents.css, course-edit.css, course-covers.css |
| Завдання `#tasks` | js/22-page-tasks.js | css/tasks.css |
| Імпорт з Moodle `#import` | js/23-page-import.js | — |
| Мої курси `#mycourses` | js/30-page-mycourses.js | — |
| Налаштування `#settings` | js/31-page-settings.js | — |
| Завдання (здача) `#assignment` | js/40-page-assignment.js | css/ui-overlays.css |
| Тест: спільне | js/50-quiz-shared.js | — |
| Налаштування тесту `#quizset` | js/51-page-quiz-settings.js | css/quiz-setup.css |
| Питання тесту `#quizq` | js/52-page-quiz-questions.js | css/quiz-setup.css |
| Банки питань курсу `#qbank` | js/53-page-question-bank.js | css/question-bank.css |
| Імпорт питань (GIFT / Moodle XML / Google Форми) | js/56-question-import.js | css/question-import.css |
| Редактор питання `#qedit` | js/54-page-question-editor.js | css/question-editor.css |
| Проходження тесту `#quiz` | js/55-page-quiz-attempt.js | css/quiz-attempt.css |
| Учасники `#participants` | js/60-page-participants.js | css/participants-grading.css |
| Міст з чатом | js/61-chat-bridge.js, 90-app.js | css/chat-badge.css |
| Оцінювання `#grading` | js/62-page-grading.js | css/participants-grading.css |
| Перегляд роботи `#review` | js/63-page-review.js | css/review.css |
| Роутер, тема | js/90-app.js | — |

CSS зберіг у вихідному порядку (каскад не змінився). Частина класів (`.tabs`, `.it`, `.nd`, `.pt`...)
спільна для кількох сторінок — вони лежать у ui-*.css / category-tree.css / participants-grading.css.

## Банки питань (модель)

- Банк локальний для курсу. **Банк = корінь дерева категорій** (`QCAT`, елемент без `p`); `kind: "manual" | "quiz"`.
- У кожного тесту свій банк: створюється автоматично (`qQuizBank()`), коли в тест уперше додають питання
  (нове питання з редактора або імпорт зі сторінки тесту). Id банку тесту — `QSET.bank`.
- Додаткові банки створюються вручну на `#qbank` і наповнюються імпортом або в редакторі питання.
- Імпорт: `QI.gift`, `QI.xml`, `QI.gf` (парсери) → `qImportModal()` (прев'ю, вибір банку) → `qiApply()`.
  Категорії з Moodle XML/GIFT (`$CATEGORY`) стають підкатегоріями вибраного банку.
- Google Форми не мають експорту питань без OAuth, тому використовується скрипт Apps Script
  (`QI_GF_SCRIPT`) → JSON, який вставляють у вікно імпорту.
