# Migração das contas locais da Agro App

A versão antiga guardava contas e sessões em `localStorage`. Essa autenticação local foi substituída pelo Firebase Authentication com e-mail e palavra-passe.

As contas antigas não são migradas: os hashes de palavra-passe locais não podem ser usados como credenciais Firebase. Cada pessoa deve criar uma conta nova na página **Criar conta**. O papel inicial é trabalhador (`user` no Firestore); o primeiro administrador deve ser promovido manualmente em `users/{uid}` na Firebase Console.

As plantas e tarefas que já existiam neste navegador podem ser enviadas para a primeira conta Firebase que iniciar sessão com o mesmo e-mail. As imagens locais são enviadas para Firebase Storage. Depois da migração, a conta Firebase controla o acesso e os dados ficam associados ao UID.

O antigo acesso de demonstração `teste@teste.pt` já não autentica na aplicação.
