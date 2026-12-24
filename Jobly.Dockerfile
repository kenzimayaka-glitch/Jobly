FROM node:24-bookworm AS build
WORKDIR /jobly
RUN apt-get update && apt-get install -y --no-install-recommends cmake && rm -rf /var/lib/apt/lists/*
RUN npm install --global pnpm@10.28.0
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN node scripts/jobly-immersive-preview-gate.mjs && bash scripts/jia-voice/build-hosted.sh && node --experimental-strip-types --test scripts/recruiter-pdf-runtime.test.mjs
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_APP_URL=https://jobly.naxa-home.workers.dev
ARG NEXT_PUBLIC_JOBLY_PUBLIC_URL=https://jobly.naxa-home.workers.dev
ARG NEXT_PUBLIC_SUPABASE_URL=https://mpoyaegtwtmhookdzqdy.supabase.co
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
RUN test -n "$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" && pnpm build
FROM node:24-bookworm-slim
WORKDIR /jobly
ENV NODE_ENV=production PORT=3000 NEXT_TELEMETRY_DISABLED=1
COPY --from=build /jobly/node_modules ./node_modules
COPY --from=build /jobly/package.json /jobly/next.config.mjs ./
COPY --from=build --chown=node:node /jobly/.next ./.next
COPY --from=build /jobly/public ./public
COPY --from=build /jobly/runtime ./runtime
COPY --from=build /jobly/apps/jia-chrome-extension ./apps/jia-chrome-extension
USER node
EXPOSE 3000
CMD ["node","node_modules/next/dist/bin/next","start","-H","0.0.0.0"]
