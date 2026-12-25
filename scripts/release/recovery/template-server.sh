# GitHub-hosted isolated stack only. No access to a linked Supabase installation.
[[ "$GITHUB_ACTIONS" == true && "$RUNNER_ENVIRONMENT" == github-hosted && -f "$RUNNER_TEMP/jobly_ci/services.env" ]]
auth=supabase_auth_jobly_ci
network=supabase_network_jobly_ci
image=$(docker inspect --format '{{.Config.Image}}' "$auth")
docker network inspect "$network" >/dev/null
[[ "$image" == *gotrue* ]]
cleanup_mailer(){
 docker rm -f jobly-ci-mailer jobly-ci-template >/dev/null 2>&1 || true
}
trap cleanup_mailer EXIT
docker run -d --name jobly-ci-template --network "$network" node:24-bookworm-slim \
 node -e 'require("node:http").createServer((req,res)=>{res.writeHead(200,{"Content-Type":"text/html"});res.end("<p>JOBLY-OTP {{ .Token }}</p>")}).listen(8080)' >/dev/null
# Stream only this newly created container's GoTrue settings to its twin.
# Never log values, create credential files, or contact a hosted endpoint.
docker inspect "$auth" | jq -re '.[0].Config.Env | map(select(test("^(GOTRUE_|API_EXTERNAL_URL=)"))) | .[]' | \
 docker run -d --name jobly-ci-mailer --network "$network" -p 127.0.0.1:55880:9999 --env-file /dev/stdin \
 -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e GOTRUE_MAILER_TEMPLATES_RECOVERY=http://jobly-ci-template:8080/recovery.html \
 -e GOTRUE_MAILER_SUBJECTS_RECOVERY=JOBLY-RECOVERY "$image" >/dev/null
curl --retry-all-errors --retry 12 --retry-delay 1 --max-time 3 -fs http://127.0.0.1:55880/health >/dev/null
