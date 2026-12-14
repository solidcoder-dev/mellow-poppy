const catalog = document.querySelector("[data-catalog]");

if (catalog) {
  initializeCollectionFilters(catalog);
}

const previewDialog = document.querySelector("[data-preview-dialog]");

if (previewDialog && typeof previewDialog.showModal === "function") {
  initializeIllustrationPreview(previewDialog);
}

function initializeCollectionFilters(catalog) {
  const books = [...catalog.querySelectorAll("[data-collection]")];
  const collections = [...new Set(books.map(book => book.dataset.collection))];

  if (books.length < 5 || collections.length < 2) {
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

  const status = document.createElement("p");
  status.className = "catalog-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = `${books.length} books shown`;

  catalog.before(filters, status);

  function selectCollection(collection, selectedButton) {
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button === selectedButton));
    }

    for (const book of books) {
      book.hidden = collection !== "All books" && book.dataset.collection !== collection;
    }

    const visibleCount = books.filter(book => !book.hidden).length;
    status.textContent = `${visibleCount} ${visibleCount === 1 ? "book" : "books"} shown`;
  }
}

function createFilterButton(collection) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = collection;
  button.setAttribute("aria-pressed", String(collection === "All books"));
  return button;
}

function initializeIllustrationPreview(dialog) {
  const title = dialog.querySelector("[data-preview-title]");
  const image = dialog.querySelector("[data-preview-image]");
  let opener = null;

  for (const link of document.querySelectorAll("[data-preview]")) {
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }

      const thumbnail = link.querySelector("img");
      const caption = link.closest("figure").querySelector("figcaption");

      title.textContent = caption.textContent;
      image.src = link.href;
      image.alt = thumbnail.alt;
      opener = link;

      dialog.showModal();
      event.preventDefault();
    });
  }

  dialog.addEventListener("close", () => {
    image.removeAttribute("src");
    image.alt = "";
    opener?.focus();
    opener = null;
  });
}
