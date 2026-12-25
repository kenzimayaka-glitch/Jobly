[[ "$PWD" == "$RUNNER_TEMP/jobly_ci" && -f supabase/config.toml ]]
sed -i -E 's|^additional_redirect_urls = .*|additional_redirect_urls = ["http://127.0.0.1:3000/auth/callback", "http://127.0.0.1:3000/auth/reset-password"]|' supabase/config.toml
