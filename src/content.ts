import type { PaintId } from './store'

/* Контакты — подтверждены в профиле Instagram @car.style_04 (28.11.2026) */
export const CONTACT = {
  phone: '+7 777 695 40 41',
  wa: '77776954041',
  instagram: 'https://www.instagram.com/car.style_04/',
  city: 'Актобе',
}
export const waLink = (text: string) => `https://wa.me/${CONTACT.wa}?text=${encodeURIComponent(text)}`

export const PAINTS: Record<PaintId, { name: string; color: string; rough: number; metal: number; cc: number }> = {
  'gloss-black': { name: 'Глянцевый чёрный', color: '#060608', rough: 0.12, metal: 0.25, cc: 1 },
  'matte-black': { name: 'Матовый чёрный', color: '#0e0e10', rough: 0.68, metal: 0.15, cc: 0 },
  silver: { name: 'Серебристый металлик', color: '#c3cad2', rough: 0.28, metal: 0.75, cc: 1 },
  burgundy: { name: 'Бордовый', color: '#4c0712', rough: 0.18, metal: 0.55, cc: 1 },
  navy: { name: 'Тёмно-синий', color: '#0b1838', rough: 0.2, metal: 0.6, cc: 1 },
  emerald: { name: 'Изумрудный', color: '#053a2c', rough: 0.2, metal: 0.6, cc: 1 },
  'satin-grey': { name: 'Сатиновый серый', color: '#4b4f56', rough: 0.42, metal: 0.45, cc: 0.35 },
}

export const AMBIENTS = [
  { name: 'Красный', c: '#d71932' },
  { name: 'Белый', c: '#e8eef7' },
  { name: 'Янтарь', c: '#ff8a1f' },
  { name: 'Лёд', c: '#3fa9ff' },
  { name: 'Фиолет', c: '#8b5cff' },
]

export const MATS = [
  { name: 'Бордо', c: '#5a0d16' },
  { name: 'Чёрный', c: '#121214' },
  { name: 'Бежевый', c: '#b89c7a' },
  { name: 'Коричневый', c: '#5b3920' },
  { name: 'Серый', c: '#3d4047' },
]

/* Услуги. verified=true — услуга есть в профиле Instagram. Остальные — демонстрация, требуют подтверждения студией. */
export const SERVICES = [
  { id: 'mats', title: 'Поликы 3D · 10D · 360', text: 'Крой по заводским лекалам, 100% точная посадка. Собственное производство, 7 лет.', verified: true },
  { id: 'covers', title: 'Авточехлы', text: 'Пошив по форме сидений вашей модели.', verified: true },
  { id: 'dash', title: 'Накидки на панель', text: 'Защита торпеды от солнца и бликов на лобовом стекле.', verified: true },
  { id: 'film', title: 'Защитная плёнка', text: 'Прозрачный слой защищает лак от сколов и царапин.', verified: false },
  { id: 'tint', title: 'Тонировка', text: 'Плавная регулировка затемнения стёкол.', verified: false },
  { id: 'wrap', title: 'Смена цвета', text: 'Оклейка кузова: глянец, мат, сатин, металлик.', verified: false },
]

export const WORKS = [
  { img: 'gallery/work-1.jpg', title: 'Hyundai Solaris', tag: '10D поликы · бордо + беж', text: 'Комплект поликов с бортами: бордовые ромбы на бежевой основе, точная посадка по лекалу.', before: null as string | null },
  { img: 'gallery/work-2.jpg', title: 'BMW 5 Series', tag: '360 · экокожа', text: 'Полное покрытие пола в цвет салона — процесс установки из нашего цеха.', before: null },
  { img: 'gallery/work-3.jpg', title: '3D поликы', tag: '3D · высокие борта', text: 'Литые 3D полики: держат воду, снег и грязь внутри.', before: null },
  { img: 'gallery/work-4.jpg', title: 'Довольный клиент', tag: 'Отзыв · видео', text: 'Видеоотзыв клиента — больше в разделе «Пікірлер» в Instagram.', before: null },
  { img: 'gallery/work-5.jpg', title: 'Доставка', tag: 'По Казахстану', text: 'Отправляем заказы по всему Казахстану бесплатно.', before: null },
  { img: 'gallery/work-6.jpg', title: 'Работа студии', tag: 'Видео из Instagram', text: 'Процесс и готовые работы — в нашем профиле.', before: null },
]

export const SCENES = [
  { id: 'home', label: 'Главная' },
  { id: 'studio', label: 'Студия' },
  { id: 'film', label: 'Защита' },
  { id: 'tint', label: 'Тонировка' },
  { id: 'color', label: 'Цвет' },
  { id: 'interior', label: 'Салон' },
  { id: 'config', label: 'Конфигуратор' },
  { id: 'works', label: 'Работы' },
  { id: 'final', label: 'Контакты' },
]

export const MENU = [
  { label: 'Главная', scene: 'home' },
  { label: 'Услуги', scene: 'film' },
  { label: 'Конфигуратор', scene: 'config' },
  { label: 'Наши работы', scene: 'works' },
  { label: 'Контакты', scene: 'final' },
]
