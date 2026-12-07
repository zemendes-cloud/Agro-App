const CACHE_NAME = 'herbanario-cache-v62';
const ASSETS_TO_CACHE = [
  'index.html',
  'manifest.json',
  'plants-seed.json',
  'pages/offline.html',
  'pages/menu.html',
  'pages/dashboard.html',
  'pages/plants.html',
  'pages/plant-catalog.html',
  'pages/plant-detail.html',
  'pages/add-plant.html',
  'pages/calendar.html',
  'pages/profile.html',
  'pages/login.html',
  'pages/register.html',
  'pages/admin-users.html',
  'pages/sobre.html',
  'assets/images/favicon.svg',
  'assets/images/icons/google-g.svg',
  'assets/images/plant-placeholder.svg',
  'assets/images/plants/roseiras/Roseiras_1.png',
  'assets/images/plants/roseiras/Roseiras_2.jpg',
  'assets/images/plants/roseiras/Roseiras_3.jpg',
  'assets/images/plants/roseiras/Roseiras_4.jpg',
  'assets/images/plants/roseiras/Roseiras_5.jpg',
  'assets/images/plants/roseiras/Roseiras_6.jpg',
  'assets/images/plants/roseiras/Roseiras_7.jpg',
  'assets/images/plants/roseiras/Roseiras_8.jpg',
  'assets/images/plants/jarros/Jarros_1.jpeg',
  'assets/images/plants/jarros/Jarros_2.jpeg',
  'assets/images/plants/jarros/Jarros_3.jpeg',
  'assets/images/plants/jarros/Jarros_4.jpeg',
  'assets/images/plants/jarros/Jarros_5.jpeg',
  'assets/images/plants/jarros/Jarros_6.jpeg',
  'assets/images/plants/jarros/Jarros_7.jpeg',
  'assets/images/plants/jarros/Jarros_8.jpeg',
  'assets/images/plants/geranios/geranios_1.jpeg',
  'assets/images/plants/geranios/geranios_2.jpeg',
  'assets/images/plants/geranios/geranios_3.jpeg',
  'assets/images/plants/geranios/geranios_4.jpeg',
  'assets/images/plants/geranios/geranios_5.jpeg',
  'assets/images/plants/geranios/geranios_6.jpeg',
  'assets/images/plants/geranios/geranios_7.jpeg',
  'assets/images/plants/geranios/geranios_8.jpeg',
  'assets/images/plants/geranios/geranios_9.jpeg',
  'assets/images/plants/malmequeres/malmequer_1.jpeg',
  'assets/images/plants/malmequeres/malmequer_2.jpeg',
  'assets/images/plants/malmequeres/malmequer_3.jpeg',
  'assets/images/plants/malmequeres/malmequer_4.jpeg',
  'assets/images/plants/malmequeres/malmequer_5.jpeg',
  'assets/images/plants/malmequeres/malmequer_6.jpeg',
  'assets/images/plants/gardenia/gardenia_1.jpeg',
  'assets/images/plants/gardenia/gardenia_2.jpeg',
  'assets/images/plants/gardenia/gardenia_3.jpeg',
  'assets/images/plants/gardenia/gardenia_4.jpeg',
  'assets/images/plants/orquideas/orquidea_1.jpeg',
  'assets/images/plants/orquideas/orquidea_2.jpeg',
  'assets/images/plants/orquideas/orquidea_3.jpeg',
  'assets/images/plants/orquideas/orquidea_4.jpeg',
  'assets/images/plants/hibisco/hibisco_1.jpeg',
  'assets/images/plants/hibisco/hibisco_2.jpeg',
  'assets/images/plants/hibisco/hibisco_3.jpeg',
  'assets/images/plants/hibisco/hibisco_4.jpeg',
  'assets/images/plants/sardinheiras/sardinheira_1.jpeg',
  'assets/images/plants/rosas-santa-teresinha/rosa_santa_teresinha_1.jpeg',
  'assets/images/plants/rosas-santa-teresinha/rosa_santa_teresinha_2.jpeg',
  'assets/images/plants/rosas-santa-teresinha/rosa_santa_teresinha_3.jpeg',
  'assets/images/plants/arbustos/arbusto_1.jpeg',
  'assets/images/plants/arbustos/arbusto_2.jpeg',
  'assets/images/plants/arbustos/arbusto_3.jpeg',
  'assets/images/plants/arbustos/arbusto_4.jpeg',
  'assets/images/plants/arbustos/arbusto_5.jpeg',
  'assets/images/plants/arbustos/arbusto_6.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_1.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_2.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_3.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_4.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_5.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_6.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_7.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_8.jpeg',
  'assets/images/plants/bordoes-sao-jose/bordoes_sao_jose_9.jpeg',
  'assets/images/logo.svg',
  'assets/images/icons/icon.svg',
  'assets/images/icons/icon-maskable.svg',
  'assets/images/icons/logo-app.svg',
  'assets/images/icons/icon-192x192.png',
  'assets/images/icons/icon-512x512.png',
  'assets/css/style.css',
  'assets/css/styles.css',
  'assets/css/components/menu.css',
  'assets/css/components/auth.css',
  'assets/css/components/dashboard.css',
  'assets/css/components/garden-common.css',
  'assets/css/components/plants.css',
  'assets/css/components/plant-catalog.css',
  'assets/css/components/plant-detail.css',
  'assets/css/components/add-plant.css',
  'assets/css/components/calendar.css',
  'assets/css/components/profile.css',
  'assets/css/components/admin-users.css',
  'assets/css/components/install-dialog.css',
  'assets/js/app.js',
  'assets/js/auth-page.js',
  'assets/js/db.js',
  'assets/js/menu.js',
  'assets/js/pwa.js',
  'assets/js/modules/UI.js',
  'assets/js/modules/add-plant.js',
  'assets/js/modules/admin-users.js',
  'assets/js/modules/api.js',
  'assets/js/modules/auth-page.js',
  'assets/js/modules/calendar.js',
  'assets/js/modules/dashboard.js',
  'assets/js/modules/firebase-config.js',
  'assets/js/modules/firebase-data.js',
  'assets/js/modules/home-redirect.js',
  'assets/js/modules/firebase-auth.js',
  'assets/js/modules/plants.js',
  'assets/js/modules/plant-catalog.js',
  'assets/js/modules/plant-detail.js',
  'assets/js/modules/profile.js',
];

self.addEventListener('install', (event) => {
  const baseUrl = self.registration.scope;
  const assets = ASSETS_TO_CACHE.map((asset) => new URL(asset, baseUrl));
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(assets)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('herbanario-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key))
  )));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  const firebaseSdkRequest = requestUrl.origin === 'https://www.gstatic.com' &&
    requestUrl.pathname.startsWith('/firebasejs/13.2.0/');
  if (firebaseSdkRequest) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(event.request);
      if (cachedResponse) return cachedResponse;

      const response = await fetch(event.request);
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    })());
    return;
  }

  if (requestUrl.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request).then((response) => {
      if (response) return response;
      if (event.request.mode === 'navigate') {
        return caches.match(new URL('pages/offline.html', self.registration.scope));
      }
    }))
  );
});