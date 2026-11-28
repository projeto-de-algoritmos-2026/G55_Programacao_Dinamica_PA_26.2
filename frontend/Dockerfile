# Frontend do EstudaPlan: servidor de desenvolvimento do Vite.
# As chamadas para /api são encaminhadas ao backend pelo proxy do Vite
# (API_PROXY_TARGET, definido no docker-compose.yml).
FROM node:22-alpine

WORKDIR /app

# Dependências primeiro, para aproveitar o cache das camadas.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 5173

# --host 0.0.0.0 para o Vite aceitar conexões de fora do container.
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
