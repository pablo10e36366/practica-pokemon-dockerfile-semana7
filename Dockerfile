FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
ARG VITE_POKEAPI_BASE_URL
ENV VITE_POKEAPI_BASE_URL=${VITE_POKEAPI_BASE_URL}
COPY index.html vite.config.js ./
COPY src ./src
COPY public ./public
RUN test -n "$VITE_POKEAPI_BASE_URL" && npm run build

FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
