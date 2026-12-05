import { auth, db, storage, firebaseConfig } from "./firebase-config.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadString
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-storage.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";

const USER_COLLECTIONS = new Set(["plants", "tasks"]);
let initialAuthState;

function waitForAuthState() {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  if (!initialAuthState) {
    initialAuthState = new Promise((resolve, reject) => {
      let unsubscribe;
      unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(user);
      }, reject);
    });
  }
  return initialAuthState;
}

export async function requireFirebaseUser() {
  const user = await waitForAuthState();
  if (!user) throw new Error("Inicia sessão para sincronizar os dados com o Firebase.");
  return user;
}

function userCollection(uid, name) {
  if (!USER_COLLECTIONS.has(name)) throw new Error(`Coleção Firebase não suportada: ${name}`);
  return collection(db, "users", uid, name);
}

export async function loadUserCollections(uid) {
  const result = {};
  for (const name of USER_COLLECTIONS) {
    const snapshot = await getDocs(userCollection(uid, name));
    result[name] = snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
  }
  return result;
}

export async function loadPlantCatalog() {
  const url = new URL(
    `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/catalog`
  );
  url.searchParams.set("key", firebaseConfig.apiKey);
  url.searchParams.set("pageSize", "1000");

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`O Firestore recusou a leitura do catálogo (${response.status}).`);
    }

    const result = await response.json();
    const documents = Array.isArray(result.documents) ? result.documents : [];
    return documents.map((document) => {
      const fields = document.fields || {};
      const data = Object.fromEntries(
        Object.entries(fields).map(([name, value]) => [name, decodeFirestoreValue(value)])
      );
      const id = String(document.name || "").split("/").pop();
      if (!id) throw new Error("O Firestore devolveu uma planta sem identificador.");
      return { ...data, id };
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("A consulta ao catálogo Firebase demorou demasiado tempo.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function addCatalogPlant(plant) {
  const user = await requireFirebaseUser();
  const profile = await getDoc(doc(db, "users", user.uid));
  if (!profile.exists() || profile.data().role !== "admin") {
    throw new Error("Só uma conta administradora pode adicionar plantas ao catálogo.");
  }

  const id = String(plant.id || "");
  if (!id || id.includes("/")) throw new Error("Identificador inválido para a planta.");
  const data = { ...plant, updatedAt: serverTimestamp() };
  delete data.id;
  await setDoc(doc(db, "catalog", id), data);
  return id;
}

function decodeFirestoreValue(value) {
  if (!value || typeof value !== "object") {
    throw new Error("O Firestore devolveu um campo de catálogo inválido.");
  }
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("nullValue" in value) return null;
  if ("timestampValue" in value) return value.timestampValue;
  if ("referenceValue" in value) return value.referenceValue;
  if ("arrayValue" in value) {
    return (value.arrayValue.values || []).map(decodeFirestoreValue);
  }
  if ("mapValue" in value) {
    return Object.fromEntries(
      Object.entries(value.mapValue.fields || {})
        .map(([name, field]) => [name, decodeFirestoreValue(field)])
    );
  }
  throw new Error("O Firestore devolveu um campo de catálogo num formato não suportado.");
}

export async function replaceUserCollections(uid, collections) {
  const user = await requireFirebaseUser();
  if (user.uid !== uid) throw new Error("Não podes alterar os dados de outra conta.");
  const operations = [];

  for (const [name, records] of Object.entries(collections)) {
    if (!USER_COLLECTIONS.has(name) || !Array.isArray(records)) {
      throw new Error(`Dados inválidos para a coleção Firebase "${name}".`);
    }

    const collectionRef = userCollection(uid, name);
    const current = await getDocs(collectionRef);
    const incoming = new Map();
    for (const record of records) {
      const id = String(record.id || "");
      if (!id || id.includes("/")) throw new Error(`Identificador inválido num registo de "${name}".`);
      incoming.set(id, record);
    }

    for (const existing of current.docs) {
      if (!incoming.has(existing.id)) operations.push({ type: "delete", ref: existing.ref });
    }
    for (const [id, record] of incoming) {
      const data = { ...record };
      delete data.id;
      operations.push({ type: "set", ref: doc(collectionRef, id), data });
    }
  }

  for (let offset = 0; offset < operations.length; offset += 450) {
    const batch = writeBatch(db);
    for (const operation of operations.slice(offset, offset + 450)) {
      if (operation.type === "delete") batch.delete(operation.ref);
      else batch.set(operation.ref, operation.data);
    }
    await batch.commit();
  }
}

export async function saveUserCollection(name, records) {
  const user = await requireFirebaseUser();
  await replaceUserCollections(user.uid, { [name]: records });
}

export async function saveUserCollections(collections) {
  const user = await requireFirebaseUser();
  await replaceUserCollections(user.uid, collections);
}

export async function saveUserRecord(name, record) {
  const user = await requireFirebaseUser();
  const id = String(record.id || "");
  if (!id || id.includes("/")) throw new Error(`Identificador inválido para "${name}".`);
  const data = { ...record };
  delete data.id;
  await setDoc(doc(userCollection(user.uid, name), id), data);
}

export async function saveUserProfile(fields) {
  const user = await requireFirebaseUser();
  await setDoc(doc(db, "users", user.uid), fields, { merge: true });
}

export async function deleteUserRecord(name, id) {
  const user = await requireFirebaseUser();
  await deleteDoc(doc(userCollection(user.uid, name), String(id)));
}

export async function uploadPlantImage(plantId, dataUrl) {
  const user = await requireFirebaseUser();
  const imageRef = ref(storage, `users/${user.uid}/plants/${plantId}/photo.jpg`);
  await uploadString(imageRef, dataUrl, "data_url", { contentType: "image/jpeg" });
  return getDownloadURL(imageRef);
}

export async function deletePlantImage(plantId) {
  const user = await requireFirebaseUser();
  try {
    await deleteObject(ref(storage, `users/${user.uid}/plants/${plantId}/photo.jpg`));
  } catch (error) {
    if (error?.code !== "storage/object-not-found") throw error;
  }
}
