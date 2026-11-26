import {
  getSignedInAccount,
  initializeLocalAccounts,
  listAccounts
} from "./firebase-auth.js";

const message = document.getElementById("adminMessage");
const accountList = document.getElementById("accountList");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.hidden = false;
  message.classList.toggle("auth-message-error", isError);
  message.classList.toggle("auth-message-success", !isError);
}

async function renderAccounts() {
  accountList.replaceChildren();
  for (const account of await listAccounts()) {
    const item = document.createElement("li");
    const details = document.createElement("div");
    const name = document.createElement("strong");
    const email = document.createElement("span");
    const role = document.createElement("span");
    name.textContent = account.name;
    email.textContent = account.email;
    role.className = "account-role";
    role.textContent = account.role === "admin" ? "Administrador" : "Trabalhador";
    details.append(name, email);
    item.append(details, role);
    accountList.append(item);
  }
}

async function initialize() {
  await initializeLocalAccounts();
  const account = getSignedInAccount();
  if (!account || account.role !== "admin") {
    window.location.replace("login.html");
    return;
  }
  await renderAccounts();
}

initialize().catch((error) => {
  console.error("[Agro App] Não foi possível carregar as contas Firebase:", error);
  showMessage(error.message || "Não foi possível carregar as contas.", true);
});
