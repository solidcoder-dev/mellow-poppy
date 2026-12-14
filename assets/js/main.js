const catalog = document.querySelector("[data-catalog]");

if (catalog) {
  initializeCollectionFilters(catalog);
}

function initializeCollectionFilters(catalog) {
  const books = [...catalog.querySelectorAll("[data-collection]")];
  const collections = [...new Set(books.map(book => book.dataset.collection))];

  if (collections.length < 2) {
    return;
  }

  const filters = document.createElement("div");
  filters.className = "filters";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Filter books by collection");

  for (const collection of ["All books", ...collections]) {
    const button = createFilterButton(collection);
    button.addEventListener("click", () => selectCollection(collection, button));
    filters.append(button);
  }

  catalog.before(filters);

  function selectCollection(collection, selectedButton) {
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button === selectedButton));
    }

    for (const book of books) {
      book.hidden = collection !== "All books" && book.dataset.collection !== collection;
    }
  }
}

function createFilterButton(collection) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = collection;
  button.setAttribute("aria-pressed", String(collection === "All books"));
  return button;
}
