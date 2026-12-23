import { getScenario, stages } from './scenarios.js'

const byId = (id) => document.getElementById(id)
const scenarioSelect = byId('scenario')
const loadMessage = byId('load-message')
const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

const illustrations = {
  check: '<path d="m5 12 4 4L19 6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  document: '<path d="M6 3h8l4 4v14H6zM14 3v5h5m-9 4h4m-4 4h4"/>',
  building: '<path d="M4 20h16M6 20V5l8-2v17m0-11h4v11M9 8h2m-2 4h2m-2 4h2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
}

function icon(name) {
  const wrapper = document.createElement('span')
  wrapper.className = 'icon'
  wrapper.setAttribute('aria-hidden', 'true')
  wrapper.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + illustrations[name] + '</svg>'
  return wrapper
}

function element(tag, value, className) {
  const node = document.createElement(tag)
  if (value !== undefined) node.textContent = value
  if (className) node.className = className
  return node
}

function label(id, value) {
  byId(id).textContent = value
}

function detailsList(list, fields) {
  for (const [title, value] of fields) {
    const group = element('div')
    group.append(element('dt', title), element('dd', value))
    list.append(group)
  }
}

function renderBuyer(order) {
  label('order-title', 'Заявка №' + order.number)
  document.title = 'Заявка №' + order.number + ' · Контур поставки'
  byId('payer-link').append(icon('building'), order.payer.name, icon('arrow'))
  label('payer-name', order.payer.name)
  detailsList(byId('payer-details'), [
    ['ИНН', order.payer.inn],
    ['КПП', order.payer.kpp],
    ['Адрес', order.payer.address],
    ['Электронная почта', order.payer.email],
  ])
  byId('invoice-icon').append(icon('document'))
  const link = byId('download')
  link.href = new URL(order.invoice.url.replace(/^\//, './'), document.baseURI).href
  link.download = order.invoice.filename
  link.append(icon('download'), 'Скачать счёт ', element('span', 'PDF', 'filetype'))
}

function renderProgress(scenario) {
  const current = stages.findIndex((stage) => stage.key === scenario.key)
  const badge = byId('stage-badge')
  badge.dataset.stage = scenario.key
  badge.replaceChildren(element('span', '', 'status-dot'), scenario.label)
  byId('steps').replaceChildren(...stages.map((stage, index) => {
    const state = index < current ? 'done' : index === current ? 'current' : 'future'
    const step = element('li', undefined, 'step ' + state)
    if (state === 'current') step.setAttribute('aria-current', 'step')
    const marker = element('span', undefined, 'step-marker')
    marker.setAttribute('aria-hidden', 'true')
    marker.append(state === 'done' ? icon('check') : String(index + 1))
    const text = element('div', undefined, 'step-text')
    text.append(element('strong', stage.label), element('span', stage.detail))
    if (state !== 'current') text.append(element('span', state === 'done' ? 'Этап пройден' : 'Предстоящий этап', 'sr-only'))
    step.append(marker, text)
    return step
  }))
  byId('next').dataset.action = String(scenario.key === 'ready')
  byId('next-icon').replaceChildren(icon(scenario.key === 'ready' ? 'arrow' : 'info'))
  label('next-title', scenario.action)
  label('next-copy', scenario.copy(scenario.explanation))
}

function renderInvoice(scenario, order) {
  label('amount', scenario.hasOffer ? money.format(scenario.total / 100) : 'Уточняется')
  byId('amount').classList.toggle('unknown', !scenario.hasOffer)
  label('amount-note', scenario.copy(scenario.amountNote))
  label('payment', scenario.hasOffer ? ({ unpaid: 'Не оплачено', paid: 'Оплачено' }[order.paymentStatus] ?? 'Уточняется') : 'Счёт ещё не выставлен')
  byId('download').hidden = !scenario.hasOffer
  label('invoice-note', scenario.hasOffer ? order.invoice.number + ' · Учебный счёт, не для оплаты' : 'PDF появится после подготовки счёта.')
}

function cell(row, value, column, className) {
  const td = element('td', undefined, className)
  td.setAttribute('role', 'cell')
  if (column) {
    const label = element('span', column, 'cell-label')
    label.setAttribute('aria-hidden', 'true')
    td.append(label)
  }
  td.append(value)
  row.append(td)
  return td
}

function offerRow(item, scenario) {
  const row = element('tr', undefined, item.hasMatch ? 'matched-row' : 'pending-row')
  row.setAttribute('role', 'row')
  const number = element('td', String(item.id), 'row-number')
  number.setAttribute('role', 'cell')
  const caption = element('th', item.clientName, 'client-name')
  caption.scope = 'row'
  caption.setAttribute('role', 'rowheader')
  row.append(number, caption)
  const detail = element('div', undefined, 'supplier')
  if (item.hasMatch) {
    detail.append(element('span', item.supplierName), element('small', item.supplierSku, 'sku'))
  } else {
    const tag = element('span', undefined, 'pill pending')
    tag.append(icon('clock'), scenario.pendingLabel)
    detail.append(tag, element('small', scenario.pendingNote))
  }
  cell(row, detail, 'Товар поставщика', 'supplier-cell')
  cell(row, String(item.quantity) + '\u00a0' + item.unit, 'Кол-во', 'numeric')
  const unpriced = element('span', 'Уточняется', 'muted')
  cell(row, item.hasMatch ? money.format(item.unitPriceKopecks / 100) : unpriced, 'Цена за ед.', 'numeric')
  cell(row, item.hasMatch ? money.format(item.lineTotalKopecks / 100) : element('span', '—', 'muted'), 'Сумма', 'numeric line-total')
  const eta = item.hasMatch && item.shippingEta
    ? item.shippingEta.replace(/^(\d+)-(\d+)/, '$1–$2')
    : 'Уточняется'
  cell(row, element('span', eta), 'Отгрузка', 'eta')
  return row
}

function getQueryScenario() {
  return new URLSearchParams(location.search).get('stage') ?? 'matching'
}

function mount(order) {
  renderBuyer(order)
  let current
  let filter = 'all'
  const filters = byId('filters')

  function renderRows() {
    const visible = filter === 'all' ? current.items : current[filter]
    byId('lines').replaceChildren(...visible.map((item) => offerRow(item, current)))
    for (const button of filters.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === filter))
    }
    label('filter-summary', 'Показано позиций: ' + visible.length + ' из ' + current.items.length)
  }

  function render(key) {
    current = getScenario(key, order)
    scenarioSelect.value = current.key
    filter = 'all'
    renderProgress(current)
    renderInvoice(current, order)
    label('counter', String(current.items.length))
    label('positions-copy', current.copy(current.positionsNote))
    label('table-total-label', current.totalLabel + (current.hasOffer ? ' · ' + current.matched.length + ' поз.' : ''))
    label('table-total', current.hasOffer ? money.format(current.total / 100) : 'Уточняется')
    const entries = [
      ['all', 'Все', current.items.length],
      ['matched', 'Подобраны', current.matched.length],
      ['pending', current.key === 'ready' ? 'Вне предложения' : 'В подборе', current.pending.length],
    ]
    filters.replaceChildren(...entries.map(([value, name, count]) => {
      const button = element('button', undefined, 'filter')
      button.type = 'button'
      button.disabled = count === 0
      button.dataset.filter = value
      button.append(name, element('span', String(count), 'filter-count'))
      button.addEventListener('click', () => {
        filter = value
        renderRows()
      })
      return button
    }))
    renderRows()
  }

  scenarioSelect.addEventListener('change', () => {
    const url = new URL(location.href)
    if (scenarioSelect.value === 'matching') url.searchParams.delete('stage')
    else url.searchParams.set('stage', scenarioSelect.value)
    history.replaceState(null, '', url)
    render(scenarioSelect.value)
    label('filter-summary', 'Текущий этап: ' + current.label)
  })

  render(getQueryScenario())
  loadMessage.hidden = true
  byId('order').hidden = false
  scenarioSelect.disabled = false
}

async function start() {
  try {
    const response = await fetch(new URL('../materials/order.json', import.meta.url))
    if (!response.ok) throw new Error('HTTP ' + response.status)
    mount(await response.json())
  } catch (error) {
    console.error(error)
    const retry = element('a', 'Обновить страницу')
    retry.href = location.href
    loadMessage.replaceChildren('Не удалось загрузить заявку. ', retry)
  }
}

start()
