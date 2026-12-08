# Sharing on X

Destination and shared itinerary pages supply X cards with a title, description
and image in the page HTML. Itinerary cards use the first available destination
image among the first three stops, with a localized fallback.

For a seasonal post, save and publish its itinerary using the trip share dialog.
Enter a public **X post label**, such as `kyoto-autumn-2026`, and select X.
The link includes the label as `utm_content`. Use a different label
for each post you want to measure. Labels use up to 48 lowercase letters,
digits or hyphens and start with a letter or digit.

Register `share_campaign` as an event-scoped custom dimension in GA4.
Compare `share_landed` with `share_to_copy` by that dimension and filter
by `share_channel=x`. Copy counts measure the copy action in the planner,
including guest drafts. These events require analytics consent.

## WhatsApp shortlist polls

In Compare, select two or three destinations and sign in to create a poll.
Use **Share poll on WhatsApp** to add the link to an existing chat. Guests can
vote for one destination and change it in the same browser. Polls close
seven days after creation. The poll is a casual group vote. A browser
cookie identifies repeat votes.

Before enabling the Pages deployment, apply the shortlist poll migration
through the project's Supabase migration workflow. This feature uses the
existing server-side Supabase URL, publishable key and service role key
bindings. The poll tables live in a private schema. Only the service role
can execute the poll RPCs. For routine expiry cleanup, a database
administrator can delete rows with an elapsed `expires_at` from
`shortlist_private.polls`. The foreign key removes the votes.

Departure and closure reminders require a Meta WhatsApp Business account, a
registered sending number, and approved templates for messages sent outside
the customer service window. The reminder signup must capture the recipient's
opt-in and provide a way to stop messages. Poll sharing itself works through
the WhatsApp composer.
