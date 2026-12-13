# FutCards: Caderneta de Cromos Digital

## Análise dos wireframes e plano de desenvolvimento

_Versão 2, 13 de dezembro de 2026 (com as respostas do Hugo sobre catálogo e acesso). Base: `stitch_caderneta_de_cromos_digital.zip` (Google Stitch)._

---

## 1. O que os wireframes contemplam

O zip tem 4 ecrãs (HTML + PNG, mobile 390 px), um design system ("Pitch Neon Collector"), um logótipo e 2 imagens de avatar geradas.

### Navegação

Barra inferior fixa com 4 secções: **Dashboard · Caderneta · Registo (botão central) · Trocas**. O cabeçalho mostra o logótipo FUTCARDS, a caderneta ativa (ex. "Liga 2026/27"), um selo de nível ("Colecionador PRO") e o avatar.

### Ecrã 1: Dashboard / Estatísticas

- Seletor de caderneta ativa e lista de **várias cadernetas do utilizador** (ex. Liga 24/25 74% ativa, Liga 23/24 100% fechada, Mundial 2026 41%) e botão **"+ Nova caderneta / temporada"**.
- Progresso global: 398/538 colados, "faltam 140".
- Contadores: **Em falta (140)**, **Repetidos (87)**, "Com excesso".
- Separadores de filtro: Todos / Em falta / Trocas / Raros (12/24).
- "Top trocas disponíveis": repetidos com mais cópias.
- **Exportar lista para amigos / WhatsApp**.
- **Progresso por clube** (top 5, % e repetidos, "ver em falta").
- **Especiais & Foil**: categorias especiais (Top Players, Emblemas holográficos, Treinadores) com progresso.

### Ecrã 2: Caderneta

- Pesquisa por jogador, número ou clube.
- Chips de clube (SLB, SCP, FCP, SCB…) e filtros **Só repetidos / Só em falta**.
- Cabeçalho do clube: 19 de 22 colados, 86%, +6 repetidos, 3 em falta.
- Grelha de cromos em círculo: número, posição (DC, TR…), estado (colado / em falta / especial dourado), badge de repetidos (+2, +4).
- **Bottom sheet do cromo**: número, nome, posição, clube, quantidade com − / +, ações **Partilhar** e **Marcar para troca**.

### Ecrã 3: Registo rápido de saquetas ("Modo Turbo")

- Teclado numérico grande para escrever o número do cromo.
- Lista da "saqueta atual": cada número aparece logo como **Novo! (vai para a caderneta)**, **Repetido (+n)** ou **Raro!**.
- **Guardar saqueta (+5 cromos)**.
- Atalhos **Scanner QR** e **Ditado por voz**.

### Ecrã 4: Mercado / Central de Trocas

- Contadores repetidos / em falta / **propostas (3)**.
- **Exportar lista instantânea** (texto formatado para WhatsApp/Telegram, copiar para a área de transferência).
- **Troca perfeita sugerida**: outro utilizador com % de compatibilidade, **distância (1,2 km)**, nº de trocas concluídas, ranking, "ele tem / ele quer" e um **indicador de equilíbrio e raridade**. Botão **Propor troca direta**.
- Repetidos agrupados por clube.
- Resumo do que falta ("precisas sobretudo de Especiais Ouro e SC Braga").
- **Propostas pendentes** de outros utilizadores com **Aceitar / Recusar**.

### Design system

Tema escuro "estádio à noite": fundo `#0B0F19`, primária verde relva `#00F59B`, dourado `#FBBF24` para raros, ciano `#06B6D4` para posições. Tipos de letra **Barlow Condensed** (títulos e números) e **Plus Jakarta Sans** (texto), ícones Material Symbols. O HTML do Stitch já usa Tailwind com estes tokens, por isso a passagem para código é direta.

### Entidades de dados identificadas

| Entidade                                                                                                   | Onde aparece         |
| ---------------------------------------------------------------------------------------------------------- | -------------------- |
| Utilizador / perfil (nome, avatar, nível, trocas concluídas, localização aproximada)                       | Cabeçalho, Trocas    |
| Caderneta / coleção oficial (nome, época, editora, nº total)                                               | Dashboard            |
| Secção / clube (sigla, nome, nº de cromos)                                                                 | Caderneta, Dashboard |
| Cromo do catálogo (número, nome, posição, clube, tipo: jogador / emblema / treinador / especial, raridade) | Todos                |
| Coleção do utilizador (quantidade por cromo, estado ativa/fechada)                                         | Todos                |
| Saqueta (registo de entrada de cromos)                                                                     | Registo              |
| Anúncio de trocas (o que tenho / o que me falta)                                                           | Trocas               |
| Proposta de troca (dou X, recebo Y, estado)                                                                | Trocas               |

### Lacunas e incoerências a decidir

1. **Datas misturadas**: o cabeçalho diz "Liga 2026/27" e o Dashboard "Liga Portugal 2024/25". Assumo que são só textos de exemplo.
2. **Origem do catálogo**: os wireframes não têm ecrã de gestão do catálogo. ✅ _Decidido: a app não fica presa a uma caderneta. Vai ter um **editor de cadernetas** dentro da app para criar cadernetas futuras (secção 4.1 e Fase 1)._
3. **Trocas entre utilizadores** implicam uma comunidade. ✅ _Decidido: app **fechada, só com login**. Só utilizadores autorizados entram, e as trocas ficam limitadas a esse grupo (secção 4.4)._
4. **Scanner QR**: os cromos físicos não costumam ter QR por número. Ou é um QR próprio da app (partilhar perfil ou lista), ou um OCR do número pela câmara (pesado e pouco fiável). Proponho deixar para o fim.
5. **Ranking, nível "PRO" e "100% justa"**: são gamificação e precisam de regras definidas.
6. **Fotos e emblemas**: fotos de jogadores, emblemas de clubes e a marca "Liga Portugal" estão protegidos por direitos. Proponho siglas e cores em vez de emblemas e não usar fotos oficiais, como já fazem os wireframes.

---

## 2. Restrição de custo zero: o que o Firebase Spark permite

Confirmado na [página de preços do Firebase](https://firebase.google.com/pricing) em dezembro de 2026:

| Serviço             | Spark (grátis)                                                                                                                                                                                     | Impacto                                                                                                             |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Authentication**  | até 50 mil MAU (Google, email/password, link por email). Autenticação por telefone **não** disponível                                                                                              | OK: Google + email                                                                                                  |
| **Firestore**       | 1 GiB armazenados, **50 mil leituras/dia**, 20 mil escritas/dia, 20 mil eliminações/dia, 10 GiB/mês de saída                                                                                       | OK, se o modelo de dados minimizar leituras (secção 4)                                                              |
| **Hosting**         | 10 GB armazenados, **360 MB/dia de tráfego**                                                                                                                                                       | OK para uma SPA leve (~300–500 KB)                                                                                  |
| **Cloud Storage**   | ⚠️ **Não disponível no Spark** (desde as [alterações de 2024](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024) é preciso Blaze, mesmo para o bucket por defeito) | **Não usar.** Avatares: foto da conta Google ou avatar gerado (iniciais/ícone). Imagens de cromos: não são precisas |
| **Cloud Functions** | ⚠️ Não disponível no Spark                                                                                                                                                                         | **Não usar.** Toda a lógica corre no cliente, protegida por regras de segurança do Firestore e transações           |
| **App Check**       | Grátis (com quotas)                                                                                                                                                                                | Opcional, contra abusos                                                                                             |

**Outros custos zero:** repositório **privado** no GitHub (grátis), GitHub Actions (2000 min/mês em repositórios privados, chega bem), domínio `*.web.app` / `*.firebaseapp.com` incluído. Um domínio próprio é opcional e pago.

**Consequência de não haver Functions:** não há nada no servidor a calcular estatísticas, a validar trocas ou a enviar notificações push. A solução:

- as estatísticas são calculadas no browser (538 números é trivial);
- as trocas usam um fluxo em que cada utilizador só altera os seus próprios dados, e as regras de segurança validam os estados (secção 4.3);
- as notificações são in-app (listener em tempo real das propostas). Push com FCM sem servidor não é prático, por isso fica fora.

---

## 3. Stack proposta

| Camada       | Escolha                                                                                                                                                                            | Porquê                                                                                       |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Framework    | **React + TypeScript + Vite**                                                                                                                                                      | Ecossistema mais amplo, build estática ideal para Firebase Hosting                           |
| Estilos      | **Tailwind CSS** com os tokens do DESIGN.md                                                                                                                                        | O HTML do Stitch já é Tailwind: reaproveita-se quase tudo                                    |
| Routing      | React Router                                                                                                                                                                       | 4 secções + login + perfil                                                                   |
| Estado/dados | Firebase JS SDK (modular) com **cache persistente do Firestore (IndexedDB)** + hooks próprios; Zustand para o estado da UI (ex. saqueta em curso)                                  | Funciona offline e reduz leituras                                                            |
| PWA          | `vite-plugin-pwa`                                                                                                                                                                  | Instalável no telemóvel e com registo de saquetas offline (útil no quiosque)                 |
| Voz          | Web Speech API (grátis, no browser)                                                                                                                                                | "Ditado por voz" no Registo. Funciona bem no Chrome/Android, com suporte limitado no Firefox |
| Testes       | Vitest + Testing Library; **Firebase Emulator Suite** para testar regras de segurança                                                                                              | Emuladores locais grátis, sem tocar na produção                                              |
| Qualidade    | ESLint + Prettier, TypeScript estrito                                                                                                                                              |                                                                                              |
| CI/CD        | GitHub Actions: lint + testes em cada PR, **preview channel** do Hosting por PR, deploy em produção no merge para `main` (action oficial `FirebaseExtended/action-hosting-deploy`) | Grátis em repositório privado                                                                |
| Ambientes    | 2 projetos Firebase Spark: `futcards-dev` e `futcards-prod`                                                                                                                        | Isola dados de teste                                                                         |

---

## 4. Modelo de dados (Firestore)

Princípio: **poucos documentos grandes em vez de muitos pequenos**, para caber nas 50 mil leituras/dia. Uma caderneta inteira do utilizador é **1 documento**.

### 4.1 Catálogo (público, só leitura para utilizadores)

```
albums/{albumId}
  name: "Liga Portugal 2024/25"
  publisher, season, totalStickers: 538
  status: "published" | "draft"
  sections: [ { id: "SLB", name: "SL Benfica", color: "#e30613", order: 1, range: [100, 121] }, ... ]
  categories: [ { id: "top", name: "Top Players & Estrelas" }, { id: "emblem", ... }, { id: "coach", ... } ]
  stickers: [                                   // ~538 × ~80 B ≈ 45 KB, bem abaixo do limite de 1 MiB
    { n: "104", name: "António Silva", pos: "DC", section: "SLB", type: "player", rarity: 0 },
    { n: "114", name: "Ángel Di María", pos: "EXT", section: "SLB", type: "special", rarity: 2 },
    ...
  ]
  version: 3, updatedAt
```

→ **1 leitura** carrega o catálogo inteiro e fica em cache.

**Cadernetas personalizáveis (decisão do Hugo):** nenhuma caderneta é fixa no código. Tudo o que define uma caderneta (secções/clubes, categorias especiais, numeração, raridades, cores) vive neste documento, e há um **editor de cadernetas** na app:

- criar caderneta (nome, época, editora, nº total);
- definir secções (clubes ou grupos, com sigla, cor e intervalo de números) e categorias especiais;
- adicionar cromos um a um, ou **colar/importar CSV** (`numero;nome;posicao;secao;tipo;raridade`);
- guardar como rascunho (`draft`) e publicar (`published`); arquivar cadernetas antigas;
- duplicar uma caderneta existente como base para a época seguinte.
  Para cadernetas muito grandes (mais de ~8 000 cromos) o array divide-se em `albums/{id}/chunks/{n}`, mas isso não será preciso nos casos normais.
  _`n` é string para suportar numerações como "PT1" ou "00"._

### 4.2 Dados do utilizador (privados)

```
users/{uid}
  displayName, avatar (URL Google ou id de avatar), handle
  createdAt, level, tradesCompleted
  location?: { geohash5, label }          // opcional, aproximado (~5 km) por privacidade
  tradingEnabled: bool

users/{uid}/collections/{albumId}
  counts: { "104": 3, "114": 5, "101": 1, ... }   // quantidade total; 0 ou ausente = em falta
  status: "active" | "closed"
  startedAt, updatedAt
  forTrade?: ["104", ...]                          // marcados manualmente para troca (opcional)

users/{uid}/collections/{albumId}/packs/{packId}   // histórico de saquetas (permite "desfazer")
  numbers: ["112","204","45","330","502"], new, dup, special, createdAt (hora do telemóvel)
```

- **Colado** = `count ≥ 1`; **repetidos** = `count − 1`; **em falta** = número sem contagem.
- Estatísticas (por clube, especiais, %) calculadas no cliente a partir de `catálogo + counts`.
- Guardar uma saqueta = **1 escrita** (`increment` por número num único `update`) + 1 escrita opcional no histórico.

### 4.3 Trocas (fase 4)

```
tradeListings/{albumId}_{uid}                      // "anúncio" público, um por utilizador e caderneta
  uid, albumId, displayName, avatar, geohash5
  haves: ["104","114", ...]                        // repetidos
  needs: ["110","118", ...]                        // em falta
  tradesCompleted, updatedAt

trades/{tradeId}
  albumId
  fromUid, toUid, participants: [fromUid, toUid]
  give: ["114"], get: ["110"]                      // do ponto de vista de quem propõe
  status: "pending" | "accepted" | "rejected" | "cancelled" | "completed"
  appliedBy: { [uid]: true }                       // cada lado confirma que atualizou a sua caderneta
  createdAt, updatedAt
```

- **Anúncio**: é atualizado pelo cliente sempre que a coleção muda. Contém só listas de números e é a única coisa pública.
- **Matching**: query `tradeListings where albumId == X` (+ prefixo de geohash, se houver localização) com `limit(30)`. A compatibilidade (intersecção de haves/needs), a % e o equilíbrio por raridade são calculados no cliente.
- **Fluxo sem Cloud Functions**:
  1. A propõe → cria `trades` com `pending`.
  2. B aceita → `accepted` (as regras só deixam o destinatário fazer esta transição).
  3. A troca física acontece (em mão ou por correio). Cada lado carrega em "Recebi" → numa **transação** atualiza a **sua própria** coleção e marca `appliedBy.{uid}`. Quando ambos confirmam → `completed`.
  4. Ninguém escreve na coleção de outro utilizador, por isso a segurança fica simples.
- **Contador "trocas concluídas" / ranking**: sem servidor não é 100% inviolável. Proposta: calcular com uma query de agregação `count()` sobre `trades` concluídos (barata) em vez de confiar num campo editável.

### 4.4 Acesso fechado e regras de segurança

**App fechada (decisão do Hugo):** sem login não se vê nada, e não basta criar conta para entrar:

```
config/access
  allowedEmails: ["hugo@…", "amigo@…"]     // lista de convidados, gerida pelo admin na app
  admins: ["<uid do Hugo>"]
```

- O registo público fica desativado na prática: qualquer pessoa pode autenticar-se com Google, mas as regras só deixam ler/escrever dados se `request.auth.token.email` estiver em `allowedEmails` (e `email_verified == true`). Quem não está na lista vê um ecrã "Acesso reservado, pede convite".
- Ecrã de admin para adicionar/remover emails convidados.
- Nota: o Hosting serve sempre os ficheiros da app publicamente (é só a "casca"). Os dados ficam protegidos no Firestore, onde está a proteção real.

**Regras por coleção:**

- `config/access`: leitura e escrita só por admins (as regras consultam-no com `get()`, que não depende da permissão de leitura do cliente, por isso a lista de emails nunca fica exposta).
- `albums`: leitura para convidados; escrita (editor de cadernetas) só para admins.
- `users/{uid}/**`: leitura e escrita só pelo próprio.
- `tradeListings`: leitura só para convidados; escrita só se `uid == request.auth.uid`; validação de tipos e tamanho das listas.
- `trades`: leitura só por `participants`; criação só com `fromUid == auth.uid`; transições de estado validadas campo a campo.
- Testes automáticos das regras no emulador (fase 0).

### 4.5 Estimativa de consumo (Spark)

Sessão típica: perfil (1) + catálogo (1, normalmente em cache) + coleção (1) + listener de propostas (~3) + matching (≤30) ≈ **35 leituras**. Dá folga para **~1 400 sessões/dia** com trocas, ou muito mais sem trocas. Uma saqueta = 1–2 escritas. Armazenamento: ~5 KB por coleção, ou seja, milhares de utilizadores dentro de 1 GiB.

---

## 5. Fases e milestones

Estimativas em dias de trabalho efetivo.

### Fase 0: Fundações (≈2 dias)

- Repositório **privado** no GitHub, Vite + React + TS + Tailwind, ESLint/Prettier.
- Tokens do design system (cores, tipos, raios), fontes, ícones; layout base com cabeçalho e barra inferior.
- Projetos Firebase `dev` e `prod` em **Spark**, `firebase.json`, emuladores, regras iniciais.
- GitHub Actions: CI + preview por PR + deploy para produção.
- **Milestone:** app "esqueleto" com as 4 secções navegáveis publicada em `futcards-xxxx.web.app`.

### Fase 1: Autenticação fechada + Editor de cadernetas + Caderneta (MVP núcleo, ≈7 dias)

- Login com Google e email/password; **acesso fechado por lista de convidados** + ecrã "pede convite"; criação do perfil.
- **Editor de cadernetas** (admin): criar/editar/duplicar/arquivar, secções, especiais, importar CSV, rascunho → publicado.
- Ecrã de admin de convidados.
- Escolher e iniciar caderneta.
- **Ecrã Caderneta** completo: pesquisa, chips de clube, filtros só repetidos / só em falta, grelha com estados, bottom sheet com − / +.
- Cache offline do Firestore.
- **Milestone:** consigo criar uma caderneta nova na app, registar a minha coleção à mão e vê-la por clube, no telemóvel. Quem não está convidado não entra.

### Fase 2: Registo rápido de saquetas (≈3 dias)

- Teclado numérico, validação contra o catálogo, classificação instantânea (Novo / Repetido / Raro).
- Guardar saqueta numa escrita, histórico com "desfazer última saqueta".
- Funciona offline (sincroniza ao voltar a ter rede).
- Ditado por voz (Web Speech API, pt-PT) como melhoria progressiva: o botão só aparece se o browser suportar.
- **Milestone:** abrir 10 saquetas físicas e registá-las em menos de 1 minuto.

### Fase 3: Dashboard e múltiplas cadernetas (≈3 dias)

- Lista de cadernetas do utilizador (ativa / fechada), "+ nova caderneta".
- Progresso global, em falta, repetidos, top repetidos, progresso por clube, especiais e foil.
- **Exportar lista** (texto formatado → copiar ou Web Share API para WhatsApp/Telegram). _É a forma de troca mais útil e não precisa de comunidade._
- **Milestone:** o Dashboard dos wireframes funcional com dados reais.

### Fase 4: Mercado de trocas entre convidados (≈6 dias)

- Perfil visível aos outros convidados (opt-in) e anúncio de trocas sincronizado.
- Sugestões de "troca perfeita" (compatibilidade + equilíbrio por raridade), localização aproximada opcional.
- Propor / aceitar / recusar / cancelar / confirmar receção; listener em tempo real de propostas.
- Regras de segurança das trocas + testes no emulador.
- **Milestone:** dois utilizadores reais completam uma troca de ponta a ponta.

### Fase 5: Polimento (≈3 dias)

- PWA instalável (ícone, splash), animações e micro-interações do design system.
- Acessibilidade (contraste, tamanhos de toque), modo desktop (layout de várias colunas, como pede o DESIGN.md).
- App Check, monitorização de quotas, página de privacidade (RGPD: localização e perfil público são opt-in, com eliminação de conta).
- Opcional: QR próprio para partilhar perfil ou lista; gamificação (nível "PRO", conquistas).

**Total estimado: ~24 dias de trabalho.** O MVP útil (fases 0–2) fica em ~12 dias.

---

## 6. Decisões em aberto para o Hugo

1. ✅ **Catálogo:** personalizável, com editor de cadernetas na app para cadernetas futuras.
2. ✅ **Acesso:** app fechada, só com login (lista de convidados).
3. **Localização ("a 1,2 km de ti"):** manter (opt-in, aproximada) ou cortar?
4. **Login:** Google + email/password chega?
5. **Nome e marca:** "FutCards" fica? Confirmar que não usamos emblemas nem fotos oficiais.

## 7. Próximos passos (só com o teu OK)

- Criar o repositório privado no GitHub.
- Criar os projetos Firebase (Spark) `dev` e `prod`. Isto tens de fazer tu na consola com a tua conta Google, ou dar-me acesso via CLI.
- Arrancar a Fase 0.
