FROM mcr.microsoft.com/devcontainers/javascript-node:5.2.5-24-bookworm

USER root
RUN apt-get update \
  && apt-get install -y --no-install-recommends chromium curl \
  && rm -rf /var/lib/apt/lists/*

RUN printf '%s\n' '#!/bin/sh' 'exec /usr/bin/chromium --no-sandbox "$@"' \
  > /usr/local/bin/chromium-no-sandbox \
  && chmod 0755 /usr/local/bin/chromium-no-sandbox

ENV CHROME_PATH=/usr/local/bin/chromium-no-sandbox

USER node

# graphify CLI for AI agents. uv is used because Debian's system Python
# (3.11.2) is below graphify's minimum (3.11.5), so uv manages its own Python.
RUN curl -LsSf https://astral.sh/uv/install.sh | sh \
  && /home/node/.local/bin/uv tool install graphifyy --python 3.12

ENV PATH="/home/node/.local/bin:${PATH}"
