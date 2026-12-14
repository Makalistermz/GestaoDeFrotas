# Guia de Estilo — Identidade Visual PMSMJ

Sistema de design compartilhado pelos portais da **Prefeitura Municipal de Santa Maria de Jetibá — ES**
(Carta de Serviços, Processo Seletivo Simplificado e futuros). Use este documento como referência para
manter o mesmo visual em novos projetos.

> **Princípio central:** todas as cores e fontes vêm de **variáveis CSS** (`--cs-*`), configuráveis em tempo
> de execução (tela de Aparência). Tons escurecidos/clareados são **derivados** por `color-mix()`, nunca
> escritos à mão. Isso garante que trocar a cor primária re-tematiza o sistema inteiro — painel e portal.

---

## 1. Paleta de cores

### Cores-base (paleta oficial)

| Papel                | Variável          | Hex padrão | RGB           | Uso                                              |
|---                   |---                |---         |---            |---                                               |
| Primária (navy)      | `--cs-primaria`   | `#26547C`  | 38, 84, 124   | Cabeçalhos, botões principais, títulos, links    |
| Secundária           | `--cs-secundaria` | `#1D3F5E`  | 29, 63, 94    | Fundos escuros, gradientes                       |
| Destaque (rosa)      | `--cs-destaque`   | `#EF476F`  | 239, 71, 111  | Ações de chamariz (Buscar, Enviar), ênfases      |
| Sucesso (verde)      | `--cs-sucesso`    | `#06D6A0`  | 6, 214, 160   | Confirmações, badges positivos, ícones do rodapé |
| Alerta (amarelo)     | `--cs-alerta`     | `#FFD166`  | 255, 209, 102 | Avisos, item ativo na navegação, destaques       |
| Texto                | `--cs-texto`      | `#2D2D2F`  | 45, 45, 47    | Corpo de texto                                   |
| Fundo                | `--cs-fundo`      | `#F5F7FA`  | 245, 247, 250 | Fundo geral das páginas                          |

Paleta compacta: **`#26547C` · `#1D3F5E` · `#EF476F` · `#06D6A0` · `#FFD166`** (+ neutros `#2D2D2F` / `#F5F7FA` / `#FCFCFC`).

### Tons derivados (não escrever à mão)

A partir da primária, o painel deriva uma escala completa com `color-mix()`:

```css
:root {
    --c1:     var(--cs-primaria);
    --c1-dk:  color-mix(in srgb, var(--cs-primaria) 75%, black);   /* escuro   */
    --c1-dkk: color-mix(in srgb, var(--cs-primaria) 50%, black);   /* + escuro */
    --c1-lt:  color-mix(in srgb, var(--cs-primaria) 75%, white);   /* claro    */
    --c1-ltt: color-mix(in srgb, var(--cs-primaria) 25%, white);   /* + claro  */
    --c1-xlt: color-mix(in srgb, var(--cs-primaria) 12.5%, white); /* fundo suave (linhas de tabela) */
}
```

O mesmo padrão vale para destaque (`--c2`), alerta (`--c3`) e sucesso (`--c4`): `-dk` a 75%/black, `-lt` a 25%/white.

### Paleta de seleção ("seleção admin")

Arquivo oficial: [paleta-cores-selecao-admin.pdf](paleta-cores-selecao-admin.pdf) (coolors). Na tela de Aparência,
cada cor tem um seletor com estas 5 cores-base e 15 tons de cada:

| Cor     | 0%        | +87,5% (mais claro) | −87,5% (mais escuro) |
|---      |---        |---                  |---                   |
| Navy    | `#26547C` | `#DEEAF5`           | `#050B10`            |
| Rosa    | `#EF476F` | `#FDE8ED`           | `#24030B`            |
| Amarelo | `#FFD166` | `#FFF9EC`           | `#2D1F00`            |
| Verde   | `#06D6A0` | `#DCFEF5`           | `#011B14`            |
| Neutro  | `#FCFCFC` | `#FFFFFF`           | `#202020`            |

Os tons do seletor são **opções de escolha** para os campos de cor. No CSS, os tons continuam derivados por
`color-mix()` a partir das cores gravadas; nunca copie um hex da tabela para uma folha de estilos.
A paleta pronta *Seleção admin* usa texto `#202020` e fundo `#FCFCFC`. Com fundo `#FCFCFC`, os cartões brancos
se destacam só pela sombra.

### Cores de status (pills / badges)

| Status               | Fundo               | Texto     |
|---                   |---                  |---        |
| Aberto / Sucesso     | `#06D6A0` (verde)   | `#0a4035` |
| Em análise / Aviso   | `#FFD166` (amarelo) | `#5a3e00` |
| Andamento            | `#26547C` (navy)    | `#fff`    |
| Resultado / Erro     | `#EF476F` (rosa)    | `#fff`    |
| Encerrado / Rascunho | `#e2e8f0`           | `#475569` |

### Regra de ouro

Nunca escreva `#EF476F` num botão — use `background: var(--cs-destaque)` (ou a classe `.btn-cs-destaque`).
Cores fixas só em contextos que **não** devem seguir o tema: documentos para impressão (preto puro) e
o alto-contraste de acessibilidade.

---

## 2. Tipografia

### Famílias

Fonte configurável (principal + títulos), auto-hospedada em `assets/vendor/fonts/`:

| Fonte                   | Uso típico                                       | Pesos                   |
|---                      |---                                               |---                      |
| **Nunito**              | Padrão de títulos; peso 900 nos títulos de seção | 400/500/600/700/800/900 |
| **DM Sans**             | Padrão de corpo (visual PSS)                     | 300/400/500/600         |  
| Roboto, Poppins, Oswald | Alternativas selecionáveis                       | 300–700                 |

```css
:root {
    --cs-fonte-principal: 'Nunito', system-ui, sans-serif; /* corpo   */
    --cs-fonte-titulos:   'Nunito', system-ui, sans-serif; /* títulos */
}
body { font-family: var(--cs-fonte-principal); }
h1,h2,h3,h4,h5,h6 { font-family: var(--cs-fonte-titulos); }
```

### Escala (valores reais em uso)

| Elemento                  | Tamanho                | Peso    | Entrelinha              |
|---                        |---                     |---      |---                      |
| Nome do órgão (cabeçalho) | `1.1rem`               | 900     | 1.2                     |
| Título de seção (portal)  | `1.65rem`              | 900     | —                       |
| Título de página (admin)  | `1rem` (topbar) / `h4` | 700     | `-.01em` letter-spacing |
| Navegação (portal)        | `.855rem`              | 500     | —                       |
| Menu lateral (admin)      | `.845rem`              | 400     | —                       |
| Corpo / cards             | `.875–.9rem`           | 400     | 1.5                     |
| Rótulos de formulário     | `.82–.86rem`           | 500–600 | —                       |
| Labels/badges pequenas    | `.72–.73rem`           | 700     | `.02em`                 |
| Valor de estatística      | `2.2rem`               | 800     | fonte de títulos        |

**Barra institucional:** `.78rem`. **Rodapé:** `.84rem` (linha final `.78rem`).

### Tamanho-base ajustável

O `html { font-size }` é configurável (87,5% a 125%) e serve de base para o menu de acessibilidade do
cidadão (que multiplica essa base). Use `rem` para acompanhar; `em` para escalas relativas a um bloco.

---

## 3. Layout — Portal público

Estrutura vertical (padrão PSS):

```
┌─ Cabeçalho (navy, sombra) ─────────────────────┐
│  Barra institucional (navy escuro, .78rem)     │  ← localização + Acessibilidade + Área restrita (amarelo)
│  Faixa principal (logo 56px + nome 900)        │
└────────────────────────────────────────────────┘
   Sentinela de 1px  ← dispara a sombra do menu
┌─ Barra do menu (sticky, z-index 1035) ─────────┐
│  Filete institucional (5px, 4 cores)           │
│  Navegação (secundária, caixa alta, ativo amarelo)
├─ Hero (gradiente navy 135° + círculos radiais) ┤  ← título + busca
├─ Cards de categoria (avançam sobre o hero)     ┤
├─ Serviços em destaque / mais acessados         ┤
├─ Serviços por secretaria                       ┤
├─ Perguntas Frequentes (accordion)              ┤
└─ Rodapé (navy escuro, 3 colunas + faixa final) ┘
   Flutuantes: voltar ao topo · VLibras · cookies
```

- **Cabeçalho**: `background: var(--cs-primaria)`, sombra `0 4px 24px rgba(38,84,124,.25)`. A barra
  superior é a primária escurecida 25%.
- **Barra do menu**: fica **fora** do `<header>` — `position: sticky` só age dentro da caixa do pai,
  então dentro do cabeçalho o menu descolaria junto com ele. Uma sentinela de 1px acima dela, vigiada
  por `IntersectionObserver`, acende a sombra quando gruda (mais barato que ouvir `scroll`).
- **Filete institucional**: faixa de 5px com 4 segmentos iguais — alerta, sucesso, destaque e primária
  clara, nessa ordem. Oculto no alto contraste (é só cor: viraria uma faixa vazia).
- **Menu**: itens em `.78rem`, peso 700, `text-transform: uppercase` + `letter-spacing: .06em`
  (caixa alta pelo CSS, nunca no HTML — o leitor de tela deve receber o texto como foi escrito).
  Abaixo de 992px vira botão **Menu/Fechar** + painel empilhado, e a marca do item ativo passa da
  base para a lateral esquerda.
- **Voltar ao topo**: círculo de 44px fixo à direita, surge após 300px de rolagem.
- **Hero**: gradiente diagonal 135° em 3 paradas (primária escura → base → clara) + 2 círculos
  decorativos via `radial-gradient` (verde no topo/direita, rosa na base/esquerda). **Não** use
  `overflow:hidden` no hero — recorta dropdowns de busca.
- **Cards**: raio 14–16px, sombra suave `0 2px 10px rgba(0,0,0,.06)`, `translateY(-3px)` no hover.
- **Contêiner**: `max-width` do Bootstrap (`.container`), grade de 12 colunas.

---

## 4. Layout — Painel administrativo

```
┌──────────┬──────────────────────────────────────┐
│ Sidebar  │ Topbar (branca, fixa, 62px)          │
│ 262px    ├──────────────────────────────────────┤
│ gradiente│ #main (padding 28px, fundo frio)     │
│ navy,    │   cards, tabelas, formulários        │
│ colapsa  │                                      │
│ p/ 56px  │                                      │
└──────────┴──────────────────────────────────────┘
```

Variáveis de layout: `--sidebar-w: 262px`, `--topbar-h: 62px`, `--card-shadow: 0 2px 12px rgba(38,84,124,.10)`.

- **Sidebar**: `linear-gradient(175deg, var(--c1-dkk), var(--c1-dk), var(--c1))`, seções em caixa alta
  (`.62rem`), item ativo com borda-esquerda **verde** + fundo translúcido; hover com borda **amarela**.
- **Topbar**: branca, sombra sutil, título navy + avatar circular em gradiente com dropdown do usuário.
- **Cards**: raio 14px, cabeçalho branco com borda inferior. **Stat-cards**: card inteiro em gradiente
  (`.bg-smj-blue/green/gold/danger`) com círculos decorativos e valor 2.2rem.
- **Tabelas**: cabeçalho `var(--c1-xlt)` (primária 12,5%), células 10×14px, hover azulado nas linhas.
- **Formulários**: campos raio 8px, fundo `#FAFCFF`, foco com anel `rgba(primária,12%)`; switches
  marcados ficam **verdes**.
- **Modais**: header em gradiente navy (exclusão em gradiente rosa), sombra `0 12px 48px`.
- **Abas** (Config. sistema): `nav-tabs` com sublinhado navy na ativa, fundo tingido no hover.

Escopo: todas as regras do admin são prefixadas por `body[data-pagina]`, `#sidebar`, `#topbar`, `#main`
ou classes exclusivas (`.stat-card`, `.bg-smj-*`) — **nunca** vazam para o portal público.

---

## 5. Componentes-chave

### Botões (classes do tema)

| Classe             | Cor                           | Uso                                        |
|---                 |---                            |---                                         |
| `.btn-cs-primaria` | primária (gradiente no admin) | ação principal                             |
| `.btn-cs-destaque` | destaque rosa                 | chamariz (Buscar, Enviar, Acessar Serviço) |
| `.btn-cs-contorno` | contorno na primária          | ação secundária                            |

No admin, `.btn` = raio 8px, `.85rem`, peso 500; primária e destaque em **gradiente** (invertem no hover).

### Overlay de processamento (spec fixa)

Fundo preto 55% + blur 3px · card branco raio 14px com sombra suave · spinner 2.6rem ·
texto **"Processando..."** em navy negrito · fade-in/out ~180ms. Exibido automaticamente em toda
requisição AJAX (`CS.ajax`); desative com `{ silencioso: true }`.

### Etiquetas / pills

Categoria de serviço: pill arredondada (`.cs-etiqueta`), `.73rem`, peso 700, ícone Font Awesome +
cor própria da categoria. Badges de status seguem a tabela da seção 1.

### Cards de serviço (portal)

Raio 14px · etiquetas de categoria no topo · título navy · resumo · meta (secretaria • prazo •
acessos • "Atualizado em dd/mm/aaaa") · botão(ões) no rodapé (Ver carta / Acessar Serviço), que
empilham em telas pequenas.

---

## 6. Bibliotecas e stack visual

| Item         | Versão                               | Observação                                         |
|---           |---                                   |---                                                 |
| Bootstrap    | 5.3.x                                | grade, utilitários, componentes — auto-hospedado   |
| Font Awesome | 7.x (6.5 no PSS)                     | ícones — auto-hospedado                            |
| Fontes       | Google Fonts (woff2 latin/latin-ext) | auto-hospedadas em `assets/vendor/fonts/`          |
| TinyMCE      | 6                                    | editor de texto (respostas ricas) — auto-hospedado |

**Tudo local** (`assets/vendor/`) para funcionar em intranet e não depender de CDN. Exceções que
exigem internet: VLibras (acessibilidade em Libras) e reCAPTCHA v3 (quando ativado).

---

## 7. Efeitos e movimento

- Transições curtas e sutis: `.15s–.2s ease` em hover/foco.
- Elevação no hover de cards: `translateY(-3px)` + sombra mais forte.
- `cs-fade-in`: `opacity 0→1` + `translateY(6px)` em `.25s` na entrada de conteúdo.
- Contadores animados (estatísticas): contagem regressiva de 0 ao valor em ~0,9s com desaceleração.
- Círculos decorativos translúcidos (opacidade .06–.08) como camadas de `radial-gradient`.

---

## 8. Acessibilidade e identidade governamental

- Menu de acessibilidade: aumentar/diminuir fonte, tamanho padrão, **alto contraste** (preto/branco/amarelo),
  sublinhar links, ir ao conteúdo — persistidos no `localStorage`.
- **Alto contraste**: fundo preto, texto branco, links amarelos, imagens em escala de cinza — sobrepõe o tema.
- VLibras no canto inferior direito.
- Impressão sempre em **preto puro** com a logo em tons de cinza.
- Tom institucional sóbrio: navy + neutros, chamarizes pontuais em rosa/verde/amarelo.

---

## 9. Como reaproveitar em um novo projeto

1. Copie o bloco de variáveis `:root` (`--cs-*` + derivadas `--c1..--c4`) e a estrutura de `assets/vendor/`.
2. Ajuste apenas os **7 hex-base** (`--cs-primaria`, `--cs-destaque`, etc.) — todo o resto se re-tematiza.
3. Reutilize os partials de layout: cabeçalho/rodapé do portal e sidebar/topbar do admin desta base.
4. Mantenha a stack (Bootstrap 5.3 + Font Awesome + fontes locais) e as classes de botão/overlay.
5. Aplique cores e fontes **sempre por variável** — é o que preserva a identidade e permite a tela de Aparência.

---

**Prefeitura Municipal de Santa Maria de Jetibá — ES** · Guia de Estilo · baseado nos portais Carta de Serviços e PSS
