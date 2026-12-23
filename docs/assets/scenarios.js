export const stages = [
  {
    key: 'received',
    label: 'Заявка получена',
    detail: 'Список принят',
    action: 'Пока ничего делать не нужно',
    explanation: 'Мы получили список из %total% позиций. Дальше проверим наличие, цены и сроки у поставщиков.',
    amountNote: 'Стоимость появится после подбора товаров.',
    positionsNote: 'Исходный список принят. Предложения появятся по мере подбора.',
    pendingLabel: 'Ожидает подбора',
    pendingNote: 'Поставщик и цена пока не определены.',
    totalLabel: 'Итог по оценённым позициям',
  },
  {
    key: 'matching',
    label: 'Подбор товаров',
    detail: 'Сверяем цены и сроки',
    action: 'Пока ничего делать не нужно',
    explanation: 'Подобрали %matched% из %total% позиций. Продолжаем поиск по одной строке, затем подготовим предложение.',
    amountNote: 'Предварительно · по %matched% позициям из %total%',
    positionsNote: 'Одна позиция ещё в подборе. Когда появится цена, общая сумма может измениться.',
    pendingLabel: 'Ещё подбираем',
    pendingNote: 'Цена уточняется. В текущую сумму не входит.',
    totalLabel: 'Предварительный итог',
  },
  {
    key: 'ready',
    label: 'Предложение готово',
    detail: 'Можно сверить состав',
    action: 'Сверьте товары и реквизиты',
    explanation: 'Можно скачать счёт на %matched% позиций. Позиция №%pending% осталась в подборе и в этот счёт не вошла.',
    amountNote: 'Сумма текущего предложения · %matched% позиций',
    positionsNote: 'В текущее предложение входят %matched% позиций. Позиция №%pending% остаётся в подборе.',
    pendingLabel: 'Вне предложения',
    pendingNote: 'Подбор продолжается. Строка не вошла в этот счёт.',
    totalLabel: 'Итог текущего предложения',
  },
]

export function getScenario(key, order) {
  const stage = stages.find((entry) => entry.key === key) ?? stages[1]
  const hasOffer = stage.key !== 'received'
  const items = order.items.map((item) => ({
    ...item,
    hasMatch: hasOffer && item.status === 'matched',
  }))
  const matched = items.filter((item) => item.hasMatch)
  const pending = items.filter((item) => !item.hasMatch)
  const numbers = { matched: matched.length, total: items.length, pending: pending[0]?.id }
  return {
    ...stage,
    hasOffer,
    items,
    matched,
    pending,
    total: matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0),
    copy: (template) => template.replace(/%(\w+)%/g, (_, key) => numbers[key]),
  }
}
