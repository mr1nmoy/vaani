# Vaani — static PWA served by nginx.
#
# One command to start (from this folder, or from the parent folder that has its own compose file):
#   docker compose up --build
# or, without compose:
#   docker build -t vaani . && docker run --rm -p 8080:80 vaani
#
# Then open http://localhost:8080
FROM nginx:1.27-alpine

# Our server config (caching rules and the PWA manifest type)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# The app is plain HTML/CSS/JS, so it is copied as-is (see .dockerignore for what is left out).
# nginx.conf is needed in the build context above, but should not be served as a public file.
COPY . /usr/share/nginx/html
RUN rm -f /usr/share/nginx/html/nginx.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
