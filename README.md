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

O `npm run local` arranca os emuladores de Auth e Firestore, cria o convidado de teste `teste@example.com` e abre a app em http://localhost:5173 (interface dos emuladores em http://127.0.0.1:4000). Para parar tudo: Ctrl+C. Os dados do emulador desaparecem quando paras.

No login, o emulador mostra uma janela falsa do Google: escolhe **Add new account** e usa `teste@example.com`. Com outro email vês o ecrã "Acesso reservado".

Se preferires janelas separadas: `npm run emulators`, depois `npm run seed -- o-teu-email@exemplo.com` e `npm run dev`.

Em `npm run dev` a app usa sempre os emuladores, por isso não mexe nos dados reais.
Para testar contra o Firebase real, cria `.env.development.local` com `VITE_USE_EMULATORS=false`.

## Comandos

| Comando              | O que faz                                |
| -------------------- | ---------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento              |
| `npm run build`      | Typecheck + build de produção em `dist/` |
| `npm run lint`       | Lint (oxlint)                            |
| `npm run format`     | Formata com Prettier                     |
| `npm run test:rules` | Testa as regras do Firestore no emulador |
| `npm run emulators`  | Emuladores de Auth e Firestore           |

## Estrutura

```
src/
  auth/         sessão e verificação de convite
  components/   layout, cabeçalho, barra inferior, botões
  lib/          inicialização do Firebase
  pages/        um ficheiro por ecrã
tests/          testes das regras do Firestore
firestore.rules regras de segurança (acesso só para convidados)
```

## Deploy

- **PR:** CI (lint, formato, build, testes das regras) e pré-visualização no Firebase Hosting.
- **Merge para `main`:** publica Hosting e regras em https://caderneta-fc.web.app.

Precisa do secret `FIREBASE_SERVICE_ACCOUNT`: ver [docs/DEPLOY.md](docs/DEPLOY.md).
