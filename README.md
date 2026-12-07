# Сверка · CSV Price List Comparison

[English](#english) · [Русский](#русский)

## English

Compare two versions of a supplier’s price list in your browser. The app matches products by a unique key such as a SKU, so rows and columns can change order. It shows added, removed and changed products, highlights edited cells and lets you export selected price increases. Files are processed locally. The interface is in Russian.

### Run the offline app

1. [Download the ready-to-use ZIP](https://github.com/Rodion-NTQ-TEAM/Comparison-of-CSV-versions/raw/refs/heads/main/sverka.zip).
2. Extract the entire archive into one folder. Keep `index.html`, `style.css` and `bundle.js` together.
3. Open `index.html` in your browser. The demo is ready to explore. After downloading, the app works offline without Node.js or a web server.

### Compare your own price lists

1. Choose two UTF-8 CSV files with a header row. Load the older file under **Исходная версия** and the newer one under **Новая версия**.
2. Under **Ключевой столбец**, choose a column present in both files whose values are unique and nonempty within each file. SKUs such as `001` and `1` identify different products.
3. For a price report, select the price column under **Столбец цены** and click **Подорожали**. For example, a change from 1,250 to 1,390 rubles appears as **+140 ₽ · +11,2%**. Formatting changes alone, such as `1 200,00` to `1200`, leave the product price unchanged.
4. Sort increases by amount or percentage, select the rows you need and click **Скачать CSV**. If the app flags an invalid price, click **Показать строки** to inspect the affected products.

### Build from source

Install Git and Node.js 24 with npm. Run these commands in a terminal:

```sh
git clone https://github.com/Rodion-NTQ-TEAM/Comparison-of-CSV-versions.git
cd Comparison-of-CSV-versions
npm ci
npm test
npm run build
```

Open `index.html` in the repository root. After editing the TypeScript source, run `npm run build` again and reload the page.

## Русский

«Сверка» сравнивает две версии прайс-листа поставщика прямо в браузере. Приложение находит товары по уникальному ключу, например артикулу, даже если изменился порядок строк и столбцов. Оно показывает добавленные, удалённые и изменённые позиции, подсвечивает правки в ячейках и позволяет выгрузить выбранные подорожания. Файлы обрабатываются на вашем устройстве.

### Запуск из архива

1. [Скачайте ZIP с готовым приложением](https://github.com/Rodion-NTQ-TEAM/Comparison-of-CSV-versions/raw/refs/heads/main/sverka.zip).
2. Распакуйте архив целиком в одну папку. Файлы `index.html`, `style.css` и `bundle.js` должны лежать рядом.
3. Откройте `index.html` в браузере. На экране сразу появится демопример. После скачивания приложение работает без интернета, Node.js и веб-сервера.

### Как сравнить свои прайсы

1. Подготовьте два CSV в кодировке UTF-8 с названиями столбцов в первой строке. В блоке **Исходная версия** выберите старый прайс, в блоке **Новая версия** — новый.
2. В поле **Ключевой столбец** выберите общий столбец, в котором у каждой позиции есть уникальное непустое значение. Артикулы `001` и `1` считаются разными товарами.
3. Для отчёта укажите **Столбец цены** и нажмите **Подорожали**. Например, для изменения с 1 250 до 1 390 рублей вы увидите **+140 ₽ · +11,2%**. Замена формата `1 200,00` на `1200` сама по себе не считается изменением цены.
4. Отсортируйте позиции по росту в рублях или процентах, отметьте нужные строки и нажмите **Скачать CSV**. Если приложение обнаружит нераспознанные цены, кнопка **Показать строки** откроет товары для проверки.

### Сборка из исходников

Установите Git и Node.js 24 с npm. Выполните в терминале:

```sh
git clone https://github.com/Rodion-NTQ-TEAM/Comparison-of-CSV-versions.git
cd Comparison-of-CSV-versions
npm ci
npm test
npm run build
```

Откройте `index.html` в корне репозитория. После изменений в TypeScript-коде снова выполните `npm run build` и обновите страницу в браузере.
