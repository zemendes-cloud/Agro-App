import { auth, db } from "./firebase-config.js";
import {
  loadUserCollections,
  replaceUserCollections,
  uploadPlantImage
} from "./firebase-data.js";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc
} from "https://www.gstatic.com/firebasejs/13.2.0/firebase-firestore.js";

const CURRENT_USER_KEY = "agro_app_current_user";
const DATA_OWNER_KEY = "agro_app_data_owner";
const PLANTS_KEY = "agro_app_plants";
const TASKS_KEY = "agro_app_care_tasks";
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

function readLocalArray(key) {
  const value = localStorage.getItem(key);
  if (value === null) return [];
  const parsed = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error(`Os dados locais em "${key}" não têm o formato esperado.`);
  return parsed;
}

function clearCachedCollections() {
  localStorage.removeItem(PLANTS_KEY);
  localStorage.removeItem(TASKS_KEY);
}

function writeCachedCollections(uid, collections) {
  localStorage.setItem(PLANTS_KEY, JSON.stringify(collections.plants));
  localStorage.setItem(TASKS_KEY, JSON.stringify(collections.tasks));
  localStorage.setItem(DATA_OWNER_KEY, uid);
}

async function ensureProfile(user, preferredName = "") {
  const profileRef = doc(db, "users", user.uid);
  const snapshot = await getDoc(profileRef);
  if (snapshot.exists()) return snapshot.data();

  const profile = {
    name: preferredName || user.displayName || user.email?.split("@")[0] || "Utilizador",
    email: user.email || "",
    role: "user",
    createdAt: serverTimestamp()
  };
  await setDoc(profileRef, profile);
  return profile;
}

function toSession(user, profile) {
  return {
    id: user.uid,
    name: profile.name || user.displayName || user.email?.split("@")[0] || "Utilizador",
    email: user.email || "",
    role: profile.role === "admin" ? "admin" : "worker"
  };
}

function setCurrentSession(session) {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(session));
}

async function syncCollections(user) {
  const localOwner = localStorage.getItem(DATA_OWNER_KEY);
  if (localOwner && localOwner !== user.uid) clearCachedCollections();

  let cloudCollections;
  try {
    cloudCollections = await loadUserCollections(user.uid);
  } catch (error) {
    if (localOwner === user.uid) {
      console.warn("[Agro App] Firebase indisponível; a usar os dados locais sincronizados anteriormente.", error);
      return;
    }
    throw error;
  }

  if (!localOwner) {
    const oldSession = JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || "null");
    const sameLegacyAccount = !oldSession ||
      String(oldSession.email || "").toLocaleLowerCase("pt-PT") ===
        String(user.email || "").toLocaleLowerCase("pt-PT");
    if (sameLegacyAccount) {
      const legacy = {
        plants: cloudCollections.plants.length ? [] : readLocalArray(PLANTS_KEY),
        tasks: cloudCollections.tasks.length ? [] : readLocalArray(TASKS_KEY)
      };
      const migration = {};
      if (legacy.plants.length) {
        migration.plants = await Promise.all(legacy.plants.map(async (plant) => {
          if (typeof plant.image !== "string" || !plant.image.startsWith("data:image/")) return plant;
          return {
            ...plant,
            image: await uploadPlantImage(String(plant.id), plant.image)
          };
        }));
      }
      if (legacy.tasks.length) {
        const migratedPlants = migration.plants ||
          (cloudCollections.plants.length ? cloudCollections.plants : legacy.plants);
        const plantsById = new Map(migratedPlants.map((plant) => [String(plant.id), plant]));
        migration.tasks = legacy.tasks.map((task) => {
          if (typeof task.image !== "string" || !task.image.startsWith("data:image/")) return task;
          const plant = plantsById.get(String(task.plantId));
          return { ...task, image: plant?.image || null };
        });
      }
      if (Object.keys(migration).length) {
        await replaceUserCollections(user.uid, migration);
        cloudCollections = { ...cloudCollections, ...migration };
      }
    } else {
      clearCachedCollections();
    }
  }

  writeCachedCollections(user.uid, cloudCollections);
}

function firebaseError(error) {
  const messages = {
    "auth/email-already-in-use": "Já existe uma conta Firebase com este e-mail.",
    "auth/invalid-email": "O endereço de e-mail não é válido.",
    "auth/invalid-credential": "E-mail ou palavra-passe incorretos.",
    "auth/weak-password": "A palavra-passe tem de ter pelo menos 6 caracteres.",
    "auth/operation-not-allowed": "Ativa este método de autenticação em Authentication nas definições do Firebase.",
    "auth/popup-closed-by-user": "A janela de início de sessão foi fechada antes de terminar.",
    "auth/popup-blocked": "O navegador bloqueou a janela de início de sessão. Permite pop-ups e tenta novamente.",
    "auth/unauthorized-domain": "Este domínio não está autorizado em Authentication > Definições do projeto > Domínios autorizados.",
    "auth/account-exists-with-different-credential": "Já existe uma conta com este e-mail. Entra primeiro com o método de autenticação original.",
    "permission-denied": "O Firebase recusou o acesso. Verifica se as regras do Firestore foram publicadas."
  };
  return messages[error?.code] || error?.message || "Não foi possível comunicar com o Firebase.";
}

export async function initializeLocalAccounts() {
  const user = await waitForAuthState();
  if (!user) return null;
  const profile = await ensureProfile(user);
  const session = toSession(user, profile);
  setCurrentSession(session);
  await syncCollections(user);
  return session;
}

export async function signIn(email, password) {
  const normalizedEmail = email.trim().toLocaleLowerCase("pt-PT");
  if (!normalizedEmail || !password) throw new Error("Indica o e-mail e a palavra-passe.");

  try {
    const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
    const profile = await ensureProfile(credential.user);
    const session = toSession(credential.user, profile);
    await syncCollections(credential.user);
    setCurrentSession(session);
    return session;
  } catch (error) {
    throw new Error(firebaseError(error));
  }
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  try {
    const credential = await signInWithPopup(auth, provider);
    const profile = await ensureProfile(credential.user);
    const session = toSession(credential.user, profile);
    await syncCollections(credential.user);
    setCurrentSession(session);
    return session;
  } catch (error) {
    throw new Error(firebaseError(error));
  }
}

export async function createUserAccount({ name, email, password }) {
  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLocaleLowerCase("pt-PT");
  if (!normalizedName || !normalizedEmail || password.length < 8) {
    throw new Error("Indica o nome, um e-mail e uma palavra-passe com pelo menos 8 caracteres.");
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
    await updateProfile(credential.user, { displayName: normalizedName });
    const profile = await ensureProfile(credential.user, normalizedName);
    const session = toSession(credential.user, profile);
    await syncCollections(credential.user);
    setCurrentSession(session);
    return session;
  } catch (error) {
    throw new Error(firebaseError(error));
  }
}

export async function signOutAccount() {
  await signOut(auth);
  localStorage.removeItem(CURRENT_USER_KEY);
}

export function getSignedInAccount() {
  try {
    const value = localStorage.getItem(CURRENT_USER_KEY);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.error("[Agro App] Não foi possível ler a sessão local:", error);
    return null;
  }
}

export async function listAccounts() {
  const user = await waitForAuthState();
  if (!user) throw new Error("Inicia sessão para consultar as contas.");
  const profile = await ensureProfile(user);
  if (profile.role !== "admin") throw new Error("Só o administrador pode consultar as contas.");

  const snapshot = await getDocs(collection(db, "users"));
  return snapshot.docs.map((item) => {
    const account = item.data();
    return {
      id: item.id,
      name: account.name || "Utilizador",
      email: account.email || "",
      role: account.role === "admin" ? "admin" : "worker",
      createdAt: account.createdAt?.toDate?.().toISOString() || ""
    };
  });
}

export async function createWorkerAccount() {
  throw new Error("Por segurança, cria a conta em Firebase Authentication e o perfil no Firestore. A app não pode criar utilizadores privilegiados no navegador.");
}

window.FirebaseAuth = {
  initializeLocalAccounts,
  signIn,
  signInWithGoogle,
  getSignedInAccount,
  createUserAccount,
  createWorkerAccount,
  listAccounts,
  signOutAccount
};
