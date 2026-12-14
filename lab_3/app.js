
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

// GET — вложенный ресурс ресторана
app.get('/items/:id/related', checkId, (req, res) => {
    const id = Number(req.params.id);
    const restaurant = restaurants.find(r => r.id === id);

    if (!restaurant) {
        return res.status(404).json({ error: 'Ресторан не найден' });
    }

    const related = restaurants.filter(r =>
        r.cuisine === restaurant.cuisine && r.id !== id
    );

    res.json({
        restaurant,
        related
    });
});

// GET — рестораны определённой категории кухни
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
