# Backend do EstudaPlan: FastAPI servido pelo Uvicorn, dependências pelo uv.
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim

WORKDIR /app

# Usa o Python da imagem em vez de baixar outro e compila os .pyc na instalação.
ENV UV_PYTHON_DOWNLOADS=never \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy

# Dependências primeiro, para aproveitar o cache das camadas. O grupo dev
# (pytest e httpx) entra de propósito: os testes também rodam no container.
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --frozen --no-install-project

COPY app ./app
COPY tests ./tests

EXPOSE 8000

CMD ["uv", "run", "--frozen", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
