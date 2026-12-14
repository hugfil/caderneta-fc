# FutCards: design refinado (mobile)

_v1, 13 de dezembro de 2026. Acompanha `futcards-mockups.html` (abrir no browser; no telemóvel os ecrãs ocupam a largura toda). Os ficheiros originais do Stitch e o plano não foram alterados._

## 1. O que mudou nos 4 ecrãs existentes

| Ecrã                   | Problema no wireframe                                                                                                           | Proposta                                                                                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cabeçalho (todos)**  | Logótipo + caderneta + selo "Colecionador PRO" + avatar em 390 px: apertado e o texto parte-se                                  | Só o **seletor de caderneta** (pílula "Liga 26/27 ▾") e o **estado de sincronização**. O perfil passa a 5.º separador da barra inferior. O selo PRO sai (não tem regras)                                                                      |
| **Dashboard → Início** | Títulos de 2 linhas sobrepostos a números ("COLEÇÃO OFICIAL" por cima de "398"), muita repetição com Trocas, página muito longa | Anel de progresso + "398 / 538". 3 contadores tocáveis (Em falta, Repetidos, Especiais) que abrem a caderneta filtrada. Botão "Registar saqueta" à mão do polegar. "Top trocas" sai (vive em Trocas). Entra **Últimas saquetas com Desfazer** |
| **Caderneta**          | Círculos de 4 por linha com nomes cortados ("A. T…"), estado só pela cor, chips de clube enormes                                | **Grelha de 5 colunas** (um clube de 22 cromos cabe num ecrã). Estado pela forma: tracejado = falta, risca = tenho, pastilha ciano = repetidos, moldura dourada = especial. Segmento Todos/Faltam/Repetidos. Chips compactos com "19/22"      |
| **Detalhe do cromo**   | "Marcar para troca" como botão grande, sem forma de passar ao seguinte                                                          | Botões − / + de 48 px, interruptor "Disponível para troca" (ligado por omissão para repetidos), setas anterior/seguinte                                                                                                                       |
| **Registo rápido**     | Cartão de introdução ocupa 1/4 do ecrã; teclado empurrado para cima; Scanner QR sem caso de uso                                 | **Modo foco** sem barra inferior. Saqueta em "fichas" compactas. **Pré-visualização** do cromo enquanto se escreve. Erros inline. Toast "Saqueta guardada · Desfazer". QR retirado; voz só se o browser suportar                              |
| **Trocas**             | Ecrã muito longo, ranking e "a 1,2 km" pouco úteis num grupo fechado                                                            | 3 separadores: **Sugestões / Propostas / A minha lista**. "Recebes / Dás" lado a lado nas cores da caderneta. Distância passa a opt-in no Perfil. Novo passo "Recebi os cromos" (fluxo do plano §4.3)                                         |

## 2. Lacunas encontradas (ecrãs e estados em falta)

**Ecrãs novos desenhados** (no HTML):

1. **Login**: Google + email/palavra-passe, "acesso só por convite".
2. **Acesso reservado**: mostra a conta usada, copiar email, pedir convite, trocar de conta.
3. **Primeira utilização**: escolher caderneta entre as publicadas.
4. **Perfil**: cadernetas (ativa, em curso, completa), privacidade das trocas, entrada para admin, exportar dados, sair, eliminar conta.
5. **Trocas: Propostas** (responder, confirmar receção, enviadas) e **A minha lista** (pré-visualizar o texto antes de partilhar).
6. **Editor: lista de cadernetas** (publicada / rascunho / arquivada, duplicar como nova época).
7. **Editor: secções** (reordenar, cor, intervalo, avisos antes de publicar).
8. **Importar CSV** (validação no browser, só as linhas com problemas, importar as válidas).
9. **Convidados** (convidar, estado "ainda não entrou", remover com confirmação).

**Estados desenhados:** a carregar (esqueleto), offline com alterações pendentes, vazios (sem repetidos, ninguém para trocar, sem resultados), erros (rede, acesso revogado, **quota diária do Spark esgotada**, catálogo atualizado pelo admin), confirmação destrutiva, número inválido / duplicado no registo, conquista (clube completo).

**Ainda por desenhar** (menos críticos, ficam para a fase em que forem implementados):

- Editor: separadores Info, Cromos (lista editável com pesquisa) e Especiais; diálogo "publicar com avisos".
- Proposta de troca manual (escolher cromos de cada lado) e detalhe de outro convidado.
- Histórico completo de saquetas.
- Pesquisa global aberta (com teclado).
- Layout tablet/desktop (2 colunas: grelha + detalhe fixo).
- Instalar como app (PWA) e ecrã de recuperação de palavra-passe.

## 3. Sistema de design (leve)

**Princípios:** uma cor de ação; cor com significado fixo; estado nunca só pela cor; toque mínimo 44 px; ações frequentes no terço inferior; Desfazer em vez de confirmar.

### Cores (12 tokens, substituem os ~45 do Stitch)

| Token                | Valor                             | Uso                                                    |
| -------------------- | --------------------------------- | ------------------------------------------------------ |
| `bg`                 | `#0B0F19`                         | Fundo                                                  |
| `s1` / `s2` / `s3`   | `#121826` / `#1A2233` / `#263043` | Cartões / sheets, inputs, teclas / ativo               |
| `line`               | `rgba(255,255,255,.08)`           | Contornos                                              |
| `tx` / `tx2` / `tx3` | `#F1F5F9` / `#94A3B8` / `#64748B` | Texto principal / secundário / terciário               |
| `pri`                | `#00F59B` (texto em `#03140C`)    | **Ação, tenho, progresso.** Só um botão verde por ecrã |
| `cyan`               | `#22D3EE`                         | **Repetidos** e só isso                                |
| `gold`               | `#FBBF24`                         | **Especiais** e conquistas                             |
| `red` / `amber`      | `#F87171` / `#FB923C`             | Erro / aviso, offline, pendente                        |

Contraste: `tx2` sobre `s1` ≈ 6.6:1, `pri` sobre `bg` ≈ 13:1, texto `#03140C` sobre `pri` ≈ 13:1 (todos acima de AA).

### Tipografia

- **Barlow Condensed** 600/700: títulos em maiúsculas, números de cromos, percentagens.
- **Plus Jakarta Sans** 400/600/700: todo o resto.
- Escala: 44 / 32 / 26 / 20 (títulos), 15 (botões), 14 (corpo), 12 (secundário), 11 (rótulos em maiúsculas). Nunca abaixo de 11 px.
- Títulos com no máximo 1 linha no telemóvel (o Stitch partia-os em 2 e sobrepunha).

### Forma e espaço

- Raios: 8 (pequenos), 12 (botões, inputs), 16 (cartões), 24 (sheets). Pílulas para chips e badges.
- Margem lateral 16 px, grelha de 8 px. Botões 48 px de altura, teclas do registo 56 px.
- Barra inferior de 84 px (inclui área segura do iPhone) com botão central "+" de 56 px.

### Componentes-chave

`Tile` (cromo: tenho / falta / repetido / especial / pendente), `ProgressRing`, `Bar`, `Stat`, `Chip`, `Segmented`, `ListRow`, `Sheet`, `Toast` com Desfazer, `Banner` (info / aviso / erro / ok), `EmptyState`, `Keypad`, `Skeleton`, `Toggle`.

### Leveza e desempenho

- **Ícones em SVG inline** (sprite de ~3 KB) em vez da fonte Material Symbols (o Stitch carrega a fonte variável completa, centenas de KB). Na app: `lucide-react` com tree-shaking.
- **Sem `backdrop-filter: blur`** nem sombras de brilho em todo o lado (pesam em Android de gama baixa). Um único gradiente de "holofote" no topo e um brilho só no botão principal.
- Fontes: 2 famílias, 5 pesos, subconjunto latin, `display=swap`. Na app: auto-alojar com `@fontsource` para funcionar offline.
- Animações curtas (150–250 ms), só `transform`/`opacity`, desligadas com `prefers-reduced-motion`.
- Objetivo de peso da app: < 200 KB JS + CSS comprimidos no primeiro carregamento.

### Tailwind (excerto para a Fase 0)

```js
// tailwind.config.js
theme: { extend: {
  colors: { bg:'#0B0F19', s1:'#121826', s2:'#1A2233', s3:'#263043',
    tx:{DEFAULT:'#F1F5F9',2:'#94A3B8',3:'#64748B'},
    pri:{DEFAULT:'#00F59B',on:'#03140C'}, cyan:'#22D3EE', gold:'#FBBF24', red:'#F87171', amber:'#FB923C' },
  fontFamily: { d:['"Barlow Condensed"','sans-serif'], b:['"Plus Jakarta Sans"','system-ui','sans-serif'] },
  borderRadius: { sm:'8px', DEFAULT:'12px', lg:'16px', xl:'24px' },
}}
```

## 4. Decisões (aceites pelo Hugo a 13/12/2026)

1. **Perfil como 5.º separador** da barra inferior, em vez do avatar no topo.
2. **Scanner QR retirado.**
3. **Ranking e nível PRO** substituídos por conquistas simples (clube ou caderneta completa).
4. **Distância nas trocas cortada no MVP.** O interruptor "Partilhar a minha zona" no Perfil sai.

## 5. Tema claro (dezembro de 2026)

O escuro continua a ser o tema por omissão. Em Perfil > Aspeto há "Escuro · Claro · Sistema"; a escolha fica só no aparelho (`localStorage`, chave `cfc:theme`) e o `index.html` aplica-a antes de o React arrancar.

- Os tokens vivem em `src/index.css`: valores escuros no `@theme` e valores claros em `:root[data-theme='light']`. Não usar cores fixas nos componentes; se faltar uma, criar um token com os dois valores.
- No claro a cor de ação é `#047A4F` com texto branco (5,4:1), porque o neon `#00F59B` em branco dá 1,4:1. O significado não muda: verde = ação, tenho, progresso.
- Tokens de apoio: `on-cyan`, `on-gold` (texto sobre pastilhas), `miss` (tracejado dos cromos em falta, ≥ 3:1), `pri2`/`gold2` (gradientes), `glow`, `scrim`, `code` e os do toast.
- Dourado só para especiais e conquistas: um clube completo mostra-se em verde com ✓, e o selo Admin é neutro.
