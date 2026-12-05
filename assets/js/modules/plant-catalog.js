import { addCatalogPlant, loadPlantCatalog } from "./firebase-data.js";
import { getSignedInAccount } from "./firebase-auth.js";

(() => {
  const grid = document.getElementById("catalogGrid");
  const searchInput = document.getElementById("catalogSearch");
  const emptyMessage = document.getElementById("catalogEmpty");
  const resultsLabel = document.getElementById("catalogResults");
  const sourceStatus = document.getElementById("catalogSourceStatus");
  const retryButton = document.getElementById("catalogRetry");
  const createButton = document.getElementById("catalogCreateButton");
  const createDialog = document.getElementById("catalogCreateDialog");
  const createForm = document.getElementById("catalogCreateForm");
  const createError = document.getElementById("catalogCreateError");
  const createSubmit = createForm.querySelector(".catalog-create-submit");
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

  if (getSignedInAccount()?.role === "admin") {
    createButton.hidden = false;
  }

  function setSourceStatus(message, type) {
    sourceStatus.textContent = message;
    sourceStatus.className = `catalog-source-status is-${type}`;
    sourceStatus.hidden = false;
  }

  function clearSourceStatus() {
    sourceStatus.textContent = "";
    sourceStatus.className = "catalog-source-status";
    sourceStatus.hidden = true;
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
    clearSourceStatus();

    try {
      if (navigator.onLine) {
        const sharedPlants = await loadPlantCatalog();
        let localPlants = [];
        try {
          localPlants = await loadLocalCatalog();
        } catch (error) {
          console.error("[Agro App] Não foi possível carregar a lista local do catálogo:", error);
        }

        if (sharedPlants.length > 0) {
          plants = mergeCatalogPlants(sharedPlants, localPlants);
        } else if (localPlants.length > 0) {
          plants = localPlants;
          setSourceStatus(
            "O catálogo partilhado ainda não tem plantas. A mostrar a lista local de pesquisa, que ainda pode precisar de confirmação.",
            "warning"
          );
          retryButton.hidden = false;
        } else {
          plants = [];
          setSourceStatus("O catálogo partilhado e a lista local não têm plantas disponíveis.", "error");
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

  function mergeCatalogPlants(primary, supplemental) {
    const merged = [];
    const ids = new Set();
    const names = new Set();

    for (const plant of [...primary, ...supplemental]) {
      if (!plant || typeof plant.name !== "string" || !plant.name.trim()) continue;
      const id = String(plant.id || "");
      const name = fold(plant.name);
      if ((id && ids.has(id)) || names.has(name)) continue;
      merged.push(plant);
      if (id) ids.add(id);
      names.add(name);
    }

    return merged;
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

    const openButton = document.createElement("a");
    openButton.className = "catalog-card-open";
    const detailUrl = new URL("plant-detail.html", window.location.href);
    detailUrl.searchParams.set("id", String(plant.id || ""));
    openButton.href = detailUrl.href;
    openButton.textContent = "Ver ficha";
    openButton.setAttribute("aria-label", `Ver ficha de ${plant.name}`);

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

  function openCreateDialog() {
    createForm.reset();
    createError.textContent = "";
    createError.hidden = true;
    createDialog.showModal();
    document.getElementById("catalogNewName").focus();
  }

  async function saveCatalogPlant(event) {
    event.preventDefault();
    createError.textContent = "";
    createError.hidden = true;
    if (!createForm.reportValidity()) return;

    const name = document.getElementById("catalogNewName").value.trim();
    if (plants.some((plant) => fold(plant.name) === fold(name))) {
      createError.textContent = "Esta planta já existe no catálogo.";
      createError.hidden = false;
      return;
    }

    const slug = fold(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "planta";
    const wateringFrequency = document.getElementById("catalogNewWatering").value;
    const watering = wateringLabels[wateringFrequency] || "";
    const plant = {
      id: `plant-${slug}-${Date.now()}`,
      name,
      species: document.getElementById("catalogNewSpecies").value.trim(),
      category: document.getElementById("catalogNewCategory").value,
      location: document.getElementById("catalogNewLocation").value.trim() || "a confirmar",
      summary: document.getElementById("catalogNewSummary").value.trim(),
      notes: document.getElementById("catalogNewNotes").value.trim(),
      care: document.getElementById("catalogNewCare").value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      wateringFrequency,
      watering,
      image: null
    };

    createSubmit.disabled = true;
    createSubmit.setAttribute("aria-busy", "true");
    try {
      await addCatalogPlant(plant);
      plants = mergeCatalogPlants([plant], plants);
      searchInput.value = "";
      document.querySelector('.catalog-filter[data-category="all"]').click();
      createDialog.close();
      setSourceStatus(`${name} foi adicionada ao catálogo partilhado.`, "success");
    } catch (error) {
      console.error("[Agro App] Não foi possível adicionar a planta ao catálogo:", error);
      createError.textContent = error instanceof Error
        ? error.message
        : "Não foi possível guardar a planta no catálogo.";
      createError.hidden = false;
    } finally {
      createSubmit.disabled = false;
      createSubmit.removeAttribute("aria-busy");
    }
  }

  searchInput.addEventListener("input", renderPlants);
  createButton.addEventListener("click", openCreateDialog);
  createForm.addEventListener("submit", saveCatalogPlant);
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
  createDialog.addEventListener("click", (event) => {
    if (event.target === createDialog) createDialog.close();
  });
  retryButton.addEventListener("click", loadCatalog);
  window.addEventListener("online", loadCatalog);

  loadCatalog();
})();
