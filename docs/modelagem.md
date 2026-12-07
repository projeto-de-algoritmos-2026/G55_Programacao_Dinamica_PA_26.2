# Modelagem e algoritmos do EstudaPlan

Este documento detalha a modelagem do problema, a programação dinâmica, a reconstrução da solução, a heurística gulosa usada na comparação e a forma como a corretude foi verificada. Os valores dos exemplos foram gerados pelo próprio código em `backend/app/algoritmos/` e são conferidos pelos testes em `backend/tests/`.

## Sumário

1. [Problema](#1-problema)
2. [Programação dinâmica](#2-programação-dinâmica)
3. [Reconstrução e regra de empate](#3-reconstrução-e-regra-de-empate)
4. [Complexidade e limites](#4-complexidade-e-limites)
5. [Exemplo completo](#5-exemplo-completo)
6. [Heurística gulosa e por que ela falha](#6-heurística-gulosa-e-por-que-ela-falha)
7. [Força bruta e verificação da corretude](#7-força-bruta-e-verificação-da-corretude)

---

## 1. Problema

### Entrada

- `n` atividades, numeradas `1..n` na ordem em que aparecem na lista.
- Para cada atividade `i`: duração `dᵢ` (inteiro, `1 ≤ dᵢ ≤ 3000`, em minutos) e prioridade `pᵢ` (inteiro de 1 a 10), atribuída pelo próprio estudante.
- Tempo disponível `T` (inteiro, `0 ≤ T ≤ 3000`, em minutos).

Nome e disciplina não entram no cálculo; servem apenas para exibição.

### Saída

Um subconjunto `S ⊆ {1, …, n}` que

```
maximiza   Σ pᵢ  para i ∈ S
sujeito a  Σ dᵢ  para i ∈ S  ≤  T
```

Cada atividade aparece no máximo uma vez em `S` e é indivisível: não existe "meia atividade". Esse é exatamente o problema da **Mochila 0/1**:

| Mochila 0/1 | EstudaPlan |
|---|---|
| Item | Atividade de estudo |
| Peso `wᵢ` | Duração `dᵢ` em minutos |
| Valor `vᵢ` | Prioridade `pᵢ` (1 a 10) |
| Capacidade `W` | Tempo disponível `T` |

**Minutos inteiros.** O cálculo usa os minutos exatamente como informados, sem arredondar nem agrupar durações. A PD depende disso: as colunas da tabela são os valores inteiros de `0` a `T`.

### O que a modelagem deixa de fora

- A prioridade é uma nota do usuário. A soma das prioridades **não é uma previsão de aprendizado**.
- O algoritmo escolhe **quais** atividades fazer, não **em que ordem** estudá-las.
- Horários fixos, conflitos de agenda, pré-requisitos, cotas por disciplina e múltiplas restrições não fazem parte do modelo. Qualquer uma delas mudaria o problema (por exemplo, cotas por disciplina levariam a uma mochila com várias restrições).

---

## 2. Programação dinâmica

### Estado

`OPT[i][t]` é a maior soma de prioridades possível usando **apenas as atividades `1..i`** com **no máximo `t` minutos**, para `0 ≤ i ≤ n` e `0 ≤ t ≤ T`.

### Casos base

- `OPT[0][t] = 0` para todo `t`: sem atividades, não há o que somar.
- `OPT[i][0] = 0` para todo `i`. Não precisa de código próprio: como `dᵢ ≥ 1`, nenhuma atividade cabe em 0 minutos e a recorrência já produz 0.

### Recorrência

Para `i ≥ 1` e `0 ≤ t ≤ T`:

```
OPT[i][t] = OPT[i-1][t]                                   se dᵢ > t
OPT[i][t] = max( OPT[i-1][t],  pᵢ + OPT[i-1][t - dᵢ] )    se dᵢ ≤ t
```

A resposta é `OPT[n][T]`.

### Por que a recorrência está correta

A prova é por indução em `i`. Para `i = 0`, a afirmação vale pelo caso base. Suponha que a linha `i-1` esteja correta e considere uma solução ótima `S` para as atividades `1..i` em `t` minutos. Há dois casos:

- **A atividade `i` não está em `S`.** Então `S` usa só as atividades `1..i-1` em `t` minutos, e seu valor é no máximo `OPT[i-1][t]`. Esse valor é atingível sem a atividade `i`.
- **A atividade `i` está em `S`.** Então `dᵢ ≤ t`, e `S \ {i}` usa só as atividades `1..i-1` em `t - dᵢ` minutos. Seu valor é no máximo `OPT[i-1][t - dᵢ]`, logo o de `S` é no máximo `pᵢ + OPT[i-1][t - dᵢ]`. Esse valor também é atingível: basta acrescentar `i` a uma solução ótima de `(i-1, t - dᵢ)`, que cabe porque sobram exatamente `dᵢ` minutos.

Uma solução ótima cai em um dos dois casos, e a recorrência testa os dois e fica com o maior. Quando `dᵢ > t`, só o primeiro é possível.

### Por que cada atividade entra no máximo uma vez

Os **dois** ramos da recorrência olham para a linha `i-1`. Assim, ao incluir `i`, o restante da solução vem de um subproblema em que `i` não está disponível. Se o ramo "incluir" lesse `OPT[i][t - dᵢ]`, a atividade `i` poderia ser usada de novo, e o algoritmo resolveria a **mochila ilimitada**, outro problema. Esse erro é detectado pelos testes (seção 7).

### Ordem de preenchimento

Linha por linha, `i = 1..n`; dentro de cada linha, `t = 0..T`. A linha `i` só depende da linha `i-1`, que já está completa quando a linha `i` começa.

### Pseudocódigo

```
função construir_tabela(d[1..n], p[1..n], T):
    OPT ← matriz (n+1) × (T+1) preenchida com 0
    para i de 1 até n:
        para t de 0 até T:
            OPT[i][t] ← OPT[i-1][t]
            se d[i] ≤ t e p[i] + OPT[i-1][t - d[i]] > OPT[i][t]:
                OPT[i][t] ← p[i] + OPT[i-1][t - d[i]]
    retorna OPT
```

No código, essa função é `construir_tabela` em `backend/app/algoritmos/mochila_pd.py`. Ela recebe listas de inteiros e não depende da API.

---

## 3. Reconstrução e regra de empate

A tabela dá o **valor** ótimo. Para saber **quais** atividades formam esse valor, a reconstrução começa em `(n, T)` e sobe uma linha por passo:

- Se `OPT[i][t] == OPT[i-1][t]`, a atividade `i` é **descartada** e `t` não muda.
- Caso contrário, o valor só pode ter vindo do ramo "incluir": a atividade `i` **entra**, e `t` diminui em `dᵢ`.

```
função reconstruir(OPT, d[1..n], T):
    S ← lista vazia; t ← T
    para i de n até 1 (decrescente):
        se OPT[i][t] ≠ OPT[i-1][t]:
            adiciona i em S
            t ← t - d[i]
    retorna S em ordem crescente de i
```

Cada passo vai de `i` para `i-1`, então cada atividade é examinada uma única vez e não pode ser escolhida duas vezes. O tempo `t` nunca fica negativo: quando `OPT[i][t] ≠ OPT[i-1][t]`, o ramo "incluir" foi o maior, e ele só existe se `dᵢ ≤ t`.

### Regra de empate

Os valores da tabela são os mesmos com qualquer critério de comparação no preenchimento; o empate é decidido **na reconstrução**. Quando `OPT[i][t] == OPT[i-1][t]`, a atividade `i` é descartada, **mesmo que incluí-la também levasse a uma solução ótima**.

Como a reconstrução percorre a lista do fim para o começo e descarta sempre que pode, as atividades do fim da lista ficam de fora sempre que isso não piora o resultado. Na prática, quando há mais de uma solução ótima, ficam as que aparecem **antes**. A regra não tenta minimizar o tempo usado; ela garante que a mesma entrada produza sempre a mesma saída.

O desafio **Duas atividades iguais** mostra a regra com duas atividades idênticas e `T = 5`:

| i | id | Atividade | d | p |
|:-:|---|---|:-:|:-:|
| 1 | `e1` | Ler resumo de Grafos | 5 | 5 |
| 2 | `e2` | Ler resumo de Programação Dinâmica | 5 | 5 |

| i \ t | 0 | 1 | 2 | 3 | 4 | 5 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| 0 | 0 | 0 | 0 | 0 | 0 | **0** |
| 1 `e1` | 0 | 0 | 0 | 0 | 0 | **5** |
| 2 `e2` | 0 | 0 | 0 | 0 | 0 | **5** |

No primeiro passo, em `(2, 5)`, sem `e2` vale `OPT[1][5] = 5` e com `e2` vale `5 + OPT[1][0] = 5`. É um empate, então `e2` é descartada. No passo seguinte, em `(1, 5)`, `5 ≠ 0` e `e1` entra. Invertendo a ordem da lista, a escolhida passa a ser `e2`.

---

## 4. Complexidade e limites

| Etapa | Tempo | Espaço |
|---|---|---|
| Preenchimento da tabela | `Θ(n·T)` | `Θ(n·T)` |
| Reconstrução | `O(n)` | `O(n)` |
| Guloso | `O(n log n)` | `O(n)` |
| Força bruta (só nos testes) | `O(2ⁿ · n)` | `O(n)` |

A tabela inteira fica em memória porque é usada na reconstrução e na visualização didática. Existe uma versão com um único vetor (`O(T)` de espaço), mas ela perde a informação necessária para reconstruir a solução diretamente e não foi implementada.

### Por que `Θ(n·T)` é pseudopolinomial

O tempo cresce com o **valor** de `T`, não com o **tamanho** da entrada. Escrever `T` ocupa cerca de `log₂ T` bits, então `T` é exponencial no número de bits: acrescentar um dígito a `T` multiplica o trabalho por 10, embora a entrada tenha crescido só um caractere. Por isso, a PD não é um algoritmo polinomial para a Mochila 0/1 em geral, que é NP-difícil.

Ela é eficiente quando `T` é limitado por um polinômio em `n`. É o caso aqui: o tempo de estudo de uma pessoa é pequeno, e a aplicação limita `T` a 3000 minutos (50 horas).

### Limites adotados

| Situação | Limite | Tamanho da tabela |
|---|---|---|
| Cálculo normal (`POST /api/resolver`) | `n ≤ 100` e `T ≤ 3000` | até 101 × 3001 ≈ 303 mil células |
| Tabela didática (`POST /api/tabela`) | `n ≤ 8` e `T ≤ 30` | até 9 × 31 = 279 células |
| Força bruta (testes) | `n ≤ 15` | até 2¹⁵ = 32.768 subconjuntos |

Os limites ficam num único lugar, `backend/app/limites.py`, espelhado em `frontend/src/limites.ts`. Atividades com `dᵢ > T` são aceitas e ficam entre as descartadas.

---

## 5. Exemplo completo

É o desafio **Quando o atalho falha**, o contraexemplo do guloso. As durações são curtas de propósito, para a tabela caber na tela. **`T = 10` minutos.**

| i | id | Atividade | Disciplina | d (min) | p | p/d |
|:-:|---|---|---|:-:|:-:|:-:|
| 1 | `a1` | Revisar mapa mental de Grafos | Projeto de Algoritmos | 6 | 7 | 1,17 |
| 2 | `a2` | Resolver 1 exercício de PD | Projeto de Algoritmos | 5 | 5 | 1,00 |
| 3 | `a3` | Resolver 1 exercício de integral | Cálculo 2 | 5 | 5 | 1,00 |
| 4 | `a4` | Revisar 10 flashcards | Inglês | 2 | 1 | 0,50 |

### Tabela `OPT[i][t]`

| i \ t | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| 0 (nenhuma) | **0** | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1 `a1` (6, 7) | **0** | 0 | 0 | 0 | 0 | 0 | 7 | 7 | 7 | 7 | 7 |
| 2 `a2` (5, 5) | 0 | 0 | 0 | 0 | 0 | **5** | 7 | 7 | 7 | 7 | 7 |
| 3 `a3` (5, 5) | 0 | 0 | 0 | 0 | 0 | 5 | 7 | 7 | 7 | 7 | **10** |
| 4 `a4` (2, 1) | 0 | 0 | 1 | 1 | 1 | 5 | 7 | 7 | 8 | 8 | **10** |

As células em negrito formam o caminho da reconstrução. Alguns valores para conferir a recorrência:

- `OPT[3][10] = max(OPT[2][10], 5 + OPT[2][5]) = max(7, 5 + 5) = 10`: incluir `a3` junto com `a2` supera ficar só com `a1`.
- `OPT[4][8] = max(OPT[3][8], 1 + OPT[3][6]) = max(7, 1 + 7) = 8`: com 8 minutos, `a1` e `a4` cabem juntas.
- `OPT[4][10] = max(OPT[3][10], 1 + OPT[3][8]) = max(10, 1 + 7) = 10`: `a4` não melhora o ótimo.

### Reconstrução

| Passo | Posição | Sem `i`: `OPT[i-1][t]` | Com `i`: `pᵢ + OPT[i-1][t-dᵢ]` | Decisão | `t` depois |
|:-:|---|:-:|:-:|---|:-:|
| 1 | `(4, 10)` | 10 | `1 + OPT[3][8] = 8` | `10 = 10` → descarta `a4` | 10 |
| 2 | `(3, 10)` | 7 | `5 + OPT[2][5] = 10` | `10 ≠ 7` → inclui `a3` | 5 |
| 3 | `(2, 5)` | 0 | `5 + OPT[1][0] = 5` | `5 ≠ 0` → inclui `a2` | 0 |
| 4 | `(1, 0)` | 0 | não cabe (`6 > 0`) | descarta `a1` | 0 |

**Resultado da PD:** `{a2, a3}`, prioridade total **10**, tempo usado 10, tempo restante 0.

Essa mesma tabela e esses mesmos passos são devolvidos por `POST /api/tabela` e exibidos na aba **Como o EstudaPlan decidiu**, onde cada passo destaca as duas células consultadas.

---

## 6. Heurística gulosa e por que ela falha

### Regra

Usa as mesmas entradas e a mesma restrição de tempo:

1. Ordena as atividades pela razão `pᵢ / dᵢ` decrescente (prioridade por minuto). A comparação é feita por multiplicação cruzada, `pᵢ·dⱼ` contra `pⱼ·dᵢ`, sem ponto flutuante.
2. Desempata, em ordem, por maior prioridade, menor duração e posição na lista.
3. Percorre a lista ordenada e inclui cada atividade que ainda cabe. Uma atividade que não cabe é **pulada**, e a varredura continua.

O resultado sempre respeita o tempo, mas **não tem garantia de otimalidade**. Essa regra é ótima para a **mochila fracionária**, em que é permitido levar parte de um item. Na Mochila 0/1, as atividades são indivisíveis, e a parte do tempo que sobra pode ficar sem uso.

### Contraexemplo

Com o exemplo da seção 5:

- Ordem do guloso: `a1` (1,17), `a2` (1,00), `a3` (1,00), `a4` (0,50). Entre `a2` e `a3`, a razão, a prioridade e a duração são iguais, e o empate vai para a posição na lista.
- Inclui `a1` (restam 4 min). `a2` e `a3` não cabem e são puladas. Inclui `a4` (restam 2 min).
- **Resultado do guloso:** `{a1, a4}`, prioridade total **8**, tempo usado 8, tempo restante 2.

O guloso pega a atividade com a melhor razão, mas ela ocupa 6 dos 10 minutos e deixa uma sobra em que nenhuma das atividades de 5 minutos cabe. A PD percebe que duas atividades de razão menor preenchem o tempo exatamente e somam mais. **Diferença: 2 pontos de prioridade.**

A versão mínima do contraexemplo tem só `a1`, `a2` e `a3` com `T = 10`: o guloso fica com `{a1}` e 7 pontos, e a PD com `{a2, a3}` e 10.

### O erro pode ser grande

A diferença não fica limitada a poucos pontos. Com `T = 10` e duas atividades:

| Atividade | d | p | p/d |
|---|:-:|:-:|:-:|
| A | 1 | 2 | 2 |
| B | 10 | 10 | 1 |

O guloso escolhe A, que tem a melhor razão, e B deixa de caber: total **2**. A solução ótima é B sozinha, com total **10**, cinco vezes mais. Sem o limite de prioridade da aplicação, com `T = M` e B valendo `M` minutos e `M` pontos, o guloso continua com 2 e o ótimo passa a ser `M`: a razão entre os dois cresce sem limite. É a mesma ideia do contraexemplo: uma boa razão não compensa ocupar o tempo de forma ruim.

### Quando o guloso acerta

No desafio **Tarde de estudos** (`T = 180`, 8 atividades), o guloso examina `t1, t2, t5, t7, t3, t8, t6, t4`, inclui `t1`, `t2`, `t5` e `t7` e chega a 30 pontos com os 180 minutos ocupados, o mesmo resultado da PD. A força bruta confirma que esse é o único ótimo. A interface trata esse caso com uma mensagem própria: o guloso empatou desta vez, o que não significa que seja ótimo em geral.

---

## 7. Força bruta e verificação da corretude

A força bruta (`backend/app/algoritmos/forca_bruta.py`) enumera os `2ⁿ` subconjuntos, descarta os que passam de `T` e fica com a maior soma de prioridades. Recusa `n > 15` com erro. Ela não aparece na interface: serve de referência independente nos testes, por ser simples demais para errar da mesma forma que a PD.

Os testes em `backend/tests/` verificam:

- **Casos de borda:** lista vazia, capacidade zero, todas as atividades maiores que o tempo, encaixe exato, empate entre composições e atividades idênticas com ids distintos (com a ordem invertida).
- **Validade de toda solução da PD**, por uma função comum (`validar_solucao`): a soma das durações não passa de `T`, não há índices repetidos, todos os índices existem e a soma das prioridades é igual a `OPT[n][T]`.
- **Comparação com a força bruta** em 500 instâncias aleatórias com semente fixa (`random.Random(2026)`), com `n` de 0 a 12, durações e prioridades de 1 a 10 e `T` de 0 a 30. O valor da PD é igual ao da força bruta em todas.
- **Guloso sempre viável:** nas mesmas 500 instâncias, ele respeita o tempo, não repete atividades e nunca supera a PD.
- **Contraexemplo e tabela didática:** as versões de 4 e de 3 atividades do contraexemplo, e a tabela e os passos da seção 5, comparados com as respostas da API.
- **Determinismo:** a mesma entrada produz sempre a mesma resposta.

Os testes foram conferidos por mutação, introduzindo de propósito os dois erros clássicos na PD:

| Mutação | Testes que passam a falhar |
|---|---|
| Incluir a atividade no empate durante a reconstrução | Os de empate entre composições e de atividades idênticas |
| Ler a linha `i` no ramo "incluir" (mochila ilimitada) | Entre outros, a comparação com a força bruta nas instâncias aleatórias |

---

## Referências

- KLEINBERG, Jon; TARDOS, Éva. *Algorithm Design*. Boston: Pearson, 2006. Seção 6.4: Subset Sums and Knapsacks: Adding a Variable.
- CORMEN, Thomas H. et al. *Introduction to Algorithms*. 4. ed. Cambridge: MIT Press, 2022. Capítulo 14: Dynamic Programming.
