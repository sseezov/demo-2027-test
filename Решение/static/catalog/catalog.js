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
