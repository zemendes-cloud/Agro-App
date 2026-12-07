# Configuração Firebase da Agro App

## Projeto e implementação

A aplicação está configurada para o projeto `agro-app-f88c2` em `assets/js/modules/firebase-config.js`.
Usa o SDK Firebase por módulos CDN, adequado a esta app estática; não precisa de `npm install firebase`.

Os fluxos de registo e login usam Firebase Authentication (e-mail/palavra-passe). Os perfis, plantas e tarefas usam Firestore. As fotografias do catálogo ficam em `assets/images/plants/` e são servidas pelo Firebase Hosting; não precisam do Firebase Storage. O Storage é opcional para fotografias pessoais e, neste projeto, a consola exige o plano Blaze.

## Preparar a consola

1. Em **Authentication > Sign-in method**, ativa **E-mail/palavra-passe** e **Google**. A app apresenta um botão "Continuar com Google" no login e no registo.
2. Cria a base de dados Firestore e publica as regras de `firestore.rules`.
3. O Firebase Storage é opcional. Só o inicializes e publiques `storage.rules` se quiseres ativar as fotografias pessoais; a consola deste projeto exige o plano Blaze.
4. Em **Authentication > Settings > Authorized domains**, confirma o domínio de Hosting e o domínio usado no desenvolvimento local (por exemplo, `localhost` ou `127.0.0.1`).
5. Regista a primeira conta pela app. Para a tornar administradora, altera `users/{uid}.role` para `admin` na Firebase Console. As contas novas recebem automaticamente o papel `user`.

As regras atuais isolam plantas e tarefas por UID. A aplicação não guarda palavras-passe no Firestore. A configuração web e a `apiKey` são públicas; a proteção é feita pelas regras do Firebase.

## Firebase Hosting

`firebase.json` e `.firebaserc` já estão preparados para publicar a pasta da app no projeto `agro-app-f88c2`. O `seed.html`, as regras e a documentação ficam excluídos do site publicado.

No terminal, a partir da pasta `Agro-app`:

```powershell
npm install -g firebase-tools
firebase login
firebase deploy --only hosting,firestore:rules
```

É necessário ter Node.js/npm instalados para usar a CLI. Não é preciso executar `firebase init`: a configuração já existe. Se voltares a executá-lo, escolhe o projeto existente `agro-app-f88c2` e preserva as opções de Hosting e Firestore. Para ativar Storage, associa faturação Blaze e publica as regras separadamente.

## Limitações de migração

As antigas contas guardadas em `localStorage` não são contas Firebase e não podem ser convertidas automaticamente porque as palavras-passe antigas eram hashes locais. Cada pessoa deve criar uma conta Firebase. As plantas e tarefas locais podem ser migradas no primeiro login correspondente; fotografias pessoais podem depender do Firebase Storage.

O catálogo público `catalog/` é apresentado em `pages/plant-catalog.html`, com pesquisa e filtros. A página combina as entradas do Firestore com a lista de `plants-seed.json`, evitando esconder as plantas locais quando o catálogo partilhado já contém outras entradas. Os administradores autenticados podem acrescentar espécies pela própria página; as regras do Firestore continuam a impedir escritas de outras contas. A interface não sugere cuidados de cultivo: confirma as identificações e pesquisa as necessidades de cada planta antes de as registares.

No catálogo, `image` e `gallery` guardam os caminhos relativos às fotografias estáticas em `assets/images/plants/`, servidas pelo Firebase Hosting. `photoCaptions` guarda as legendas na mesma ordem de `image` seguida de `gallery`; cada legenda aparece ao selecionar a fotografia correspondente. Os campos opcionais `careGuide` (lista de objetos com `title` e `text`) e `history` (texto) apresentam informação adicional na ficha individual.

A ferramenta local `seed.html` grava no Firestore os caminhos e restantes dados do `plants-seed.json`, sem enviar os ficheiros para Storage. O `seed.html` está excluído do Hosting e não deve ser publicado.

## Sincronizar o catálogo no Cloud Shell

O script `scripts/seed_catalog_cloudshell.py` lê o `plants-seed.json` e substitui atomicamente os documentos correspondentes em `catalog/`. Não elimina documentos que não estejam na lista. As imagens locais devem também ser publicadas no Hosting para que os caminhos guardados no Firestore estejam disponíveis.

No Cloud Shell, a partir de uma cópia atualizada deste repositório, confirma o projeto e faz primeiro a pré-visualização:

```bash
gcloud config set project agro-app-f88c2
python3 scripts/seed_catalog_cloudshell.py
```

Se a lista e o projeto estiverem corretos, grava os documentos:

```bash
python3 scripts/seed_catalog_cloudshell.py --apply
```

O comando de gravação usa a identidade Google autenticada no Cloud Shell, que precisa de permissões de escrita no Firestore. Publica os ficheiros estáticos separadamente com `firebase deploy --only hosting`; não publiques `seed.html`.
