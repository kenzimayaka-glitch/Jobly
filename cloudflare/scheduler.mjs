// JOBLY is a private service binding, never an arbitrary remote origin.
import plan from './plan.json' with {type:'json'}
export default {
  async scheduled(event, env) {
    if (env.ENABLED !== 'true') return
    const jobs = plan.filter(job => job.schedule === event.cron)
    if (jobs.length !== 1 || !env.CRON_SECRET?.trim() || !env.JOBLY)
      throw new Error('Invalid Jobly schedule or configuration')
    const response = await env.JOBLY.fetch('https://jobly.internal' + jobs[0].path, {
      headers: {authorization: 'Bearer ' + env.CRON_SECRET}, redirect: 'manual'
    })
    await response.body?.cancel()
    if (!response.ok) throw new Error('Jobly cron failed with status ' + response.status)
  }
}
