# Guião de desenvolvimento: Agro App

Última atualização: 7 de novembro de 2026.

## 1. Onde ficámos

**Feito no código**
- Estrutura `Agro-app/` criada (index, manifest, sw, assets, pages).
- App web configurada para o projeto Firebase **`agro-app-f88c2`** em `assets/js/modules/firebase-config.js`.
- Registo e login com Firebase Authentication; perfis e plantas/tarefas em Firestore; fotografias em Storage.
- Migração inicial de plantas e tarefas locais para uma conta Firebase correspondente.
- `firebase.json` e `.firebaserc` configurados para Firebase Hosting, Firestore Rules e Storage Rules.
- Lista das 11 plantas da avó em `plants-seed.json` (e `plantas-avo.xlsx/.csv`, enviados na conversa).
- `seed.html`: página que grava as plantas no Firestore (corre-se uma vez).
- `firestore.rules`: regras com dois papéis (`user` e `admin`) e catálogo partilhado.

**Ainda por fazer/verificar na consola**
- Confirmar que Authentication (E-mail/palavra-passe), Firestore e Storage estão ativos no projeto `agro-app-f88c2`.
- Publicar as regras de Firestore e Storage.
- Publicar o site no Firebase Hosting; a CLI não está instalada neste ambiente.
- Criar uma conta Firebase e promover o primeiro administrador em `users/{uid}.role`.
- Confirmar/carregar as plantas da avó no catálogo; a interface do catálogo ainda não foi ligada.
- Ícones `icon-192x192.png` e `icon-512x512.png` copiados para `Agro-app/assets/images/icons/`.

**Pontos de atenção**
- O ficheiro duplicado `assets/js/modules/firebase_configuration.js` foi removido; a app usa `assets/js/modules/firebase-config.js`.
- O OneDrive alterou alguns ficheiros de `Agro-app` depois de eu os criar (`index.html`, `styles.css`). Verificar quais as versões que queres manter.
- Nunca deixar as regras temporárias ligadas depois de carregar as plantas.

## 2. Decisões em aberto (responder primeiro)

1. **Plantas da avó:** (A) catálogo partilhado em `catalog/`, visível a todos, **recomendado**; ou (B) exemplos copiados para o jardim de cada utilizador novo.
2. **O que faz cada papel:**
   - Utilizador: o seu jardim, calendário de rega, perfil, consultar o catálogo.
   - Administrador: tudo isso, mais gerir utilizadores e editar o catálogo.
   - Confirmar ou ajustar.

## 3. Estrutura de dados

```
Authentication: contas (email + palavra-passe, geridas pelo Firebase)

Firestore
  users/{uid}              perfil: name, email, role ("user" | "admin"), createdAt
  users/{uid}/plants/{id}  plantas do utilizador
  users/{uid}/tasks/{id}   tarefas de rega e cuidados
  catalog/{id}             herbanário partilhado (só o admin escreve)
```

As palavras-passe **nunca** vão para o Firestore.

## 4. Passos por ordem

### Passo 1: Consola do Firebase
- [ ] No projeto `agro-app-f88c2`, ativar **Authentication > E-mail/palavra-passe**.
- [ ] Criar a base de dados Firestore e publicar as regras finais de `firestore.rules`.
- [ ] Inicializar Storage e publicar as regras de `storage.rules`.

### Passo 2: Carregar as plantas da avó
- [ ] Confirmar com a avó as espécies marcadas "a confirmar" e preencher `notes` em `plants-seed.json`. Tirar uma foto por planta.
- [ ] Abrir `seed.html` localmente com **Live Server**, depois de iniciar sessão com uma conta administradora. Não abrir com duplo clique (`file://` não funciona com módulos).
- [ ] Clicar em "Carregar plantas" e confirmar 11 linhas `OK`.
- [ ] Em **Firestore > Dados**, ver a coleção `catalog` com 11 documentos.
- [ ] Manter sempre as regras finais de `firestore.rules`; `seed.html` não precisa de regras de escrita abertas.

### Passo 3: Registo e login
- [ ] Testar o registo/login Firebase em `pages/login.html` e `pages/register.html`.
- [ ] Criar uma conta e, em **Firestore > users > (o teu uid)**, mudar `role` para `admin` para criar o primeiro administrador.

### Passo 4: Mostrar o catálogo
- [x] Integrar a coleção pública `catalog/` na página `pages/plant-catalog.html`, com pesquisa, filtros e ligação para adicionar ao jardim. Se o Firestore estiver vazio ou indisponível, a interface identifica que está a mostrar a lista local de pesquisa.
- [ ] Confirmar que as 11 plantas foram carregadas em Firestore e testar o catálogo online e offline.

### Passo 5: Jardim do utilizador
- [ ] "Adicionar planta" grava em `users/{uid}/plants`.
- [ ] Gerar a tarefa de rega em `users/{uid}/tasks` (reaproveitar a lógica de `wateringDays` da versão antiga).
- [ ] Dashboard e lista de plantas a ler da base de dados.

### Passo 6: Calendário e perfil
- [ ] Calendário a ler `users/{uid}/tasks` e marcar tarefas como feitas.
- [ ] Perfil: mostrar e editar o nome (o utilizador não pode mudar o `role`).

### Passo 7: Área de administração
- [ ] Página de utilizadores: listar `users`, mudar papel, apagar.
- [ ] Editar o catálogo (acrescentar, corrigir, apagar plantas).
- [ ] Esconder estas páginas de quem não é admin (a proteção verdadeira são as regras, o esconder é só aspeto).

### Passo 8: PWA e publicação
- [ ] Copiar os ícones PNG para `assets/images/icons/` e acrescentá-los à lista do `sw.js`.
- [ ] Confirmar que o `sw.js` só lista ficheiros que existem.
- [ ] Instalar a CLI com `npm install -g firebase-tools`, executar `firebase login` e publicar com `firebase deploy --only hosting,firestore:rules,storage`.
- [ ] Confirmar o domínio de Hosting em **Authentication > Settings > Authorized domains**. A PWA só se instala em `https://`.
- [ ] Em **Authentication > Definições > Domínios autorizados**, acrescentar o domínio onde a app fica publicada.
- [ ] Testar no telemóvel: instalar, registar, ver plantas, modo offline.

## 5. Para retomar a conversa

O Claude não guarda memória entre conversas. Se abrires um chat novo, cola este ficheiro e escreve, por exemplo:

> Estou a continuar a Agro App (PWA com Firebase). Segue o GUIAO.md em anexo, começa no Passo X. Decisões: catálogo = A/B; papéis = ...

Se continuares na mesma conversa, basta dizeres em que passo estás.

## 6. Dados do projeto

- Projeto Firebase: `agro-app-f88c2`
- Pasta: `...\App Herbanário\aplicação\app\Agro-app\`
- Versão antiga para consulta: `Agro-app\versão antiga (github)\`
