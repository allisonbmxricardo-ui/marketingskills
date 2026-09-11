# Livro 3D — animação de scroll

Animação de um livro em 3D controlada pela rolagem da página: o livro chega
fechado, abre, mostra uma seção, gira para a vertical com outra seção, volta
para a horizontal com a terceira, fecha e desaparece.

Feito para um site WordPress + Elementor, mas o arquivo é HTML/CSS/JS puro e
funciona em qualquer página.

- **Sem dependências.** Nenhuma biblioteca, nenhum plugin, nenhum vídeo.
- **Um arquivo.** `embed-elementor.html` traz marcação, estilo e script.
- **Degrada com elegância.** Sem JavaScript, ou com "reduzir movimento"
  ligado no sistema, o mesmo conteúdo aparece empilhado e legível.

## Instalar no Elementor

1. Crie uma **Container** nova, largura do conteúdo `Full Width`, padding `0`.
2. Solte um widget **HTML** dentro dela.
3. Cole o conteúdo de `embed-elementor.html` inteiro.
4. Em **Avançado → Overflow**, deixe `Default`. Com `hidden`, o `position:
   sticky` para de funcionar e o livro fica parado — é a causa número um de
   "não funcionou".
5. Publique e teste na página publicada. Dentro do editor do Elementor o
   `sticky` se comporta de outro jeito.

## O que costuma quebrar

| Sintoma | Causa | Correção |
|---|---|---|
| O livro não se move | Algum ancestral com `overflow: hidden` | Overflow `Default` no container, no tema e em plugins de animação |
| O livro gruda dentro de uma caixa pequena | Algum ancestral com `transform` | Não usar Efeitos de Movimento do Elementor na seção pai |
| A animação "pula" | Efeito Sticky nativo do Elementor na mesma seção | Desligar o sticky do Elementor |
| Páginas fora do lugar | Tema sem `box-sizing: border-box` | Não remover a primeira regra do bloco, que já faz esse reset |

## Onde mexer

| Para mudar | Procure por | Observação |
|---|---|---|
| Textos | a palavra `EDITE` | Capa e as três seções são HTML comum |
| Cores | bloco `#lv3d` | Nove variáveis no topo do estilo |
| Tamanho do livro | `--lv-ph` | A largura sai dela. O limite em `vh` é o que faz o giro vertical caber na tela |
| Ritmo | `ATOS` | Faixas de 0 a 1. Mais distância entre os números = trecho mais lento |
| Altura da rolagem | `520vh` | Abaixo de 400vh os atos se atropelam |
| Fontes | `--lv-serif` | Apague a linha do Google Fonts se o tema já carregar as suas |

## Como funciona

A posição da rolagem vira um número entre 0 e 1, e cada ato ocupa uma faixa
desse número (constante `ATOS`). Dois detalhes de geometria fazem o resto:

**A capa e a página esquerda são a mesma folha**, uma de cada lado. Abrir o
livro é uma rotação só, com a dobradiça na lombada:

```css
.lv3d__leaf { transform-origin: left center; }  /* a dobradiça */
.lv3d__face { backface-visibility: hidden; }    /* some a face de trás */
```

**Na seção vertical o livro gira −90° e o conteúdo gira +90° por dentro.** A
soma dá zero, então o texto fica de pé enquanto o papel deita. A caixa nasce
com largura e altura trocadas para caber depois do giro:

```css
.lv3d__layer--v {
  width:  var(--lv-ph);              /* medidas trocadas de propósito */
  height: calc(var(--lv-pw) * 2);
  transform: translate(-50%, -50%) rotate(90deg);
}
```

## Telas pequenas

Abaixo de 720px o livro continua girando, mas os parágrafos internos somem e
ficam só título e número. Texto corrido dentro de um livro de 300px não se lê.

## Conteúdo de exemplo

Os números nas páginas são ilustrativos e estão marcados como tais dentro da
própria animação. Troque pelos resultados que puder comprovar antes de publicar.
