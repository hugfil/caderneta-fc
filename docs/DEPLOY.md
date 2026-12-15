# Configuração do Firebase e deploy

Passos que só o dono do projeto Firebase (`caderneta-fc`) pode fazer. Fazem-se uma vez.

## 1. Lista de convidados (obrigatório para entrar na app)

A app é fechada: as regras do Firestore só deixam entrar quem estiver em `config/access`.

1. [Consola Firebase](https://console.firebase.google.com/project/caderneta-fc/firestore) > **Firestore Database** > **Iniciar coleção**.
2. ID da coleção: `config`. ID do documento: `access`.
3. Campos:
   - `admins` (array) com o teu email Google, **em minúsculas**, ex. `hugo@gmail.com`.
   - `allowedEmails` (array) com os emails dos amigos convidados (pode ficar vazio por agora).
4. Guardar.

Os admins também contam como convidados. Na Fase 1 vai haver um ecrã na app para gerir esta lista.

## 2. Ativar o Hosting

[Consola Firebase](https://console.firebase.google.com/project/caderneta-fc/hosting) > **Hosting** > **Começar** e avança os passos até ao fim (não precisas de correr os comandos que mostra). Isto cria o site `caderneta-fc.web.app`.

## 3. Conta de serviço para o GitHub Actions

O workflow `deploy.yml` publica a app em cada merge para `main` e cria uma pré-visualização em cada PR. Precisa de uma chave de uma conta de serviço.

1. Abre [Google Cloud > IAM > Contas de serviço](https://console.cloud.google.com/iam-admin/serviceaccounts?project=caderneta-fc) (entra com a mesma conta Google do Firebase).
2. **Criar conta de serviço**. Nome: `github-deploy`. **Criar e continuar**.
3. Em **Conceder acesso**, adiciona estas 3 funções:
   - **Administrador do Firebase** (Firebase Admin)
   - **Leitor de chaves de API** (API Keys Viewer)
   - **Consumidor do Service Usage** (Service Usage Consumer)
4. **Concluído**. Na lista, abre a conta `github-deploy` > separador **Chaves** > **Adicionar chave** > **Criar nova chave** > **JSON**. Descarrega um ficheiro `.json`.
5. No GitHub: [hugfil/caderneta-fc > Settings > Secrets and variables > Actions](https://github.com/hugfil/caderneta-fc/settings/secrets/actions) > **New repository secret**.
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Secret: cola o conteúdo **todo** do ficheiro `.json`.
6. Apaga o ficheiro `.json` do teu PC (a chave dá acesso de admin ao projeto; o GitHub guarda-a cifrada).

Depois disto, o próximo merge para `main` publica em https://caderneta-fc.web.app.

## 4. Login nas pré-visualizações (opcional)

As pré-visualizações dos PRs ficam em domínios como `caderneta-fc--pr3-xxxx.web.app`. O login Google só funciona em domínios autorizados: em **Authentication > Definições > Domínios autorizados**, adiciona o domínio da pré-visualização quando quiseres testar o login nela. `caderneta-fc.web.app` e `caderneta-fc.firebaseapp.com` já estão autorizados por omissão.

## 5. Login com email e palavra-passe

Na [Consola Firebase](https://console.firebase.google.com/project/caderneta-fc/authentication/providers) > **Authentication** > **Método de início de sessão** > **Adicionar novo fornecedor** > **Email/palavra-passe**: ativa o primeiro interruptor ("Email/palavra-passe"), deixa o "Link por email" desligado e **Guardar**.

Quem cria conta com email recebe um email para o confirmar (as regras só aceitam emails confirmados) e tem de estar na lista de convidados, como no Google. Os emails saem em português porque a app pede esse idioma.

### Regras da palavra-passe

A app pede 10 ou mais caracteres, com pelo menos uma letra e um número, no registo, ao mudar a palavra-passe (Perfil > Conta) e ao criar uma nova pelo link de recuperação. Quem já tem conta com uma palavra-passe mais fraca continua a entrar, e vê um aviso no Início e no Perfil a sugerir que a mude.

Para o servidor também o exigir (e não só a app):

1. [Authentication > Definições > Política de palavras-passe](https://console.firebase.google.com/project/caderneta-fc/authentication/settings): **Exigir** (Require), comprimento mínimo **10**, marca só **Exigir carateres numéricos** e **Guardar**. Deixa desmarcado "forçar atualização ao iniciar sessão" (se aparecer), para não bloquear contas antigas.
2. Para os links de recuperação abrirem a página da app (com as regras e o indicador de força) em vez da página genérica do Firebase: [Authentication > Modelos](https://console.firebase.google.com/project/caderneta-fc/authentication/emails) > qualquer modelo > lápis > **Personalizar URL de ação** > `https://caderneta-fc.web.app/acao` > **Guardar**. Vale para todos os emails (confirmar email, recuperar palavra-passe, repor email): a página `/acao` trata os três.
