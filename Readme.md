# Лабораторная работа №3

**Дисциплина:** Backend-разработка  
**Тема:** Маршрутизация, параметры пути и query-параметры  
**Студент:** Щербинин Данил Вячеславович  
**Группа:** ПИЖ-б-о-25-2  
**Вариант:** 14 — Рестораны (restaurants)  
**Год:** 2026

## 1. Цель работы

Освоить маршрутизацию в Express, параметры пути (`req.params`) и query-параметры (`req.query`), научиться создавать вложенные маршруты, реализовывать поиск, сортировку, фильтрацию и пагинацию, а также проверять корректность параметров запросов.

## 2. Теоретическая часть

**Маршрутизация** — сопоставление HTTP-метода и URL с обработчиком на сервере. В Express маршрут объявляется конструкцией `app.get('/path', (req, res) => { ... })`. Параметры пути, например `:id` в `/items/:id`, доступны через `req.params`; они позволяют определить конкретный ресурс. Вложенный маршрут, например `/items/:id/related`, предоставляет данные, связанные с выбранным ресурсом.

**Query-параметры** передаются после знака `?` в адресе запроса и считываются через `req.query`. Они позволяют искать по названию (`search`), сортировать по полю (`sort`, `order`), фильтровать (`filter`) и получать данные постранично (`page`, `limit`). Например, `/items?sort=rating&order=desc` запрашивает рестораны по убыванию рейтинга.

**Валидация** необходима, поскольку параметры URL поступают в виде строк и могут содержать некорректные значения. При неверном ID или query-параметре сервер возвращает **400 Bad Request**, при отсутствии искомого ресторана — **404 Not Found**, а при успешном GET-запросе — **200 OK**. Для неизвестных маршрутов предусмотрен отдельный обработчик 404.

## 3. Ход работы
**Задание:**

![Задание](/)

**Код:**

```javascript
const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

// Массив ресторанов
const restaurants = [
    { id: 1, name: 'Италия', rating: 4.5, cuisine: 'Итальянская' },
    { id: 2, name: 'Сакура', rating: 4.8, cuisine: 'Японская' },
    { id: 3, name: 'Восток', rating: 4.2, cuisine: 'Узбекская' },
    { id: 4, name: 'Токио', rating: 4.6, cuisine: 'Японская' },
    { id: 5, name: 'Паста', rating: 4.3, cuisine: 'Итальянская' }
];

// Проверка числового ID
function checkId(req, res, next) {
    if (!/^[1-9]\d*$/.test(req.params.id) ||
        !Number.isSafeInteger(Number(req.params.id))) {
        return res.status(400).json({ error: 'Некорректный ID' });
    }
    next();
}

// GET — список, поиск, сортировка, фильтрация и пагинация
app.get('/items', (req, res) => {
    const {
        search,
        sort,
        order = 'asc',
        page = '1',
        limit = '10',
        filter
    } = req.query;

    const allowedSort = ['id', 'name', 'rating', 'cuisine'];

    if (
        (search !== undefined && typeof search !== 'string') ||
        (sort !== undefined && !allowedSort.includes(sort)) ||
        (typeof order !== 'string' || !['asc', 'desc'].includes(order)) ||
        !/^[1-9]\d*$/.test(String(page)) ||
        !/^[1-9]\d*$/.test(String(limit)) ||
        !Number.isSafeInteger(Number(page)) ||
        !Number.isSafeInteger(Number(limit)) ||
        Number(limit) > 100 ||
        (filter !== undefined && typeof filter !== 'string')
    ) {
        return res.status(400).json({ error: 'Некорректные параметры запроса' });
    }

    let result = [...restaurants];

    // Поиск по названию
    if (search !== undefined) {
        result = result.filter(r =>
            r.name.toLowerCase().includes(search.toLowerCase())
        );
    }

    // Фильтрация по кухне или рейтингу
    if (filter !== undefined) {
        const separator = filter.indexOf(':');

        if (separator <= 0 || separator === filter.length - 1) {
            return res.status(400).json({ error: 'Неверный формат фильтра' });
        }

        const field = filter.slice(0, separator);
        const value = filter.slice(separator + 1);

        if (!['cuisine', 'rating'].includes(field)) {
            return res.status(400).json({ error: 'Недопустимое поле фильтрации' });
        }

        if (field === 'rating') {
            if (value.trim() === '' || !Number.isFinite(Number(value)) ||
                Number(value) < 0 || Number(value) > 5) {
                return res.status(400).json({ error: 'Некорректный рейтинг' });
            }
            result = result.filter(r => r.rating === Number(value));
        } else {
            result = result.filter(r =>
                r.cuisine.toLowerCase() === value.toLowerCase()
            );
        }
    }

    // Сортировка по выбранному полю
    if (sort) {
        result.sort((a, b) => {
            let comparison;

            if (typeof a[sort] === 'number') {
                comparison = a[sort] - b[sort];
            } else {
                comparison = a[sort].localeCompare(b[sort], 'ru');
            }

            return order === 'desc' ? -comparison : comparison;
        });
    }

    // Пагинация
    const count = result.length;
    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    const totalPages = Math.ceil(count / limitNumber);
    const start = (pageNumber - 1) * limitNumber;
    const items = result.slice(start, start + limitNumber);

    res.json({
        count,
        page: pageNumber,
        limit: limitNumber,
        totalPages,
        items
    });
});

// GET — один ресторан по ID
app.get('/items/:id', checkId, (req, res) => {
    const id = Number(req.params.id);
    const restaurant = restaurants.find(r => r.id === id);

    if (!restaurant) {
        return res.status(404).json({ error: 'Ресторан не найден' });
    }

    res.json(restaurant);
});

// GET — связанные рестораны с такой же кухней
app.get('/items/:id/related', checkId, (req, res) => {
    const id = Number(req.params.id);
    const restaurant = restaurants.find(r => r.id === id);

    if (!restaurant) {
        return res.status(404).json({ error: 'Ресторан не найден' });
    }

    const related = restaurants.filter(r =>
        r.cuisine === restaurant.cuisine && r.id !== id
    );

    res.json({ restaurant, related });
});

// GET — рестораны выбранной кухни
app.get('/:category/items', (req, res) => {
    const category = req.params.category;
    const items = restaurants.filter(r =>
        r.cuisine.toLowerCase() === category.toLowerCase()
    );

    res.json({
        category,
        count: items.length,
        items
    });
});

// Обработка неизвестных маршрутов
app.use((req, res) => {
    res.status(404).json({ error: 'Маршрут не найден' });
});

// Запуск сервера
app.listen(port, () => {
    console.log(`Сервер запущен на http://localhost:${port}`);
});
```



### 4.3. Проверка маршрутов в Postman

Для проверки используется метод **GET**. Тело запроса (`Body`) не требуется.

| № | Запрос | Ожидаемый результат |
|---|---|---|
| 1 | `GET /items` | 200 — пять ресторанов |
| 2 | `GET /items/2` | 200 — ресторан «Сакура» |
| 3 | `GET /items/2/related` | 200 — связанный ресторан «Токио» |
| 4 | `GET /Японская/items` | 200 — рестораны японской кухни |
| 5 | `GET /items?search=Сакура` | 200 — поиск по названию |
| 6 | `GET /items?sort=rating&order=desc` | 200 — сортировка по убыванию рейтинга |
| 7 | `GET /items?page=1&limit=2` | 200 — первая страница, два ресторана |
| 8 | `GET /items?filter=cuisine:Японская` | 200 — фильтрация по кухне |
| 9 | `GET /items?filter=rating:4.8` | 200 — фильтрация по рейтингу |
| 10 | `GET /items/abc` | 400 — некорректный ID |
| 11 | `GET /items/999` | 404 — ресторан не найден |
| 12 | `GET /items?sort=price` | 400 — недопустимое поле сортировки |
| 13 | `GET /items?order=wrong` | 400 — неверное направление сортировки |
| 14 | `GET /items?page=0` | 400 — некорректная страница |
| 15 | `GET /items?limit=101` | 400 — превышен предел |

Все адреса в таблице указываются после `http://localhost:3000`. Для отчёта необходимо вставить реальные скриншоты проверок в раздел «Ход работы» после выполнения запросов.

## 5. Контрольные вопросы (средний уровень)

**1. Как получить query-параметры в Express? Чем они отличаются от параметров пути?**  
Query-параметры доступны через `req.query` и передаются после `?` в URL, например `/items?page=2`. Параметры пути получают через `req.params`, например `id` в `/items/2`.

**2. Как задать значение по умолчанию для query-параметра?**  
Через деструктуризацию `const { page = '1' } = req.query` или выражение `req.query.page ?? '1'`.

**3. Как реализовать поиск по подстроке через query-параметр?**  
Использовать `filter()` и `includes()`, предварительно привести строки к нижнему регистру: `r.name.toLowerCase().includes(search.toLowerCase())`.

**4. Как реализовать сортировку по нескольким полям?**  
Можно передать список полей, например `sort=name,rating`, разбить его на массив и в компараторе последовательно сравнить поля. В текущем проекте реализована сортировка по одному выбранному полю.

**5. Как реализовать пагинацию с подсчётом общего количества страниц?**  
Проверить `page` и `limit`, вычислить начало выборки `(page - 1) * limit`, получить страницу через `slice()` и определить количество страниц как `Math.ceil(count / limit)`.

**6. Как валидировать query-параметры? Какие коды ответов использовать?**  
Проверять допустимые поля сортировки, `order` (`asc`/`desc`), целочисленные `page` и `limit` и границы диапазонов. При неверных параметрах возвращать `400 Bad Request`.

**7. Как реализовать фильтрацию по нескольким полям одновременно?**  
Последовательно применять `filter()` для каждого заданного условия либо проверять все условия внутри одного колбэка. Например, выбрать японскую кухню и рейтинг выше 4.5.

**8. Что произойдёт, если query-параметр передан несколько раз?**  
В зависимости от настройки разбора query-строки Express повторяющиеся параметры могут быть представлены массивом значений. Поэтому следует проверять тип и обрабатывать повторения явно; в текущей реализации для `search` и `filter` ожидается одна строка.

**9. Как ограничить максимальное значение `limit`?**  
Преобразовать `limit` в число и проверить, что оно целое и находится в диапазоне от 1 до 100. Иначе вернуть статус 400.

**10. Как использовать белый список полей для сортировки?**  
Создать массив разрешённых полей (`id`, `name`, `rating`, `cuisine`) и проверять наличие выбранного поля через `includes()`. Это не позволяет сортировать по произвольным или несуществующим свойствам.

## 6. Вывод

В лабораторной работе рассмотрены маршруты Express, параметры пути и query-параметры. Для коллекции ресторанов реализованы получение списка и отдельного элемента, поиск связанных ресторанов по типу кухни, выборка по категории, поиск, сортировка, фильтрация и пагинация. Добавлена проверка параметров с возвратом HTTP-кодов 400 и 404. При тестировании через Postman можно проверить работу каждого маршрута и корректность ответов сервера.

## 7. Список использованных источников

1. [Express — Routing](https://expressjs.com/en/guide/routing.html)
2. [Express — API Reference](https://expressjs.com/en/5x/api.html)
3. [MDN — HTTP](https://developer.mozilla.org/ru/docs/Web/HTTP)
4. [Postman Learning Center](https://learning.postman.com/)
5. Методические указания «Лабораторная работа №3. Маршрутизация, параметры пути и query-параметры».
