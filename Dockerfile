FROM node:22-alpine AS build
WORKDIR /app
COPY . .
# the install scripts only set up browsers for the tests
RUN npm ci --ignore-scripts --no-audit --no-fund
RUN npm run build --workspace packages/web

FROM nginx:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/packages/web/dist /usr/share/nginx/html
HEALTHCHECK CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
