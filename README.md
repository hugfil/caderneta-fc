# Caderneta FC

Webapp (PWA) para registar cadernetas de cromos de futebol: o que tens, o que falta e o que podes trocar com amigos. App fechada, só para convidados.

**Stack:** React + TypeScript + Vite, Tailwind CSS 4, Firebase (Auth Google, Firestore, Hosting) no plano Spark (grátis), PWA com `vite-plugin-pwa`.

- Plano de desenvolvimento: [docs/PLANO_DESENVOLVIMENTO.md](docs/PLANO_DESENVOLVIMENTO.md)
- Design: [docs/design/DESIGN_REFINADO.md](docs/design/DESIGN_REFINADO.md) e mockups em [docs/design/futcards-mockups.html](docs/design/futcards-mockups.html)
- Configuração do Firebase e deploy: [docs/DEPLOY.md](docs/DEPLOY.md)

## Começar

Precisas de **Node 22+** e de **Java 21+** (para os emuladores do Firebase).

```bash
npm install
npm run local
```

O `npm run local` arranca os emuladores de Auth e Firestore, cria o convidado (e admin) de teste `teste@example.com` e uma caderneta de exemplo com clubes fictícios, e abre a app em http://localhost:5173 (interface dos emuladores em http://127.0.0.1:4000). Para parar tudo: Ctrl+C. Os dados do emulador desaparecem quando paras.

No login, o emulador mostra uma janela falsa do Google: escolhe **Add new account** e usa `teste@example.com`. Com outro email vês o ecrã "Acesso reservado".

Para testar o login com email: **Entrar com email > Criar conta** com `teste@example.com` e uma palavra-passe qualquer (6+ caracteres). O emulador não envia emails: o link de confirmação aparece no terminal ("To verify the email address…"). Abre esse link no browser e depois toca em **Já confirmei** na app.

Para testar as **trocas** com dois convidados: o `npm run local` cria também `ana@example.com` e `rui@example.com` (palavra-passe `trocas123`), já com cromos que encaixam numa troca perfeita. Abre a app numa janela normal e noutra anónima (ou noutro browser), entra com **Entrar com email** como Ana numa e como Rui na outra, e vai a **Trocas**.

Se preferires janelas separadas: `npm run emulators`, depois `npm run seed -- o-teu-email@exemplo.com` e `npm run dev`.

Em `npm run dev` a app usa sempre os emuladores, por isso não mexe nos dados reais.
Para testar contra o Firebase real, cria `.env.development.local` com `VITE_USE_EMULATORS=false`.

## Comandos

| Comando              | O que faz                                                                           |
| -------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento                                                         |
| `npm run build`      | Typecheck + build de produção em `dist/`                                            |
| `npm run lint`       | Lint (oxlint)                                                                       |
| `npm run format`     | Formata com Prettier                                                                |
| `npm run test:rules` | Testa as regras do Firestore no emulador e a lógica das cadernetas (CSV, validação) |
| `npm run emulators`  | Emuladores de Auth e Firestore                                                      |

## Estrutura

```
src/
  auth/         sessão, verificação de convite e de admin
  components/   layout, cabeçalho, barra inferior, botões, sheet, grelha de cromos
  data/         dados do utilizador em tempo real (caderneta ativa e coleção)
  lib/          Firebase, modelo da caderneta, importação CSV
  pages/        um ficheiro por ecrã
  pages/admin/  editor de cadernetas e convidados (só admins)
tests/          testes das regras do Firestore
firestore.rules regras de segurança (acesso só para convidados)
```

## Dados no Firestore

| Documento                           | Conteúdo                                                                      |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| `config/access`                     | `allowedEmails` e `admins` (só admins leem e escrevem)                        |
| `albums/{id}`                       | Uma caderneta inteira: secções, especiais e cromos (1 leitura carrega tudo)   |
| `users/{uid}`                       | Perfil e `activeAlbumId` (caderneta ativa)                                    |
| `users/{uid}/collections/{albumId}` | `counts: { "104": 3 }` (quantos exemplares de cada cromo; ausente = em falta) |
| `tradeListings/{albumId}_{uid}`     | Anúncio de trocas: `haves` (repetidos) e `owned` (colados). Só com opt-in     |
| `trades/{id}`                       | Proposta: `give`/`get` (de quem propõe), `status`, `received` por convidado   |

**Trocas (sem servidor):** cada convidado só escreve na sua caderneta. Quem recebe a proposta aceita ou recusa; depois da troca em mão, cada um carrega em "Recebi os cromos", que numa transação atualiza a sua própria coleção e marca o seu lado. Quando os dois confirmam, a proposta fica concluída. As regras validam cada passagem de estado.

Rascunhos (`status: draft`) só os admins veem. Cadernetas arquivadas continuam visíveis para quem já as tinha.

### Importar cromos por CSV

No editor, separador **Cromos → Importar CSV**. Uma linha por cromo, separada por `;` (também aceita `,` ou tab):

```
numero;nome;posicao;secao;tipo;raridade
1;Emblema;;SLB;emblema;0
2;Nome do Jogador;GR;SLB;;0
E1;Estrela X;AV;ESP;especial;2
```

Só o número e a secção são obrigatórios. Secções e tipos que não existam são criados. Tipo vazio = cromo normal.

## Deploy

- **PR:** CI (lint, formato, build, testes das regras) e pré-visualização no Firebase Hosting.
- **Merge para `main`:** publica Hosting e regras em https://caderneta-fc.web.app.

Precisa do secret `FIREBASE_SERVICE_ACCOUNT`: ver [docs/DEPLOY.md](docs/DEPLOY.md).
