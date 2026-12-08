# GA4 signup attribution (KAI-443)

In GA4 Admin → Events, mark `signup_started`, `signup_completed`, and
`login_completed` as key events. Use `signup_completed` for acquisition
reporting. Register `signup_source` as an event-scoped custom dimension if
signup entry surfaces are needed in reports.

In the production data stream's tag settings, add `accounts.google.com` and
`access.line.me` to unwanted referrals. Check an OAuth round trip with a
tagged landing URL and confirm the campaign source survives.

Define internal traffic using known staff IP ranges. Put the corresponding
GA4 data filter into Testing first, check its effect, and activate it once
the expected traffic is classified.

With consent granted, verify a new and returning account for Google and
email. The first authenticated sign-in should emit `signup_completed`;
a later sign-in should emit `login_completed`. Verify that opening another
tab, refreshing, and password recovery do not emit a second completion.
Email links opened in another tab may report the default auth surface.
