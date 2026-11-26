import {
  initializeLocalAccounts,
  signIn,
  signInWithGoogle,
  createUserAccount
} from './modules/firebase-auth.js';

const authForms = document.querySelectorAll('[data-auth-form]');
const initialization = initializeLocalAccounts();
let initializationError = null;

initialization.catch((error) => {
  initializationError = error;
  console.error('[Agro App] Não foi possível inicializar a autenticação Firebase:', error);
});

for (const toggle of document.querySelectorAll('[data-toggle-password]')) {
  toggle.addEventListener('click', () => {
    const input = document.getElementById(toggle.dataset.togglePassword);
    if (!(input instanceof HTMLInputElement)) return;

    const showPassword = input.type === 'password';
    input.type = showPassword ? 'text' : 'password';
    toggle.textContent = showPassword ? 'Ocultar' : 'Mostrar';
    toggle.setAttribute('aria-label', `${showPassword ? 'Ocultar' : 'Mostrar'} palavra-passe`);
  });
}

for (const form of authForms) {
  const password = form.querySelector('input[name="password"]');
  const confirmation = form.querySelector('input[name="confirmPassword"]');
  const message = form.querySelector('[data-form-message]');
  const submitButton = form.querySelector('button[type="submit"]');

  if (password && confirmation) {
    const validatePasswordMatch = () => {
      confirmation.setCustomValidity(
        confirmation.value && confirmation.value !== password.value
          ? 'As palavras-passe não coincidem.'
          : '',
      );
    };

    password.addEventListener('input', validatePasswordMatch);
    confirmation.addEventListener('input', validatePasswordMatch);
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!message) return;

    message.textContent = '';
    message.hidden = true;
    message.classList.remove('auth-message-error', 'auth-message-success');

    try {
      await initialization;
      if (initializationError) throw initializationError;

      if (submitButton) submitButton.disabled = true;

      if (form.dataset.authForm === 'register') {
        await createUserAccount({
          name: form.elements.namedItem('name').value,
          email: form.elements.namedItem('email').value,
          password: password.value,
        });

        message.textContent = 'Conta criada com sucesso. A abrir o teu jardim...';
        message.classList.add('auth-message-success');
        message.hidden = false;
        form.reset();
        window.setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 1200);
        return;
      }

      await signIn(
        form.elements.namedItem('email').value,
        password.value,
      );
      window.location.href = 'dashboard.html';
    } catch (error) {
      console.error('[Agro App] Falha na autenticação:', error);
      message.textContent = error instanceof Error
        ? error.message
        : 'Não foi possível concluir a autenticação neste dispositivo.';
      message.classList.add('auth-message-error');
      message.hidden = false;
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}

for (const googleButton of document.querySelectorAll('[data-google-signin]')) {
  googleButton.addEventListener('click', async () => {
    const message = document.querySelector('[data-form-message]');
    if (!message) return;

    message.textContent = '';
    message.hidden = true;
    message.classList.remove('auth-message-error', 'auth-message-success');
    googleButton.disabled = true;
    googleButton.setAttribute('aria-busy', 'true');

    try {
      await initialization;
      if (initializationError) throw initializationError;

      await signInWithGoogle();
      message.textContent = 'Sessão iniciada com sucesso. A abrir o teu jardim...';
      message.classList.add('auth-message-success');
      message.hidden = false;
      window.setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 700);
    } catch (error) {
      console.error('[Agro App] Falha no início de sessão com Google:', error);
      message.textContent = error instanceof Error
        ? error.message
        : 'Não foi possível iniciar sessão com Google.';
      message.classList.add('auth-message-error');
      message.hidden = false;
    } finally {
      googleButton.disabled = false;
      googleButton.removeAttribute('aria-busy');
    }
  });
}
