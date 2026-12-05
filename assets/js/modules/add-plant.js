import { deletePlantImage, saveUserCollections, uploadPlantImage } from "./firebase-data.js";

(() => {
  const CURRENT_USER_KEY = "agro_app_current_user";
  const PLANTS_KEY = "agro_app_plants";
  const TASKS_KEY = "agro_app_care_tasks";
  const fallbackImage = new URL("../../images/plant-placeholder.svg", import.meta.url).href;
  const form = document.getElementById("addPlantForm");
  const photoInput = document.getElementById("plantPhoto");
  const photoPreview = document.getElementById("plantPhotoPreview");
  const photoPrompt = document.querySelector(".plant-photo-prompt");
  const locationSelect = document.getElementById("plantLocation");
  const customLocationField = document.getElementById("customLocationField");
  const errorMessage = document.getElementById("addPlantError");
  const savingMessage = document.getElementById("addPlantSaving");
  const saveButton = form.querySelector(".add-plant-save");
  const notificationsButton = document.getElementById("notificationsButton");
  let selectedPhoto = null;
  let previewUrl = null;

  function readJson(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.error(`Unable to read ${key} from local storage:`, error);
      return fallback;
    }
  }

  if (!readJson(CURRENT_USER_KEY, null)) {
    window.location.replace("menu.html");
    return;
  }

  const catalogParams = new URLSearchParams(window.location.search);
  if (catalogParams.get("fromCatalog") === "1") {
    const catalogName = catalogParams.get("catalogName");
    const catalogSpecies = catalogParams.get("catalogSpecies");
    const speciesPending = catalogParams.get("catalogSpeciesPending") === "1";
    const catalogNotice = document.getElementById("catalogPrefillNote");

    if (catalogName) {
      document.getElementById("plantName").value = catalogName.trim().slice(0, 60);
    }
    if (catalogSpecies) {
      document.getElementById("plantSpecies").value = catalogSpecies.trim().slice(0, 80);
    }
    document.getElementById("wateringFrequency").value = "";
    document.querySelectorAll(".care-chip").forEach((chip) => {
      chip.setAttribute("aria-pressed", "false");
      chip.classList.remove("is-selected");
    });
    catalogNotice.textContent = speciesPending
      ? "A espécie desta planta ainda está por confirmar. Confirma a identificação e pesquisa os cuidados antes de preencher a frequência de rega."
      : "Confirma a identificação e pesquisa os cuidados da planta antes de preencher a frequência de rega. Os cuidados não são copiados automaticamente do catálogo.";
    catalogNotice.hidden = false;
  }

  function showError(message) {
    errorMessage.textContent = message;
    errorMessage.hidden = false;
  }

  function clearError() {
    errorMessage.textContent = "";
    errorMessage.hidden = true;
  }

  function getDateAfterDays(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function wateringDays(frequency) {
    return {
      daily: 1,
      "twice-weekly": 3,
      weekly: 7,
      biweekly: 15,
      monthly: 30
    }[frequency] || 7;
  }

  function compressPhoto(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Não foi possível processar a fotografia."));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Não foi possível abrir a fotografia escolhida."));
      };
      image.src = objectUrl;
    });
  }

  photoInput.addEventListener("change", () => {
    clearError();
    const [file] = photoInput.files;
    if (!file) {
      selectedPhoto = null;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = null;
      photoPreview.hidden = true;
      photoPrompt.hidden = false;
      return;
    }
    if (!file.type.startsWith("image/")) {
      photoInput.value = "";
      selectedPhoto = null;
      photoPreview.hidden = true;
      photoPrompt.hidden = false;
      showError("Escolhe um ficheiro de imagem válido.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      photoInput.value = "";
      selectedPhoto = null;
      photoPreview.hidden = true;
      photoPrompt.hidden = false;
      showError("A fotografia tem de ter menos de 8 MB.");
      return;
    }
    selectedPhoto = file;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file);
    photoPreview.src = previewUrl;
    photoPreview.hidden = false;
    photoPrompt.hidden = true;
  });

  locationSelect.addEventListener("change", () => {
    const needsCustomLocation = locationSelect.value === "Outra";
    customLocationField.hidden = !needsCustomLocation;
    document.getElementById("customLocation").required = needsCustomLocation;
  });

  document.querySelectorAll(".care-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const selected = chip.getAttribute("aria-pressed") !== "true";
      chip.setAttribute("aria-pressed", String(selected));
      chip.classList.toggle("is-selected", selected);
    });
  });

  notificationsButton.addEventListener("click", () => {
    const expanded = notificationsButton.getAttribute("aria-expanded") === "true";
    notificationsButton.setAttribute("aria-expanded", String(!expanded));
    showError(expanded ? "Notificações fechadas." : "As notificações do teu jardim estão atualizadas.");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();
    if (!form.reportValidity()) {
      showError("Preenche os campos obrigatórios assinalados antes de guardar.");
      return;
    }

    saveButton.disabled = true;
    saveButton.setAttribute("aria-busy", "true");
    savingMessage.hidden = false;
    let uploadedPlantId = null;

    try {
      const name = document.getElementById("plantName").value.trim();
      const species = document.getElementById("plantSpecies").value.trim();
      const location = locationSelect.value === "Outra"
        ? document.getElementById("customLocation").value.trim()
        : locationSelect.value;
      if (!name || !location) {
        showError("Preenche o nome da planta e a localização.");
        return;
      }

      const frequency = document.getElementById("wateringFrequency").value;
      const nextWatering = getDateAfterDays(wateringDays(frequency));
      const care = [...document.querySelectorAll(".care-chip[aria-pressed='true']")]
        .map((chip) => chip.dataset.care);
      const previousPlants = readJson(PLANTS_KEY, []);
      if (!Array.isArray(previousPlants)) {
        showError("Não foi possível ler as plantas guardadas. Atualiza a página e tenta novamente.");
        return;
      }
      const plants = [...previousPlants];
      const photoData = selectedPhoto ? await compressPhoto(selectedPhoto) : null;
      const plant = {
        id: `plant-${Date.now()}`,
        name,
        species,
        location,
        category: /echeveria|suculent/.test(`${name} ${species}`.toLocaleLowerCase("pt-PT"))
          ? "suculenta"
          : /varanda|jardim|exterior/.test(location.toLocaleLowerCase("pt-PT")) ? "exterior" : "interior",
        status: "Saudável",
        image: photoData || fallbackImage,
        favorite: true,
        wateringFrequency: frequency,
        watering: {
          daily: "Rega diária",
          "twice-weekly": "Rega 2x por semana",
          weekly: "Rega 1x por semana",
          biweekly: "Rega quinzenal",
          monthly: "Rega mensal"
        }[frequency],
        nextWatering,
        care
      };
      plants.unshift(plant);

      const previousTasks = readJson(TASKS_KEY, []);
      if (!Array.isArray(previousTasks)) {
        showError("Não foi possível ler o calendário de cuidados. Atualiza a página e tenta novamente.");
        return;
      }
      const tasks = [...previousTasks, {
        id: `watering-${plant.id}`,
        plantId: plant.id,
        title: `Regar ${name}`,
        plantName: name,
        description: `Rega · ${plant.watering}`,
        date: nextWatering,
        image: plant.image,
        type: "water",
        done: false
      }];

      if (photoData) {
        plant.image = await uploadPlantImage(plant.id, photoData);
        uploadedPlantId = plant.id;
        tasks[tasks.length - 1].image = plant.image;
      }

      const previousPlantsValue = localStorage.getItem(PLANTS_KEY);
      const previousTasksValue = localStorage.getItem(TASKS_KEY);
      try {
        localStorage.setItem(PLANTS_KEY, JSON.stringify(plants));
        localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
      } catch (error) {
        console.error("Unable to save the new plant:", error);
        if (uploadedPlantId) {
          await deletePlantImage(uploadedPlantId).catch((cleanupError) => {
            console.error("[Agro App] Não foi possível remover a fotografia temporária:", cleanupError);
          });
        }
        if (previousPlantsValue === null) localStorage.removeItem(PLANTS_KEY);
        else localStorage.setItem(PLANTS_KEY, previousPlantsValue);
        if (previousTasksValue === null) localStorage.removeItem(TASKS_KEY);
        else localStorage.setItem(TASKS_KEY, previousTasksValue);
        showError("Não foi possível guardar a planta neste dispositivo. Liberta espaço e tenta novamente.");
        return;
      }

      try {
        await saveUserCollections({ plants, tasks });
      } catch (error) {
        console.error("[Agro App] Não foi possível sincronizar a planta com o Firebase:", error);
        if (uploadedPlantId) {
          await deletePlantImage(uploadedPlantId).catch((cleanupError) => {
            console.error("[Agro App] Não foi possível remover a fotografia temporária:", cleanupError);
          });
        }
        if (previousPlantsValue === null) localStorage.removeItem(PLANTS_KEY);
        else localStorage.setItem(PLANTS_KEY, previousPlantsValue);
        if (previousTasksValue === null) localStorage.removeItem(TASKS_KEY);
        else localStorage.setItem(TASKS_KEY, previousTasksValue);
        showError("A planta não foi sincronizada com o Firebase. Verifica a ligação e as regras do Firestore e tenta novamente.");
        return;
      }

      window.location.href = catalogParams.get("fromCatalog") === "1"
        ? "plants.html"
        : "dashboard.html";
    } catch (error) {
      console.error("Unable to add plant:", error);
      if (uploadedPlantId) {
        await deletePlantImage(uploadedPlantId).catch((cleanupError) => {
          console.error("[Agro App] Não foi possível remover a fotografia temporária:", cleanupError);
        });
      }
      showError(error instanceof Error ? error.message : "Não foi possível adicionar a planta. Tenta novamente.");
    } finally {
      saveButton.disabled = false;
      saveButton.removeAttribute("aria-busy");
      savingMessage.hidden = true;
    }
  });
})();
