**Выполнил:** Щербинин Данил Вячеславович

**Группа:** ПИЖ-б-о-25-2

## Код проекта "Холодильник":

```python
from decimal import Decimal
import datetime

DATE_FORMAT = '%Y-%m-%d'

def add(items, title, amount, expiration_date=None):
    if title in items.keys():
        if expiration_date is None:
            items[title].append({'amount': Decimal(f'{amount}'), 'expiration_date': expiration_date})
        else:
            items[title].append({'amount': Decimal(f'{amount}'), 'expiration_date': datetime.datetime.strptime(expiration_date, DATE_FORMAT).date()})
    else:
        if expiration_date is None:
            items[title] = [{'amount': Decimal(f'{amount}'), 'expiration_date': expiration_date}]
        else:
            items[title] = [{'amount': Decimal(f'{amount}'), 'expiration_date': datetime.datetime.strptime(expiration_date, DATE_FORMAT).date()}]


def add_by_note(items, note):
    elements = note.split()
    if len(elements[-1].split('-')) == 3:
        add(items, ' '.join(elements[:-2]), elements[-2], elements[-1])
    else:
        add(items, ' '.join(elements[:-1]), elements[-1])


def find(items, needle):
    found = []
    for i in items:
        i_low = i.lower()
        if needle.lower() in i_low:
            found.append(i)
    return found


def get_amount(items, needle):
    found_goods = find(items, needle)
    sum_amount = Decimal('0')

    for i in items:
        if i in found_goods:
            for j in items[i]:
                sum_amount += j['amount']

    return sum_amount


def get_expired(items, in_advance_days=0):
    if in_advance_days is None:
        in_advance_days = 0
        
    today = datetime.date.today()
    deadline_date = today + datetime.timedelta(days=in_advance_days)

    expired_grouped = {}

    for title, batches in items.items():
        for batch in batches:
            exp_date = batch['expiration_date']
            
            if exp_date is not None and exp_date <= deadline_date:
                if title in expired_grouped:
                    expired_grouped[title] += batch['amount']
                else:
                    expired_grouped[title] = batch['amount']

    return list(expired_grouped.items())



goods = {
    'Пельмени Универсальные': [
        {'amount': Decimal('0.5'), 'expiration_date': datetime.date(2023, 7, 15)},
        {'amount': Decimal('2'), 'expiration_date': datetime.date(2023, 8, 1)}
    ],
    'Вода': [
        {'amount': Decimal('1.5'), 'expiration_date': None}
    ]
}

print(goods)
```

---


## Пояснение к коду

1. Импорт необходимых библиотек и функций из них

```python
from decimal import Decimal
import datetime
```

2. Шаблонная строка даты

```python
DATE_FORMAT = '%Y-%m-%d'
```

3. Функция add добавляет элементы в словарь продуктов.

```python
def add(items, title, amount, expiration_date=None):
    if title in items.keys():
        if expiration_date is None:
            items[title].append({'amount': Decimal(f'{amount}'), 'expiration_date': expiration_date})
        else:
            items[title].append({'amount': Decimal(f'{amount}'), 'expiration_date': datetime.datetime.strptime(expiration_date, DATE_FORMAT).date()})
    else:
        if expiration_date is None:
            items[title] = [{'amount': Decimal(f'{amount}'), 'expiration_date': expiration_date}]
        else:
            items[title] = [{'amount': Decimal(f'{amount}'), 'expiration_date': datetime.datetime.strptime(expiration_date, DATE_FORMAT).date()}]
```

4. Функция add_by_note принимает строку с текстовой заметкой, автоматически разделяет её на название, количество и дату окончания срока годности (если она есть) и добавляет продукт в словарь, вызывая функцию add.

```python
def add_by_note(items, note):
    elements = note.split()
    if len(elements[-1].split('-')) == 3:
        add(items, ' '.join(elements[:-2]), elements[-2], elements[-1])
    else:
        add(items, ' '.join(elements[:-1]), elements[-1])
```

5. Функция find ищет продукты в словаре по части названия без учёта регистра символов и возвращает список всех найденных названий.

```python
def find(items, needle):
    found = []
    for i in items:
        i_low = i.lower()
        if needle.lower() in i_low:
            found.append(i)
    return found
```

6. Функция get_amount подсчитывает общее количество конкретного продукта во всех его партиях, используя функцию find для поиска по названию.

```python
def get_amount(items, needle):
    found_goods = find(items, needle)
    sum_amount = Decimal('0')

    for i in items:
        if i in found_goods:
            for j in items[i]:
                sum_amount += j['amount']

    return sum_amount
```

7. Функция get_expired находит продукты, у которых истёк или скоро истечёт срок годности (с учётом запаса в днях in_advance_days), и возвращает список продуктов с их суммарным просроченным количеством.

```python
def get_expired(items, in_advance_days=0):
    if in_advance_days is None:
        in_advance_days = 0
        
    today = datetime.date.today()
    deadline_date = today + datetime.timedelta(days=in_advance_days)

    expired_grouped = {}

    for title, batches in items.items():
        for batch in batches:
            exp_date = batch['expiration_date']
            
            if exp_date is not None and exp_date <= deadline_date:
                if title in expired_grouped:
                    expired_grouped[title] += batch['amount']
                else:
                    expired_grouped[title] = batch['amount']

    return list(expired_grouped.items())
```