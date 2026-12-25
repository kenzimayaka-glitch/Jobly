[[ "$PWD" == "$RUNNER_TEMP/jobly_ci" && -f supabase/config.toml ]]
sed -i -E 's|^additional_redirect_urls = .*|additional_redirect_urls = ["http://127.0.0.1:3000/auth/callback", "http://127.0.0.1:3000/auth/reset-password"]|' supabase/config.toml
mkdir -p supabase/templates
echo '<p>JOBLY-OTP {{ .Token }}</p>' >supabase/templates/recovery.html
echo '<p><a href="{{ .ConfirmationURL }}">JOBLY-PKCE</a></p>' >supabase/templates/login.html
cat >>supabase/config.toml <<'TOML'

[auth.email.template.recovery]
subject = "JOBLY-RECOVERY JOBLY-OTP {{ .Token }}"
content_path = "./supabase/templates/recovery.html"

[auth.email.template.magic_link]
subject = "JOBLY-LOGIN"
content_path = "./supabase/templates/login.html"
TOML
