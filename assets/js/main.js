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
  const messages = catalog.dataset;
  const allLabel = messages.filterAll || "All books";
  const countLabel = count => (count === 1 ? messages.filterOne || "{count} book shown" : messages.filterOther || "{count} books shown").replace("{count}", String(count));

  if (books.length < 5 || collections.length < 2) {
    return;
  }

  const filters = document.createElement("div");
  filters.className = "filters";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", messages.filterLabel || "Filter books by collection");

  for (const collection of [null, ...collections]) {
    const button = createFilterButton(collection ?? allLabel, collection === null);
    button.addEventListener("click", () => selectCollection(collection, button));
    filters.append(button);
  }

  const status = document.createElement("p");
  status.className = "catalog-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = countLabel(books.length);

  catalog.before(filters, status);

  function selectCollection(collection, selectedButton) {
    for (const button of filters.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button === selectedButton));
    }

    for (const book of books) {
      book.hidden = collection !== null && book.dataset.collection !== collection;
    }

    const visibleCount = books.filter(book => !book.hidden).length;
    status.textContent = countLabel(visibleCount);
  }
}

function createFilterButton(collection, selected) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = collection;
  button.setAttribute("aria-pressed", String(selected));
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
