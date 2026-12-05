import { loadPlantCatalog } from "./firebase-data.js";

(() => {
  const sourceStatus = document.getElementById("plantDetailSourceStatus");
  const content = document.getElementById("plantDetailContent");
  const errorBlock = document.getElementById("plantDetailError");
  const errorMessage = document.getElementById("plantDetailErrorMessage");
  const galleryImage = document.getElementById("plantGalleryImage");
  const galleryStage = document.getElementById("plantGalleryStage");
  const previousButton = document.getElementById("plantGalleryPrevious");
  const nextButton = document.getElementById("plantGalleryNext");
  const galleryCaption = document.getElementById("plantGalleryCaption");
  const galleryCounter = document.getElementById("plantGalleryCounter");
  const galleryDots = document.getElementById("plantGalleryDots");
  const placeholderImage = new URL("../assets/images/plant-placeholder.svg", window.location.href).href;
  const wateringLabels = {
    daily: "Rega diária",
    "twice-weekly": "Rega 2x por semana",
    weekly: "Rega 1x por semana",
    biweekly: "Rega quinzenal",
    monthly: "Rega mensal"
  };
  let touchStartX = null;

  function textValue(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function fold(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLocaleLowerCase("pt-PT");
  }

  function normalizedCategory(plant) {
    const category = fold(plant.category);
    if (category.includes("suculent")) return "Suculenta";
    if (category.includes("interior")) return "Interior";
    if (category.includes("exterior")) return "Exterior";
    return "Por classificar";
  }

  function speciesNeedsConfirmation(species, notes = "") {
    const value = textValue(species);
    return !value ||
      /a confirmar|por identificar|\bsp\.?$/i.test(value) ||
      /confirmar|por identificar|a verificar/i.test(String(notes || ""));
  }

  function locationLabel(plant) {
    const location = textValue(plant.location);
    if (!location || /a confirmar|por identificar/i.test(location)) return "Local por confirmar";
    return location;
  }

  function wateringLabel(plant) {
    return textValue(plant.watering) || wateringLabels[plant.wateringFrequency] || "";
  }

  function careItems(plant) {
    return Array.isArray(plant.care)
      ? plant.care.map(textValue).filter(Boolean)
      : [];
  }

  function careGuideItems(plant) {
    if (!Array.isArray(plant.careGuide)) return [];
    return plant.careGuide
      .filter((item) => item && typeof item === "object")
      .map((item) => ({ title: textValue(item.title), text: textValue(item.text) }))
      .filter((item) => item.title && item.text);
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

  function findPlant(plants, id) {
    return plants.find((plant) =>
      plant && typeof plant.name === "string" && String(plant.id || "") === id
    ) || null;
  }

  function showSourceStatus(message, type) {
    sourceStatus.textContent = message;
    sourceStatus.className = `plant-detail-source${type ? ` is-${type}` : ""}`;
    sourceStatus.hidden = false;
  }

  function createAddUrl(plant) {
    const url = new URL("add-plant.html", window.location.href);
    url.searchParams.set("fromCatalog", "1");
    url.searchParams.set("catalogName", plant.name);
    if (!speciesNeedsConfirmation(plant.species, plant.notes)) {
      url.searchParams.set("catalogSpecies", String(plant.species).trim());
    } else {
      url.searchParams.set("catalogSpeciesPending", "1");
    }
    return url.href;
  }

  function showGalleryImage(images, index, plantName, captions) {
    galleryImage.src = images[index] || placeholderImage;
    galleryImage.alt = images.length
      ? `${plantName} — fotografia ${index + 1} de ${images.length}`
      : `Fotografia de ${plantName} indisponível`;
    galleryCaption.textContent = captions[index] || "";
    galleryCaption.hidden = !galleryCaption.textContent;
    galleryCounter.textContent = images.length > 1
      ? `${index + 1} de ${images.length}`
      : "";

    galleryDots.querySelectorAll("button").forEach((button, dotIndex) => {
      button.setAttribute("aria-pressed", String(dotIndex === index));
    });
  }

  function renderGallery(plant) {
    const images = [...new Set([plant.image, ...(Array.isArray(plant.gallery) ? plant.gallery : [])]
      .map(safeImageUrl)
      .filter(Boolean))];
    const captions = Array.isArray(plant.photoCaptions)
      ? plant.photoCaptions.map(textValue)
      : [];
    let activeIndex = 0;

    previousButton.hidden = images.length < 2;
    nextButton.hidden = images.length < 2;
    galleryDots.hidden = images.length < 2;
    galleryDots.replaceChildren(...images.map((_, index) => {
      const dot = document.createElement("button");
      dot.className = "plant-gallery-dot";
      dot.type = "button";
      dot.setAttribute("aria-label", `Mostrar fotografia ${index + 1}`);
      dot.setAttribute("aria-pressed", "false");
      dot.addEventListener("click", () => {
        activeIndex = index;
        showGalleryImage(images, activeIndex, plant.name, captions);
      });
      return dot;
    }));

    const move = (offset) => {
      if (images.length < 2) return;
      activeIndex = (activeIndex + offset + images.length) % images.length;
      showGalleryImage(images, activeIndex, plant.name, captions);
    };

    previousButton.onclick = () => move(-1);
    nextButton.onclick = () => move(1);
    galleryStage.onkeydown = (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        move(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        move(1);
      }
    };
    galleryStage.ontouchstart = (event) => {
      touchStartX = event.changedTouches.length === 1 ? event.changedTouches[0].clientX : null;
    };
    galleryStage.ontouchend = (event) => {
      if (touchStartX === null || event.changedTouches.length !== 1) return;
      const deltaX = event.changedTouches[0].clientX - touchStartX;
      touchStartX = null;
      if (Math.abs(deltaX) > 45) move(deltaX < 0 ? 1 : -1);
    };

    galleryImage.addEventListener("error", () => {
      galleryImage.src = placeholderImage;
      galleryImage.alt = `Fotografia de ${plant.name} indisponível`;
    }, { once: true });
    showGalleryImage(images, activeIndex, plant.name, captions);
  }

  function renderPlant(plant) {
    const needsConfirmation = speciesNeedsConfirmation(plant.species, plant.notes);
    const identification = document.getElementById("plantDetailIdentification");
    const summary = textValue(plant.summary);
    const watering = wateringLabel(plant);
    const notes = textValue(plant.notes);
    const care = careItems(plant);
    const guide = careGuideItems(plant);
    const history = textValue(plant.history);

    document.title = `${plant.name} | Agro App`;
    document.getElementById("plantDetailHeaderName").textContent = plant.name;
    document.getElementById("plantDetailCategory").textContent = normalizedCategory(plant);
    document.getElementById("plantDetailTitle").textContent = plant.name;
    document.getElementById("plantDetailSpecies").textContent =
      textValue(plant.species) || "Espécie por identificar";
    identification.textContent = needsConfirmation
      ? "A identificação científica desta planta ainda está por confirmar."
      : "A identificação está registada; confirma a variedade da planta que tens.";
    identification.className = `plant-detail-identification${needsConfirmation ? "" : " is-confirmed"}`;

    const summaryElement = document.getElementById("plantDetailSummary");
    summaryElement.textContent = summary;
    summaryElement.hidden = !summary;
    document.getElementById("plantDetailLocation").textContent = locationLabel(plant);

    const wateringRow = document.getElementById("plantDetailWateringRow");
    document.getElementById("plantDetailWatering").textContent = watering;
    wateringRow.hidden = !watering;

    const notesRow = document.getElementById("plantDetailNotesRow");
    document.getElementById("plantDetailNotes").textContent = notes;
    notesRow.hidden = !notes;

    const careSection = document.getElementById("plantDetailCare");
    const careList = document.getElementById("plantDetailCareList");
    careList.replaceChildren(...care.map((item) => {
      const entry = document.createElement("li");
      entry.textContent = item;
      return entry;
    }));
    careSection.hidden = care.length === 0;

    const guideSection = document.getElementById("plantDetailGuide");
    const guideList = document.getElementById("plantDetailGuideList");
    guideList.replaceChildren(...guide.map((item) => {
      const entry = document.createElement("article");
      const title = document.createElement("h4");
      const description = document.createElement("p");
      title.textContent = item.title;
      description.textContent = item.text;
      entry.append(title, description);
      return entry;
    }));
    guideSection.hidden = guide.length === 0;

    const historySection = document.getElementById("plantDetailHistory");
    document.getElementById("plantDetailHistoryText").textContent = history;
    historySection.hidden = !history;

    document.getElementById("plantDetailAddButton").href = createAddUrl(plant);
    renderGallery(plant);
    content.hidden = false;
  }

  async function loadPlant() {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      showSourceStatus("Não foi indicado qual planta queres consultar.", "error");
      errorMessage.textContent = "Abre a ficha através de uma planta do catálogo.";
      errorBlock.hidden = false;
      return;
    }

    showSourceStatus("A carregar a ficha...", "");
    errorBlock.hidden = true;
    content.hidden = true;

    const [localResult, sharedResult] = await Promise.allSettled([
      loadLocalCatalog(),
      navigator.onLine ? loadPlantCatalog() : Promise.resolve([])
    ]);
    const localPlants = localResult.status === "fulfilled" ? localResult.value : [];
    const sharedPlants = sharedResult.status === "fulfilled" ? sharedResult.value : [];

    if (localResult.status === "rejected") {
      console.error("[Agro App] Não foi possível carregar a lista local do catálogo:", localResult.reason);
    }
    if (sharedResult.status === "rejected") {
      console.error("[Agro App] Não foi possível carregar o catálogo Firebase:", sharedResult.reason);
    }

    const sharedPlant = findPlant(sharedPlants, id);
    const plant = sharedPlant || findPlant(localPlants, id);
    if (!plant) {
      showSourceStatus("Não foi possível carregar esta ficha.", "error");
      errorMessage.textContent = "A planta não está disponível no catálogo local nem no catálogo partilhado.";
      errorBlock.hidden = false;
      return;
    }

    renderPlant(plant);
    if (sharedPlant) {
      sourceStatus.hidden = true;
    } else if (!navigator.onLine) {
      showSourceStatus("Sem ligação à internet. A mostrar a ficha guardada na lista local.", "warning");
    } else if (sharedResult.status === "rejected") {
      showSourceStatus("Não foi possível consultar o catálogo Firebase. A mostrar a versão local desta ficha.", "warning");
    } else {
      showSourceStatus("A mostrar a versão local desta ficha; ainda não foi publicada no catálogo partilhado.", "warning");
    }
  }

  loadPlant().catch((error) => {
    console.error("[Agro App] Não foi possível abrir a ficha da planta:", error);
    showSourceStatus("Ocorreu um erro ao carregar esta ficha.", "error");
    errorMessage.textContent = error instanceof Error ? error.message : "Tenta novamente mais tarde.";
    errorBlock.hidden = false;
  });
})();
