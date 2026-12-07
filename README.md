# LMS і Chat — standalone workspace для EMS

Це один Vite SPA з **двома незалежними feature-модулями**: **LMS** та **Chat**.
Мета workspace — реалізувати повний UI, навігацію, адаптивність і frontend-логіку на mock-даних,
зберігши можливість перенести модулі в основний застосунок EMS як нативну частину.

Backend, WebSocket-транспорт і upload API **не реалізовані** і не підміняються.

## Команди

```bash
npm run dev      # локальний розробчий сервер
npm run lint     # ESLint (import sorting через eslint-plugin-perfectionist)
npm run build    # tsc -b + production build
npm run preview  # перегляд production-збірки
```

## Маршрути

Усі маршрути доступні зі **сайдбару** preview-shell (ліворуч, групи «LMS», «Спілкування», «Курс «Фармакологія»») —
це швидке перемикання між тестовими екранами.

| Маршрут              | Екран                                                       |
| -------------------- | ----------------------------------------------------------- |
| `/lms`               | Каталог курсів: дерево категорій, перемикач карток/списку, пошук |
| `/lms/my`            | Мої курси: пошук, чіпси-фільтри, сортування, обрані, картки/список |
| `/lms/categories`    | Категорії: підкатегорії та курси в кожній категорії         |
| `/lms/courses/:id`   | Картка курсу: hero, вкладки, **дерево тем із матеріалами**, режим редагування, кільце прогресу, «Зміст курсу» |
| `/lms/courses/:id/tasks` | Завдання курсу: групи тем із лічильниками «здали / оцінити» |
| `/lms/courses/:id/assignments/:assignmentId` | Умова завдання, роботи студентів, оцінка й відгук |
| `/lms/courses/:id/assignments/:assignmentId/review` | Перегляд роботи: прев'ю файлу, навігація студентами, панель оцінки |
| `/lms/courses/:id/grading` | Перевірка робіт: черга оцінювання з прогресом по завданнях |
| `/lms/courses/:id/assessments/:assessmentId` | Тестування: таймер, питання, панель навігації |
| `/lms/courses/:id/participants` | Статистика, фільтри й таблиця учасників        |
| `/lms/courses/:id/settings`     | Налаштування курсу: бокове меню секцій, картки форм, липка панель збереження |
| `/lms/courses/:id/import`       | Імпорт курсу: джерело, що імпортувати, попередній перегляд |
| `/chat`              | Список діалогів + область листування з плаваючим композером   |

Екрани повторюють **структуру блоків** референсів `LMS.html` і `chat.html`:
дерево категорій з картками курсів, hero з градієнтною обкладинкою, вкладки курсу,
контент-дерево розділів, кільце прогресу, триколонний екран оцінювання, список діалогів
з аватарами й бульбашками повідомлень.

### Сторінка курсу

Структура курсу відтворює блок `.cs` референсу: **сірий фон** сторінки, **картки-блоки** тем,
у яких може бути другий рівень групування (підтеми) та матеріали
(`file`, `page`, `assign`, `quiz`, `url`, `forum`, `folder`, `label`).

Режим редагування (тумблер «Режим редагування») вмикає:

- drag-хендли з перетягуванням матеріалів і тем між контейнерами;
- inline-перейменування (кнопка з олівцем);
- слоти вставки між елементами — тонка лінія з кнопкою «+» і поповпом «Матеріал»;
- пунктирні кнопки «Додати тему» / «Додати елемент»;
- позначку виконаних матеріалів кружком-чекбоксом.

Блок «Про курс» на сторінці курсу відсутній.

Preview-shell також дозволяє перемикати **роль** (Адміністратор / Викладач / Студент) і **тему**
(light/dark). Це лише демонстрація узгодженості `runtime.currentUser` та `runtime.can`.

## Структура

```text
lms_and_chat/
  LMS.html, chat.html               # read-only референси, НІКОЛИ не імпортуються React
  src/
    app/                            # лише standalone preview — не переноситься в EMS
      main.tsx                      # єдиний entry
      router.tsx                    # єдиний createBrowserRouter + RouterProvider
      providers.tsx                 # Theme/Tooltip/Sonner (preview-only)
      standalone-shell.tsx          # сайдбар навігації + role/theme switcher
      runtime-store.ts              # preview runtime store
    modules/
      lms/                          # routes.tsx, pages/, components/, model/, services/, index.ts
      chat/                         # routes.tsx, pages/, components/, model/, hooks/, services/, index.ts
    integration/
      contracts.ts                  # EMS-facing типи runtime і сутностей
      create-ems-runtime.ts         # composition adapter (без UI)
      runtime-context.tsx           # RuntimeProvider / useModuleRuntimes
    mocks/                          # fixtures + mock repositories + mock runtime
    components/ui/common/           # контрольовані копії EMS-примітивів
    components/ui/custom/           # спільні композиції (app-pagination, progress, state-views)
    lib/                            # utils.ts, dayjs.ts — копії з EMS
```

### Public API модулів

`modules/lms/index.ts` експортує: `createLmsRoutes`, `LMS_ROUTE_PREFIX`, типи домену
(`Course`, `LessonMaterial`, `Assignment`, `Submission`, `Assessment`, …), `LMS_RESOURCES`
та інтерфейс `LmsRepository`.

`modules/chat/index.ts` експортує: `createChatRoutes`, `CHAT_ROUTE_PREFIX`, типи домену
(`Conversation`, `Message`, `AttachmentDraft`, `ReadState`, …), `CHAT_RESOURCES`
та інтерфейс `ChatRepository`.

Жоден модуль не імпортує сторінній: `modules/lms` не знає про `modules/chat` і навпаки.
`mocks/` імпортується **лише** з `app/`.


## Очікувані EMS-адаптери

При інтеграції в EMS потрібно:

1. Замінити `mock-runtime` на реальний runtime:
   - `currentUser` — із центрального auth-селектора;
   - `can` — із центрального `buildEffectivePermissions()` (напряму за display-name ролі доступ не визначається);
   - `navigate` — із навігації застосунку;
   - `repository` — із HTTP-адаптерів на базі існуючого Axios-інстансу EMS
     (`withCredentials: true`, автоматичний refresh при 401, Sentry-репортинг).
2. Зареєструвати сторінки в `features/access/page-registry.ts`, додати ID у `PROTECTED_ROUTE_PAGE_IDS`,
   додати lazy importer у `routes/route-importers.ts` та, за потреби, записи у `navigation-registry.ts`.
3. Додати ресурси/права (`lms.*`, `chat.*`) у центральний реєстр доступу та рольові мапи.
4. **Не переносити** `app/`, fixtures, mock repositories, standalone `main.tsx`/`router.tsx`,
   root-провайдери та `src/index.css`/`tailwind.config.ts` — їх надає основний застосунок EMS.

## Референси

`LMS.html` і `chat.html` у корені workspace — це **read-only HTML-референси** інформаційної структури
(екрани, блоки, сценарії, стани). Їхні CSS, inline-стилі, шрифти, кольори, класи та JS
**не переносяться** у React. Усі компоненти реалізовані заново на EMS-токенах і EMS-UI-враперах.

> Windows-особливість: Vite резолвить `/lms` → `LMS.html` та `/chat` → `chat.html`
> (case-insensitive HTML-fallback). Щоб референси не перехоплювали маршрути,
> у `vite.config.ts` додано middleware `spaEntryFallback`.

## Непідтверджені backend-контракти (`needs clarification`)

Наразі **не існує** і не може бути реалізовано без погодження з backend/product owners:

- LMS API: endpoint-и курсів, матеріалів, завдань, робіт, оцінювання, учасників, тестів, імпорту;
- Chat API: endpoint-и діалогів, повідомлень, груп, read-state;
- realtime-транспорт чату (WebSocket/SSE) — протокол не визначено;
- upload/attachments API, схема зберігання файлів;
- DTO та правила авторизації; матриця прав за ролями (наведена в `model/permissions.ts` — це локальна
  реалізація для preview, не затверджений контракт);
- tenant/`organizationId` contract — залишається `undefined`, вигаданий ID не підставляється;
- імпорт із Moodle (.mbz / web-service token) — реалізовано лише UI-сценарій.

## Перевірки

```bash
npx tsc -b     # типізація
npm run lint   # ESLint
npm run build  # production-збірки
```

Test runner у workspace **відсутній** і не додавався без окремого рішення власника.
Pure-функції (repository mappings, permission selectors, модельні перетворення) винесені так,
щоб їх можна було покрити тестами після погодження runner-а.

Перевірено вручну: light/dark тема, 360 / 500 / 640 / 768 / 1024 px і desktop, широкі таблиці зі
scroll, стані loading / empty / error / forbidden / pagination / mutation, role switcher,
надсилання повідомлень у чаті.
