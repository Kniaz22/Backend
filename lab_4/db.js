const Database = require('better-sqlite3');

// Подключение к базе данных 
const db = new Database('lab4.db');

// Создание таблицы ресторанов
db.exec(`
    CREATE TABLE IF NOT EXISTS restaurants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        cuisine TEXT NOT NULL,
        rating REAL NOT NULL CHECK (rating >= 0 AND rating <= 5)
    )
`);

// Очищаем таблицу перед заполнением
db.exec('DELETE FROM restaurants');

// Сбрасываем счётчик AUTOINCREMENT для повторяемых ID в учебном примере.
db.exec("DELETE FROM sqlite_sequence WHERE name = 'restaurants'");

// INSERT — добавление исходных данных 
const insertRestaurant = db.prepare(`
    INSERT INTO restaurants (name, cuisine, rating)
    VALUES (?, ?, ?)
`);

const initialRestaurants = [
    ['Италия', 'Итальянская', 4.5],
    ['Сакура', 'Японская', 4.8],
    ['Восток', 'Узбекская', 4.2],
    ['Токио', 'Японская', 4.6],
    ['Паста', 'Итальянская', 4.3],
    ['Хинкали', 'Грузинская', 4.7],
    ['Азия', 'Японская', 4.1],
    ['Самарканд', 'Узбекская', 4.4]
];

for (const restaurant of initialRestaurants) {
    insertRestaurant.run(...restaurant);
}
console.log(`Добавлено ресторанов: ${initialRestaurants.length}`);

// Вспомогательная функция для выполнения SELECT и вывода таблицы.
function showRows(title, sql, parameters = []) {
    console.log(`\n${title}`);
    console.log(`SQL: ${sql.trim().replace(/\s+/g, ' ')}`);
    const rows = db.prepare(sql).all(...parameters);
    console.table(rows);
}

// Вспомогательная функция для запроса, который возвращает одну строку.
function showOne(title, sql, parameters = []) {
    console.log(`\n${title}`);
    console.log(`SQL: ${sql.trim().replace(/\s+/g, ' ')}`);
    const row = db.prepare(sql).get(...parameters);
    console.table(row);
}
  

// SELECT — вывод всех ресторанов.
showRows(
    'Все рестораны',
    'SELECT * FROM restaurants'
);

// WHERE — фильтрация по полю cuisine.
showRows(
    'Рестораны японской кухни',
    'SELECT * FROM restaurants WHERE cuisine = ?',
    ['Японская']
);

// UPDATE — изменение рейтинга ресторана
console.log('\nUPDATE: изменение рейтинга ресторана');
const updateResult = db.prepare(`
    UPDATE restaurants
    SET rating = ?
    WHERE id = ?
`).run(4.9, 1);
console.log(`Изменено записей: ${updateResult.changes}`);
showRows(
    'Ресторан после обновления',
    'SELECT * FROM restaurants WHERE id = ?',
    [1]
);

// DELETE — удаление ресторана
console.log('\n DELETE: удаление ресторана ');
const deleteResult = db.prepare(
    'DELETE FROM restaurants WHERE id = ?'
).run(8);
console.log(`Удалено записей: ${deleteResult.changes}`);
showRows(
    'Список после удаления',
    'SELECT * FROM restaurants'
);


// ORDER BY — сортировка по названию по возрастанию.
showRows(
    'Сортировка по названию (ASC)',
    'SELECT * FROM restaurants ORDER BY name ASC'
);

// ORDER BY — сортировка по рейтингу по убыванию.
showRows(
    'Сортировка по рейтингу (DESC)',
    'SELECT * FROM restaurants ORDER BY rating DESC'
);

// LIMIT и OFFSET — первая страница
showRows(
    'Пагинация: страница 1',
    'SELECT * FROM restaurants ORDER BY id LIMIT ? OFFSET ?',
    [3, 0]
);

// LIMIT и OFFSET — вторая страница
showRows(
    'Пагинация: страница 2',
    'SELECT * FROM restaurants ORDER BY id LIMIT ? OFFSET ?',
    [3, 3]
);

// LIKE — поиск по части названия ресторана
showRows(
    'Поиск по части названия: "Са"',
    'SELECT * FROM restaurants WHERE name LIKE ?',
    ['%Са%']
);

// BETWEEN — выборка ресторанов
showRows(
    'Рестораны с рейтингом от 4.3 до 4.8',
    'SELECT * FROM restaurants WHERE rating BETWEEN ? AND ? ORDER BY rating',
    [4.3, 4.8]
);

// IN — выборка ресторанов японской и итальянской кухни.
showRows(
    'Рестораны японской и итальянской кухни',
    'SELECT * FROM restaurants WHERE cuisine IN (?, ?)',
    ['Японская', 'Итальянская']
);

// Агрегатные функции: COUNT, AVG, MAX, MIN и SUM.
showOne(
    'Общая статистика ресторанов',
    `
        SELECT
            COUNT(*) AS count,
            ROUND(AVG(rating), 2) AS averageRating,
            MAX(rating) AS maxRating,
            MIN(rating) AS minRating,
            ROUND(SUM(rating), 2) AS sumRating
        FROM restaurants
    `
);

// GROUP BY — группировка по cuisine
showRows(
    'Количество ресторанов и средний рейтинг по кухням',
    `
        SELECT
            cuisine,
            COUNT(*) AS restaurantCount,
            ROUND(AVG(rating), 2) AS averageRating
        FROM restaurants
        GROUP BY cuisine
        ORDER BY cuisine ASC
    `
);

db.close();
console.log('\nРабота с базой данных завершена.');
