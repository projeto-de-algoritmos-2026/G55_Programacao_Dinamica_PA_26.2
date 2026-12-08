# EstudaPlan

**Conteúdo da Disciplina:** Programação Dinâmica<br>

## Alunos

| Foto | Nome | Matrícula |
| :---: | :--- | ---: |
| ![Gabriel Lima](https://github.com/gabriel-lima258.png?size=100) | **Gabriel Lima** | 222037610 |
| ![Mateus Bastos](https://github.com/MateuSansete.png?size=100) | **Mateus Bastos** | 211062240 |

---

## Sobre

Um estudante tem um tempo livre limitado (por exemplo, 3 horas numa tarde) e uma lista de atividades de estudo maior do que cabe nesse tempo. Cada atividade tem uma duração e uma prioridade que **o próprio estudante** atribui. A pergunta é:

> Quais atividades fazer para que a soma das prioridades seja a maior possível, sem ultrapassar o tempo disponível?

O **EstudaPlan** responde a essa pergunta com o problema da **Mochila 0/1 resolvido por programação dinâmica**. A interface funciona como um jogo de encaixe: o usuário monta a própria tentativa numa régua de minutos e depois a compara com o plano ótimo da PD e com o que uma heurística gulosa escolheria. Para instâncias pequenas, a aplicação mostra a tabela da PD e percorre, passo a passo, como a solução foi reconstruída.

### Modelagem

| Mochila 0/1 | EstudaPlan |
|---|---|
| Item | Atividade de estudo |
| Peso `wᵢ` | Duração `dᵢ` em minutos (inteiro, `dᵢ ≥ 1`) |
| Valor `vᵢ` | Prioridade `pᵢ` (inteiro de 1 a 10) |
| Capacidade `W` | Tempo disponível `T` em minutos |

O objetivo é escolher um subconjunto `S` das atividades que

```
maximiza   Σ pᵢ  para i ∈ S
sujeito a  Σ dᵢ  para i ∈ S  ≤  T
```

Cada atividade entra no máximo uma vez e é indivisível. Nome e disciplina servem só para exibição e não entram no cálculo. Os minutos são usados exatamente como informados, sem arredondamento.

A prova da recorrência, a tabela completa do exemplo, a reconstrução passo a passo e a análise do guloso estão em [`docs/modelagem.md`](./docs/modelagem.md).

### Limitações

- A prioridade é uma nota do usuário. A soma das prioridades **não é uma previsão de aprendizado**.
- O algoritmo escolhe **quais** atividades fazer, não **em que ordem** estudá-las.
- Não há horários fixos, conflitos de agenda, pré-requisitos, cotas por disciplina nem múltiplas restrições. Qualquer uma delas mudaria o problema.
- A lista de atividades fica só na memória do navegador: recarregar a página a apaga.

---

## Funcionalidades e Algoritmos

### Algoritmos implementados

| # | Algoritmo | Estratégia | Complexidade | Ótimo? |
|:-:|---|---|:-:|:-:|
| 1 | **Mochila 0/1** | Programação dinâmica com tabela 2D e reconstrução | Θ(n·T) | Sim |
| 2 | **Guloso por prioridade/duração** | Ordena pela razão `p/d` e inclui o que couber | O(n log n) | Não |
| 3 | **Força bruta** | Enumeração dos `2ⁿ` subconjuntos, só para validar a PD nos testes | O(2ⁿ · n) | Sim |

Os três ficam em `backend/app/algoritmos/` como funções puras sobre listas de inteiros: recebem durações, prioridades e capacidade e devolvem índices. Não dependem de FastAPI, Pydantic ou bibliotecas de otimização, e um teste de arquitetura verifica isso.

#### 1. Mochila 0/1 por programação dinâmica

`OPT[i][t]` é a maior soma de prioridades possível usando só as atividades `1..i` com no máximo `t` minutos:

```
OPT[0][t] = 0
OPT[i][t] = OPT[i-1][t]                                   se dᵢ > t
OPT[i][t] = max( OPT[i-1][t],  pᵢ + OPT[i-1][t - dᵢ] )    se dᵢ ≤ t
```

A resposta é `OPT[n][T]`. Os dois ramos olham para a linha `i-1`, o que impede usar a mesma atividade duas vezes (se o ramo "incluir" olhasse para a linha `i`, o problema viraria a mochila ilimitada).

A **reconstrução** começa em `(n, T)` e sobe uma linha por passo: se `OPT[i][t] == OPT[i-1][t]`, a atividade `i` é descartada; senão, ela entra e `t` diminui em `dᵢ`. Essa regra também decide os **empates** de forma determinística: quando há mais de uma solução ótima, ficam as atividades que aparecem antes na lista.

O tempo `Θ(n·T)` é **pseudopolinomial**: cresce com o valor de `T`, não com o número de bits usados para escrevê-lo. Aqui isso não é problema, porque o tempo de estudo de uma pessoa é limitado. A tabela inteira fica em memória (`Θ(n·T)` de espaço) porque é usada na reconstrução e na visualização.

#### 2. Guloso por prioridade/duração

Ordena as atividades pela razão `pᵢ / dᵢ` decrescente, comparada por multiplicação cruzada (`pᵢ·dⱼ` contra `pⱼ·dᵢ`) para não usar ponto flutuante. Os desempates são, em ordem: maior prioridade, menor duração e posição na lista. Depois percorre essa ordem e inclui cada atividade que ainda cabe; a que não cabe é pulada e a varredura continua.

O resultado sempre respeita o tempo, mas **não tem garantia de otimalidade**. Contraexemplo, com `T = 10`:

| Atividade | d | p | p/d |
|---|:-:|:-:|:-:|
| `a1` Revisar mapa mental de Grafos | 6 | 7 | 1,17 |
| `a2` Resolver 1 exercício de PD | 5 | 5 | 1,00 |
| `a3` Resolver 1 exercício de integral | 5 | 5 | 1,00 |
| `a4` Revisar 10 flashcards | 2 | 1 | 0,50 |

O guloso pega `a1`, que tem a melhor razão, mas ela ocupa 6 dos 10 minutos e nenhuma atividade de 5 minutos cabe na sobra. Ele termina com `{a1, a4}` e **8 pontos**. A PD percebe que `a2` e `a3` preenchem o tempo exatamente e chega a `{a2, a3}` com **10 pontos**.

#### 3. Força bruta

Enumera todos os subconjuntos, descarta os que passam de `T` e fica com a maior soma. Recusa `n > 15`. Não aparece na interface: serve para conferir a PD nos testes.

### Funcionalidades da aplicação

- [x] Cadastro, edição e remoção de atividades, com validação no formulário pelas mesmas regras da API
- [x] Três desafios prontos (exemplos locais, sem APIs externas), com confirmação antes de substituir a lista atual
- [x] Modo jogo: o usuário monta a própria tentativa numa régua de minutos, com placar ao vivo e recusa das atividades que não cabem
- [x] Revelação do plano ótimo por programação dinâmica: prioridade total, atividades selecionadas na régua de minutos, tempo usado, tempo restante e a lista das que ficaram de fora
- [x] Comparação da tentativa do usuário, do guloso e da PD, com a decisão do guloso em cada atividade
- [x] Guloso identificado como heurística sem garantia de otimalidade, com mensagem própria quando ele empata com a PD
- [x] Tabela da PD com o caminho da reconstrução e navegação pelos passos (botões ou setas do teclado), para até 8 atividades e 30 minutos
- [x] Cor por disciplina e indicação de conexão com a API
- [x] Testes de corretude, incluindo comparação com a força bruta em 500 instâncias aleatórias

---

## Tecnologias Utilizadas

### Frontend

| Tecnologia | Uso |
|---|---|
| **React 19** | Construção da interface |
| **TypeScript** | Tipos espelhando os contratos da API |
| **Vite** | Bundler e servidor de desenvolvimento, com proxy para a API |
| **Tailwind CSS 4** | Estilização |
| **oxlint** | Lint |

### Backend

| Tecnologia | Uso |
|---|---|
| **Python 3.12** | Linguagem dos algoritmos |
| **uv** | Gerenciamento do Python, do ambiente virtual e das dependências |
| **FastAPI** | API REST com os endpoints de cálculo |
| **Pydantic** | Validação das entradas, com inteiros estritos e mensagens em português |
| **Uvicorn** | Servidor ASGI |
| **pytest** | Testes de corretude e comparação com a força bruta |

### Infraestrutura

| Tecnologia | Uso |
|---|---|
| **Docker** e **Docker Compose** | Execução de backend e frontend com um único comando |

---

## Estrutura do Projeto

```
G55_Programacao_Dinamica_PA_26.2/
├── backend/
│   ├── app/
│   │   ├── algoritmos/       # PD, guloso e força bruta como funções puras
│   │   ├── dados/            # exemplos.json: os desafios prontos
│   │   ├── limites.py        # limites de n, T, tabela didática e força bruta
│   │   ├── modelos.py        # schemas Pydantic
│   │   ├── erros.py          # mensagens de validação em português
│   │   ├── servicos.py       # traduz índices em ids e monta as respostas
│   │   ├── rotas.py          # endpoints FastAPI
│   │   └── main.py
│   ├── tests/
│   ├── Dockerfile
│   └── pyproject.toml
├── frontend/
│   ├── src/
│   │   ├── components/       # atividades, régua, revelação, comparação e tabela da PD
│   │   ├── services/api.ts
│   │   ├── types.ts
│   │   ├── validacao.ts
│   │   └── App.tsx
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.ts
├── docs/
│   ├── modelagem.md          # modelagem, prova, exemplo completo e análise do guloso
│   └── img/                  # capturas da aplicação
├── docker-compose.yml
└── README.md
```

---

## Instalação e Execução

### 1. Clonando o Repositório

```bash
git clone https://github.com/projeto-de-algoritmos-2026/G55_Programacao_Dinamica_PA_26.2.git
cd G55_Programacao_Dinamica_PA_26.2
```

### 2. Rodando com Docker (recomendado)

Pré-requisito: [Docker Desktop](https://www.docker.com/products/docker-desktop/), ou Docker Engine com o plugin Compose v2.

```bash
docker compose up --build
```

O frontend só sobe depois que o backend responde em `/api/saude`. Quando os dois serviços estiverem no ar:

| Endereço | Conteúdo |
|---|---|
| `http://localhost:5173` | Interface do EstudaPlan |
| `http://localhost:8000/docs` | Documentação interativa da API |

Para parar, use `Ctrl+C` ou, em outro terminal, `docker compose down`. O código é copiado para as imagens, então, depois de alterá-lo, rode `docker compose up --build` de novo.

**Testes dentro do container:**

```bash
docker compose run --rm backend uv run pytest
```

### 3. Rodando sem Docker

Pré-requisitos: [uv](https://docs.astral.sh/uv/), que instala o Python 3.12 automaticamente, e Node.js 20.19 ou superior (o arquivo `frontend/.nvmrc` indica a versão 22 para quem usa nvm).

**Backend**, em um terminal:

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

**Frontend**, em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

Os endereços são os mesmos da tabela acima. Em desenvolvimento, as chamadas do frontend para `/api` são encaminhadas ao backend pelo proxy do Vite.

**Testes**, a partir de `backend/`:

```bash
uv run pytest
```

A suíte cobre os casos de borda (lista vazia, capacidade zero, atividades maiores que o tempo, encaixe exato, empates), o contraexemplo do guloso, as validações da API e a comparação da PD com a força bruta em 500 instâncias aleatórias com semente fixa. Ela também detecta as duas falhas clássicas de implementação: incluir a atividade no empate durante a reconstrução e ler a linha `i` no ramo "incluir".

**Capturas do README**, a partir de `frontend/`, com a aplicação no ar (com ou sem Docker):

```bash
npx playwright install chromium   # só na primeira vez
npm run capturas                  # regrava as imagens em docs/img
```

---

## Uso

A tela principal usa linguagem do dia a dia, para quem não conhece o algoritmo: o guloso aparece como **Atalho** ("o que rende mais por minuto primeiro") e a solução da programação dinâmica como **Melhor plano**. Os termos técnicos (algoritmo guloso, programação dinâmica, `OPT[i][t]`) ficam nas abas abertas depois da revelação, onde são explicados.

1. Acesse `http://localhost:5173` com o backend em execução. Um indicador discreto no topo mostra se o servidor está conectado; se a API não responder, ele vira um aviso em vermelho.
2. Escolha um dos desafios prontos na tela inicial, ou cadastre suas próprias atividades em **Nova atividade** com nome, disciplina, duração em minutos e prioridade de 1 a 10. Cada atividade pode ser editada ou removida. Com atividades já cadastradas, os desafios ficam no botão **Desafios prontos**, no topo.
3. Informe **quanto tempo você tem**, em minutos.
4. Monte sua tentativa: toque nas suas atividades para colocá-las na régua e toque na régua para tirar. Uma atividade que não cabe no tempo restante é recusada com o número de minutos que faltam.
5. Clique em **Ver o melhor plano** (ou **Comparar com o melhor plano**, se você montou uma tentativa). A revelação mostra:
   - se você montou uma tentativa, uma nota de 0 a 3 estrelas em relação ao ótimo;
   - o placar em pontos de prioridade: o seu (se houver tentativa), o do atalho (guloso) e o do melhor plano (PD);
   - as réguas de minutos, uma embaixo da outra: a sua (se houver), a do atalho (com a sobra destacada) e a do melhor plano;
   - o tempo usado e o tempo restante do melhor plano;
   - as atividades que ficaram de fora do melhor plano.
6. Use a aba **Comparar com o atalho** para ver em que ordem o guloso examinou as atividades e por que cada uma entrou ou foi pulada.
7. Use a aba **Como o EstudaPlan decidiu** para ver a tabela `OPT[i][t]` e percorrer a reconstrução com **Anterior** e **Próximo** (ou as setas ← e →). Cada passo destaca as células consultadas e mostra os valores sem e com a atividade. Acima de 8 atividades ou 30 minutos, a aba avisa que a tabela não é exibida.

### Desafios prontos

| Desafio | `T` | Atividades | O que mostra |
|---|:-:|:-:|---|
| Quando o atalho falha | 10 min | 4 | O contraexemplo do guloso e a tabela da PD: 8 pontos contra 10 |
| Duas atividades iguais | 5 min | 2 idênticas | A regra de empate: a PD fica com a que aparece primeiro |
| Tarde de estudos | 180 min | 8, de 15 a 60 min | Um caso realista, grande demais para a tabela didática |

Em **Tarde de estudos**, o plano ótimo é único: as atividades `t1`, `t2`, `t5` e `t7`, com 30 pontos e os 180 minutos ocupados. Esse resultado foi conferido pela força bruta nos testes. Nessa instância, o guloso também chega a 30 pontos, o que mostra que ele pode acertar sem que isso valha sempre.

### API

Todas as rotas ficam sob `/api` e estão documentadas, com exemplos executáveis, em `http://localhost:8000/docs`.

| Método e rota | O que responde |
|---|---|
| `GET /api/saude` | `{"status": "ok"}` |
| `GET /api/exemplos` | Os desafios prontos |
| `POST /api/resolver` | Resultado da PD, do guloso e a comparação entre os dois |
| `POST /api/tabela` | Tabela `OPT[i][t]` e passos da reconstrução, só para até 8 atividades e 30 minutos |

As duas rotas `POST` recebem o mesmo corpo:

```json
{
  "tempo_disponivel": 10,
  "atividades": [
    { "id": "a1", "nome": "Revisar mapa mental de Grafos", "disciplina": "Projeto de Algoritmos", "duracao": 6, "prioridade": 7 },
    { "id": "a2", "nome": "Resolver 1 exercício de PD", "disciplina": "Projeto de Algoritmos", "duracao": 5, "prioridade": 5 }
  ]
}
```

Resposta de `POST /api/resolver` para o contraexemplo do guloso (resumida):

```json
{
  "tempo_disponivel": 10,
  "pd":     { "otimo_garantido": true,  "selecionadas": ["a2", "a3"], "prioridade_total": 10, "tempo_usado": 10, "tempo_restante": 0, "...": "..." },
  "guloso": { "otimo_garantido": false, "selecionadas": ["a1", "a4"], "prioridade_total": 8,  "tempo_usado": 8,  "tempo_restante": 2, "...": "..." },
  "comparacao": { "diferenca_prioridade": 2, "guloso_atingiu_otimo": false },
  "tabela_disponivel": true
}
```

**Limites e validação:**

| Campo | Regra |
|---|---|
| `tempo_disponivel` | inteiro de 0 a 3000 |
| `atividades` | de 0 a 100, com `id`s distintos |
| `duracao` | inteiro de 1 a 3000 (atividades maiores que o tempo são aceitas e ficam entre as descartadas) |
| `prioridade` | inteiro de 1 a 10 |
| `nome` / `disciplina` | 1 a 80 / 0 a 40 caracteres |

Os inteiros são estritos: `"5"` e `5.5` são rejeitados, não convertidos. Entradas inválidas respondem **422** com `detail` em português no formato padrão do FastAPI, sem ecoar o valor recebido. `POST /api/tabela` acima dos limites da tabela didática também responde 422, enquanto `/api/resolver` continua respondendo com `tabela_disponivel: false`.

---

## Screenshots

Capturas reais em 1366×768, geradas por `npm run capturas` (Playwright) com a aplicação rodando. No estado de erro, o script simula o backend fora do ar fazendo as chamadas à API falharem.

| Tela inicial com os desafios prontos | Edição de uma atividade |
| :---: | :---: |
| ![Tela inicial com o campo de tempo, a lista de atividades vazia e os três desafios prontos](./docs/img/inicio.png) | ![Folha de edição com nome, disciplina, duração e prioridade](./docs/img/cadastro.png) |

| Tentativa na régua, com uma atividade recusada | Revelação: você × guloso × plano ótimo |
| :---: | :---: |
| ![Régua com 135 de 180 minutos ocupados e o aviso de que a lista de exercícios não cabe](./docs/img/tentativa.png) | ![Placar 8, 8 e 10 com as três réguas e o tempo usado do plano ótimo](./docs/img/revelacao.png) |

| Comparação com o guloso | Tabela da PD e reconstrução passo a passo |
| :---: | :---: |
| ![Ordem do guloso com as atividades que entraram e as que foram puladas](./docs/img/comparacao.png) | ![Tabela OPT do contraexemplo no passo 2, com as células consultadas destacadas](./docs/img/tabela.png) |

| Estado de erro (backend fora do ar) | |
| :---: | :---: |
| ![Indicador sem conexão e mensagem de erro ao calcular](./docs/img/estado-erro.png) | |

---

## Apresentação

Clique na imagem para assistir ao vídeo de apresentação do EstudaPlan.

<p align="center">
  <a href="https://youtu.be/hg1eEZ3Py3w">
    <img src="./docs/img/apresentacao.jpg" alt="Tela inicial do vídeo de apresentação do EstudaPlan, com o botão de reproduzir" width="640">
  </a>
</p>

<p align="center">
  <a href="https://youtu.be/hg1eEZ3Py3w"><b>▶ Assistir no YouTube</b></a>
</p>

---

## Referências

- KLEINBERG, Jon; TARDOS, Éva. *Algorithm Design*. Boston: Pearson, 2006. Capítulo 6: Dynamic Programming.
- CORMEN, Thomas H. et al. *Introduction to Algorithms*. 4. ed. Cambridge: MIT Press, 2022. Capítulo 14: Dynamic Programming.
- Material da disciplina Projeto de Algoritmos, FGA/UnB, 2026.2.

---

## Licença

Projeto acadêmico desenvolvido para a disciplina Projeto de Algoritmos da Universidade de Brasília, campus Gama.
