// Progressive enhancement: show collection filters only when there is a real choice.
const catalog = document.querySelector('[data-catalog]');
if (catalog) {
  const books = [...catalog.querySelectorAll('[data-collection]')];
  const collections = [...new Set(books.map(book => book.dataset.collection))];
  if (collections.length > 1) {
    const filters = document.createElement('div');
    filters.className = 'filters';
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Filter books by collection');
    for (const collection of ['All books', ...collections]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = collection;
      button.setAttribute('aria-pressed', String(collection === 'All books'));
      button.addEventListener('click', () => {
        for (const control of filters.querySelectorAll('button')) control.setAttribute('aria-pressed', String(control === button));
        for (const book of books) book.hidden = collection !== 'All books' && book.dataset.collection !== collection;
      });
      filters.append(button);
    }
    catalog.before(filters);
  }
}
