import { loadPlantCatalog } from "./firebase-data.js";

(() => {
  const grid = document.getElementById("catalogGrid");
  const searchInput = document.getElementById("catalogSearch");
  const emptyMessage = document.getElementById("catalogEmpty");
  const resultsLabel = document.getElementById("catalogResults");
  const sourceStatus = document.getElementById("catalogSourceStatus");
  const retryButton = document.getElementById("catalogRetry");
  const detailDialog = document.getElementById("catalogPlantDialog");
  const placeholderImage = "../assets/images/plant-placeholder.svg";
  const wateringLabels = {
    daily: "Rega diária",
    "twice-weekly": "Rega 2x por semana",
    weekly: "Rega 1x por semana",
    biweekly: "Rega quinzenal",
    monthly: "Rega mensal"
  };
  let plants = [];
  let activeCategory = "all";
  let loadingCatalog = false;

  function setSourceStatus(message, type) {
    sourceStatus.textContent = message;
    sourceStatus.className = `catalog-source-status is-${type}`;
    sourceStatus.hidden = false;
  }

  async function loadLocalCatalog() {
    const response = await fetch("../plants-seed.json");
    if (!response.ok) {
      throw new Error(`Não foi possível ler plants-seed.json (${response.status}).`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("A lista local do catálogo tem um formato inválido.");
    }
    return data;
  }

  async function loadCatalog() {
    if (loadingCatalog) return;
    loadingCatalog = true;
    retryButton.disabled = true;
    retryButton.hidden = true;
    setSourceStatus("A carregar o catálogo...", "success");

    try {
      if (navigator.onLine) {
        const sharedPlants = await loadPlantCatalog();
        if (sharedPlants.length > 0) {
          plants = sharedPlants;
          setSourceStatus(`Catálogo partilhado: ${plants.length} plantas carregadas do Firebase.`, "success");
        } else {
          plants = await loadLocalCatalog();
          setSourceStatus(
            "O catálogo partilhado ainda não tem plantas. A mostrar a lista local de pesquisa, que ainda pode precisar de confirmação.",
            "warning"
          );
          retryButton.hidden = false;
        }
      } else {
        plants = await loadLocalCatalog();
        setSourceStatus(
          "Sem ligação à internet. A mostrar a lista local de pesquisa; confirma as identificações quando estiveres online.",
          "warning"
        );
        retryButton.hidden = false;
      }
    } catch (error) {
      if (navigator.onLine) {
        console.error("[Agro App] Não foi possível carregar o catálogo do Firebase:", error);
      }
      try {
        plants = await loadLocalCatalog();
        setSourceStatus(
          "Não foi possível ligar ao catálogo Firebase. A mostrar a lista local de pesquisa; confirma a ligação antes de depender destes dados.",
          "warning"
        );
        retryButton.hidden = false;
      } catch (fallbackError) {
        console.error("[Agro App] Não foi possível carregar a lista local do catálogo:", fallbackError);
        plants = [];
        setSourceStatus(
          "Não foi possível carregar o catálogo nem a lista local. Verifica a ligação e tenta novamente.",
          "error"
        );
        emptyMessage.textContent = "O catálogo está temporariamente indisponível.";
        emptyMessage.hidden = false;
        retryButton.hidden = false;
      }
    } finally {
      loadingCatalog = false;
      retryButton.disabled = false;
      renderPlants();
    }
  }

  function fold(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLocaleLowerCase("pt-PT");
  }

  function textValue(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function wateringLabel(plant) {
    const recorded = textValue(plant.watering);
    if (recorded) return recorded;
    return wateringLabels[plant.wateringFrequency] || "";
  }

  function locationLabel(plant) {
    const location = textValue(plant.location);
    if (!location || /a confirmar|por identificar/i.test(location)) return "Local por confirmar";
    return location;
  }

  function careItems(plant) {
    return Array.isArray(plant.care)
      ? plant.care.map((item) => textValue(item)).filter(Boolean)
      : [];
  }

  function normalizedCategory(plant) {
    const category = String(plant.category || "").trim().toLocaleLowerCase("pt-PT");
    if (category.includes("suculent")) return "suculenta";
    if (category.includes("interior")) return "interior";
    if (category.includes("exterior")) return "exterior";
    return "other";
  }

  function categoryLabel(plant) {
    return {
      interior: "Interior",
      exterior: "Exterior",
      suculenta: "Suculenta"
    }[normalizedCategory(plant)] || "Por classificar";
  }

  function speciesNeedsConfirmation(species, notes = "") {
    const value = String(species || "").trim();
    return !value ||
      /a confirmar|por identificar|\bsp\.?$/i.test(value) ||
      /confirmar|por identificar|a verificar/i.test(String(notes || ""));
  }

  function safeImageUrl(image) {
    if (typeof image !== "string" || !image.trim()) return null;
    try {
      const url = new URL(image, window.location.href);
      return url.origin === window.location.origin || url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }

  function createCard(plant) {
    const card = document.createElement("article");
    card.className = "catalog-card";

    const image = document.createElement("img");
    image.className = "catalog-card-image";
    image.src = safeImageUrl(plant.image) || placeholderImage;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      image.src = placeholderImage;
    }, { once: true });

    const content = document.createElement("div");
    content.className = "catalog-card-content";

    const category = document.createElement("p");
    category.className = "catalog-card-category";
    category.textContent = categoryLabel(plant);

    const title = document.createElement("h2");
    title.className = "catalog-card-title";
    title.textContent = plant.name;

    const species = document.createElement("p");
    species.className = "catalog-card-species";
    species.textContent = plant.species || "Espécie por identificar";

    const summary = document.createElement("p");
    summary.className = "catalog-card-summary";
    summary.textContent = textValue(plant.summary) || textValue(plant.notes) || locationLabel(plant);

    const needsConfirmation = speciesNeedsConfirmation(plant.species, plant.notes);
    const identification = document.createElement("p");
    identification.className = `catalog-identification${needsConfirmation ? "" : " is-confirmed"}`;
    identification.textContent = needsConfirmation
      ? "Identificação por confirmar"
      : "Identificação registada";

    const openButton = document.createElement("button");
    openButton.className = "catalog-card-open";
    openButton.type = "button";
    openButton.textContent = "Ver ficha";
    openButton.setAttribute("aria-label", `Ver ficha de ${plant.name}`);
    openButton.addEventListener("click", () => openPlantDetails(plant));

    content.append(category, title, species, summary, identification, openButton);
    card.append(image, content);
    return card;
  }

  function matchesActiveCategory(plant) {
    if (activeCategory === "all") return true;
    if (activeCategory === "pending") return speciesNeedsConfirmation(plant.species, plant.notes);
    return normalizedCategory(plant) === activeCategory;
  }

  function renderPlants() {
    const query = fold(searchInput.value.trim());
    const filteredPlants = plants
      .filter((plant) => {
        if (!plant || typeof plant.name !== "string" || !plant.name.trim()) return false;
        const searchable = fold([
          plant.name,
          plant.species,
          plant.summary,
          plant.notes,
          plant.location,
          ...(careItems(plant))
        ].join(" "));
        return matchesActiveCategory(plant) && searchable.includes(query);
      })
      .sort((left, right) => left.name.localeCompare(right.name, "pt-PT"));

    grid.replaceChildren(...filteredPlants.map(createCard));
    const count = filteredPlants.length;
    resultsLabel.textContent = count === 1
      ? "1 planta"
      : `${count} plantas`;
    emptyMessage.textContent = plants.length > 0
      ? "Não encontrámos plantas com estes critérios."
      : "O catálogo ainda não tem plantas disponíveis.";
    emptyMessage.hidden = count > 0;
  }

  function openPlantDetails(plant) {
    const image = document.getElementById("catalogDetailImage");
    image.src = safeImageUrl(plant.image) || placeholderImage;
    image.alt = "";
    image.hidden = false;
    image.addEventListener("error", () => {
      image.src = placeholderImage;
    }, { once: true });

    document.getElementById("catalogDetailCategory").textContent = categoryLabel(plant);
    document.getElementById("catalogDetailName").textContent = plant.name;
    document.getElementById("catalogDetailSpecies").textContent =
      plant.species || "Espécie por identificar";
    const needsConfirmation = speciesNeedsConfirmation(plant.species, plant.notes);
    const status = document.getElementById("catalogDetailStatus");
    status.textContent = needsConfirmation
      ? "A identificação científica desta planta ainda está por confirmar."
      : "A identificação está registada; confirma a variedade da planta que tens.";
    status.className = `catalog-detail-status${needsConfirmation ? "" : " is-confirmed"}`;

    const summary = document.getElementById("catalogDetailSummary");
    const summaryText = textValue(plant.summary);
    summary.textContent = summaryText;
    summary.hidden = !summaryText;

    document.getElementById("catalogDetailLocation").textContent = locationLabel(plant);

    const wateringRow = document.getElementById("catalogDetailWateringRow");
    const watering = wateringLabel(plant);
    document.getElementById("catalogDetailWatering").textContent = watering;
    wateringRow.hidden = !watering;

    const notesRow = document.getElementById("catalogDetailNotesRow");
    const notes = textValue(plant.notes);
    document.getElementById("catalogDetailNotes").textContent = notes;
    notesRow.hidden = !notes;

    const care = careItems(plant);
    const careBlock = document.getElementById("catalogDetailCare");
    const careList = document.getElementById("catalogDetailCareList");
    careList.replaceChildren(...care.map((item) => {
      const entry = document.createElement("li");
      entry.textContent = item;
      return entry;
    }));
    careBlock.hidden = care.length === 0;

    const addUrl = new URL("add-plant.html", window.location.href);
    addUrl.searchParams.set("fromCatalog", "1");
    addUrl.searchParams.set("catalogName", plant.name);
    if (!needsConfirmation) {
      addUrl.searchParams.set("catalogSpecies", String(plant.species).trim());
    } else {
      addUrl.searchParams.set("catalogSpeciesPending", "1");
    }
    document.getElementById("catalogAddButton").href = addUrl.href;
    detailDialog.showModal();
  }

  searchInput.addEventListener("input", renderPlants);
  document.querySelectorAll(".catalog-filter").forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.category || "all";
      document.querySelectorAll(".catalog-filter").forEach((filter) => {
        const selected = filter === button;
        filter.classList.toggle("is-active", selected);
        filter.setAttribute("aria-pressed", String(selected));
      });
      renderPlants();
    });
  });

  document.querySelectorAll("[data-close-catalog]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog").close());
  });
  detailDialog.addEventListener("click", (event) => {
    if (event.target === detailDialog) detailDialog.close();
  });
  retryButton.addEventListener("click", loadCatalog);
  window.addEventListener("online", loadCatalog);

  loadCatalog();
})();
