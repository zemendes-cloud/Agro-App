# Configuração Firebase da Agro App

## Projeto e implementação

A aplicação está configurada para o projeto `agro-app-f88c2` em `assets/js/modules/firebase-config.js`.
Usa o SDK Firebase por módulos CDN, adequado a esta app estática; não precisa de `npm install firebase`.

Os fluxos de registo e login usam Firebase Authentication (e-mail/palavra-passe). Os perfis, plantas e tarefas usam Firestore; as fotografias das plantas usam Firebase Storage. Os dados locais antigos de plantas e tarefas podem ser migrados para a primeira conta Firebase que use o mesmo e-mail.

## Preparar a consola

1. Em **Authentication > Sign-in method**, ativa **E-mail/palavra-passe** e **Google**. A app apresenta um botão "Continuar com Google" no login e no registo.
2. Cria a base de dados Firestore e publica as regras de `firestore.rules`.
3. Inicializa o Firebase Storage e publica as regras de `storage.rules`.
4. Em **Authentication > Settings > Authorized domains**, confirma o domínio de Hosting e o domínio usado no desenvolvimento local (por exemplo, `localhost` ou `127.0.0.1`).
5. Regista a primeira conta pela app. Para a tornar administradora, altera `users/{uid}.role` para `admin` na Firebase Console. As contas novas recebem automaticamente o papel `user`.

As regras atuais isolam plantas e tarefas por UID. A aplicação não guarda palavras-passe no Firestore. A configuração web e a `apiKey` são públicas; a proteção é feita pelas regras do Firebase.

## Firebase Hosting

`firebase.json` e `.firebaserc` já estão preparados para publicar a pasta da app no projeto `agro-app-f88c2`. O `seed.html`, as regras e a documentação ficam excluídos do site publicado.

No terminal, a partir da pasta `Agro-app`:

```powershell
npm install -g firebase-tools
firebase login
firebase deploy --only hosting,firestore:rules,storage
```

É necessário ter Node.js/npm instalados para usar a CLI. Não é preciso executar `firebase init`: a configuração já existe. Se voltares a executá-lo, escolhe o projeto existente `agro-app-f88c2` e preserva as opções de Hosting, Firestore e Storage.

## Limitações de migração

As antigas contas guardadas em `localStorage` não são contas Firebase e não podem ser convertidas automaticamente porque as palavras-passe antigas eram hashes locais. Cada pessoa deve criar uma conta Firebase. As plantas e tarefas locais podem ser migradas no primeiro login correspondente; imagens locais são transferidas para Storage.

O catálogo público `catalog/` é apresentado em `pages/plant-catalog.html`, com pesquisa e filtros. Se o Firestore estiver vazio ou indisponível, a página mostra `plants-seed.json` e identifica claramente essa origem local. A interface não sugere cuidados de cultivo: confirma as identificações e pesquisa as necessidades de cada planta antes de as registares. O ficheiro `seed.html` é uma ferramenta temporária, excluída do Hosting, e não deve ser usado com regras de escrita abertas.
