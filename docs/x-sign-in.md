# X sign-in

Meguruto uses the [X OAuth 2.0 provider](https://supabase.com/docs/guides/auth/social-sign-in/auth-twitter)
in Supabase Auth. Leave `VITE_ENABLE_X_LOGIN` off until the provider is configured.

1. In the X Developer Console, configure OAuth 2.0 for a web app. Enable
   email access and register the callback shown by Supabase, for example
   `https://<project-ref>.supabase.co/auth/v1/callback`.
2. In Supabase **Authentication → Sign In / Providers → X / Twitter
   (OAuth 2.0)**, enter the app's client ID and secret and enable the
   provider. Keep the secret in Supabase.
3. Verify that the redirect allowlist includes the site's English and
   Japanese home URLs and the Settings redirect used for account-deletion
   reauthentication. Set `VITE_ENABLE_X_LOGIN=true` on the intended build.
4. Test new and returning X users in both languages. Confirm pending trip
   saves resume, consented auth events use the X provider name, and an
   X-only test account can reauthenticate through Settings.
