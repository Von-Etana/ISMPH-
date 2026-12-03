# Database setup

Apply the SQL files in `supabase/migrations` in filename order on Supabase. This directory supersedes the standalone setup and auth repair scripts. For an existing installation, rehearse the upgrade on a staging copy first. The reporting migration provisions missing profiles with public access and preserves existing roles.

Enable email confirmation in Auth settings. Allow the recovery URLs `ismph://auth/reset-password` and the deployed web origin followed by `/auth/reset-password`. Set the app's two EXPO_PUBLIC_SUPABASE environment variables before building. New photos use the private report-attachments bucket. Legacy photo URLs retain their existing storage permissions.

A report creates an inbox entry for each state administrator in the report state and for super administrators. A moderation decision creates an entry for the reporter. Push delivery also requires a registered physical device, Expo push credentials, and pg_net. The notification_dispatch table stores enqueue errors and request IDs for lookup in net._http_response. An accepted HTTP request alone does not confirm device delivery.

Live Nigeria health news is synced by `supabase/functions/sync-health-news`. Deploy it with `supabase functions deploy sync-health-news`, then set the server-side secret with `supabase secrets set NEWS_API_KEY=your_newsapi_key`. The mobile app calls this authenticated function, so the NewsAPI key is not included in the app bundle. The function stores or updates approved articles in the `news` table and the app falls back to the approved database feed when the provider is unavailable.
