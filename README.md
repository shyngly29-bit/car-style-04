# CAR STYLE 04 — 3D-презентация

React + TypeScript + Vite · Three.js / React Three Fiber / Drei · GSAP ScrollTrigger · Lenis.

## Запуск
```
npm install
npm run dev        # http://localhost:5190
npm run build      # сборка в dist/
npm run preview    # проверка сборки, http://localhost:5191
```

## Публикация на GitHub Pages
1. Создать репозиторий и загрузить проект в ветку `main`.
2. Settings → Pages → Source: **GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` соберёт и опубликует сайт (base `./`, подходит для любой подпапки).

## Сцены (единая шкала скролла, `src/timeline.ts`)
01 Пробуждение (интро по времени) · 02 Въезд в студию · 03 Защитная плёнка (шейдер) · 04 Тонировка (слайдер) ·
05 Смена цвета (световая волна, 7 материалов) · 06 Салон (открытие двери, подсветка) · 07 Конфигуратор (OrbitControls, WhatsApp) ·
08 Галерея работ (панели, фокус камеры) · 09 Финал (выезд, задние фонари).

## Что нужно от студии
- Услуги **плёнка / тонировка / смена цвета** в Instagram не найдены — на сайте помечены «Демо · уточняется» (`SERVICES` в `src/content.ts`). Подтвердить или убрать.
- Оригинальные фото работ в высоком разрешении и парные фото «до / после» (`WORKS` в `src/content.ts`, поле `before`).
- Номер WhatsApp +7 777 695 40 41 взят из профиля Instagram.

## Оптимизация
- Модель: Meshopt + WebP (11.8 МБ → 2.8 МБ), `npm run optimize-model`. KTX2 не использован: для него нужен `toktx`, которого нет в окружении; WebP-текстуры поддерживаются везде.
- Мобильные: без зеркального пола, без DOF, меньше DPR, слабее bloom; PerformanceMonitor снижает качество при просадке FPS.
- Без WebGL — статичный fallback. `prefers-reduced-motion` — без плавного скролла и анимаций.

## Лицензии
См. `CREDITS.md`. Модель — CC-BY 4.0, атрибуция выведена в финале сайта.
