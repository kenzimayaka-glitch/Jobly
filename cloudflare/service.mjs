import { Container, getContainer } from '@cloudflare/containers'
export class JoblyApp extends Container {
  defaultPort = 3000
  sleepAfter = '5m'
  envVars = JSON.parse(this.env.JOBLY_RUNTIME_JSON)
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!env.JOBLY_RUNTIME_JSON || env.READY !== 'true')
      return new Response('Jobly indisponible', { status:503, headers:{'Cache-Control':'no-store'} })
    if (url.hostname !== 'jobly.naxa-home.workers.dev' && url.hostname !== 'jobly.internal')
      return new Response(null,{status:421})
    url.hostname='jobly.naxa-home.workers.dev'
    const upstream = new Request(url, request)
    upstream.headers.delete('cf-access-jwt-assertion')
    upstream.headers.delete('cf-access-authenticated-user-email')
    return getContainer(env.APP, 'jobly').fetch(upstream)
  }
}
