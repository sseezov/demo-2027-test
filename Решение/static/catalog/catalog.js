const search = document.querySelector('#search')
const category = document.querySelector('#category')
const sort = document.querySelector('#sort')
const catalog = document.querySelector('#catalog')
const template = document.querySelector('#product')
const empty = document.querySelector('#empty')
let products = []

function createCard(product) {
    const card = template.content.firstElementChild.cloneNode(true)
    const image = card.querySelector('img')
    const placeholder = '/static/catalog/picture.png'
    image.onerror = () => {
        image.onerror = null
        image.src = placeholder
    }
    image.src = product.image ? '/static/catalog/products/' + encodeURIComponent(product.image) : placeholder
    card.querySelector('h2').textContent = (product.production || '—') + ' | ' + (product.name || '—')
    card.querySelector('.category').textContent = product.category || '—'
    card.querySelector('.subcategory').textContent = product.subcategory || '—'
    card.querySelector('.materials').textContent = product.materials || '—'
    card.querySelector('.product-price').textContent = (product.price_in_rubles ?? '—') + ' ₽'
    const details = card.querySelector('details')
    details.ontoggle = () => {
        if (details.open) setupQuantity(details, product)
    }
    return card
}

function renderCatalog() {
    const query = search.value.trim().toLowerCase()
    const result = products.filter(product => {
        const text = [product.name, product.description].join(' ').toLowerCase()
        const matchesCategory = !category.value || product.category === category.value
        return matchesCategory && text.includes(query)
    })

    if (sort.value === 'asc') result.sort((a, b) => a.price_in_rubles - b.price_in_rubles)
    if (sort.value === 'desc') result.sort((a, b) => b.price_in_rubles - a.price_in_rubles)

    catalog.replaceChildren(...result.map(createCard))
    empty.hidden = result.length > 0
    empty.textContent = products.length ? 'Товары не найдены' : 'Товаров пока нет'
}

async function loadProducts() {
    const response = await fetch('/api/products/')
    if (!response.ok) throw new Error(response.status)
    products = await response.json()

    const categories = new Set(products.map(product => product.category))
    for (const name of categories) {
        if (name) category.add(new Option(name, name))
    }

    search.oninput = renderCatalog
    category.onchange = renderCatalog
    sort.onchange = renderCatalog
    renderCatalog()
}

loadProducts().catch(() => {
    empty.textContent = 'Не удалось загрузить товары. Обновите страницу.'
})

let stock

async function setupQuantity(details, product) {
    const status = details.querySelector('p')
    const form = details.querySelector('form')
    const size = form.querySelector('select')
    const quantity = form.querySelector('input')
    const total = form.querySelector('output')

    details.ontoggle = null
    try {
        if (!stock) {
            const response = await fetch('/api/stock/')
            if (!response.ok) throw new Error(response.status)
            stock = await response.json()
        }
    } catch {
        details.ontoggle = () => {
            if (details.open) setupQuantity(details, product)
        }
        status.textContent = 'Не удалось загрузить размеры. Закройте и снова откройте выбор размера.'
        return
    }

    const sizes = stock.filter(item => item.name.trim() === product.name.trim().replaceAll('\u00a0', ' ')
        && item.production === product.production)
    if (!sizes.length) {
        status.textContent = 'Доступные размеры не найдены.'
        return
    }

    for (const item of sizes) {
        size.add(new Option(item.size, item.size))
    }
    form.hidden = false
    status.textContent = 'Выберите размер, чтобы узнать остаток.'
    size.onchange = () => {
        const item = sizes.find(item => item.size === size.value)
        quantity.max = item ? item.available_quantity : ''
        status.textContent = item ? 'Доступно пар: ' + quantity.max : 'Выберите размер.'
    }
    form.oninput = () => {
        total.textContent = ''
    }
    form.onsubmit = event => {
        event.preventDefault()
        total.textContent = 'Стоимость: ' + quantity.value * product.price_in_rubles + ' ₽'
    }
}
