# Personal feed reader

Build a quiet, scholarly reading room for a private collection of RSS and Atom publications. The weekly digest gets a separate, public HTML page drawn from explicitly selected public feeds.

## Visual direction

- Use a white canvas, dark ink (#202522), muted secondary text (#565e58), fine grey rules (#e3e7e3), and a restrained forest-green accent (#285540). Underline links and give keyboard focus a clear outline.
- Use IBM Plex Serif for titles, excerpts, and reading text. Use IBM Plex Sans sparingly for controls, dates, and source names. Prefer local font assets with serif and system sans fallbacks.
- Give article titles a medium weight and enough room to wrap naturally. Aim for 17–18 px body text with roughly 1.55 line height and a 65–70 character measure. Keep spacing generous between stories.
- Make the main view feel like a journal's table of contents. Use stacked entries and fine dividers. Each entry shows publication and date, linked title, short excerpt, and read control. Keep the title linked to the original.
- Keep navigation to Reader and Feeds. On desktop, centre a single reading column. On mobile, use 20 px gutters, a wrapping toolbar, and touch targets of at least 44 px. Verify at 360 px and 1440 px. Preserve hierarchy without requiring images.
- Show unread state with a visible label or control that works without colour. Let users undo a read action. Preserve scroll position when toggling. Include useful empty, loading, and partial-feed-error states. Respect reduced motion.

## Surfaces

| Route | Content |
| --- | --- |
| / | Private combined reader, newest first, with All and Unread views and a publication filter |
| /feeds | Private feed configuration with add and edit, fetch status, recent entries, and independent Show in Reader and Include in Monday Digest toggles |
| /digest | Public server-rendered HTML with the past seven days of opted-in public article metadata |

Default new feeds to Show in Reader on and Include in Monday Digest off. Keep the same read state in the combined view and the publication filter.

The digest should be useful with JavaScript disabled. Include title, publication, publication date, short plain-text excerpt, and original link in semantic HTML. Use the same editorial typography, with a compact list and no personal controls.
