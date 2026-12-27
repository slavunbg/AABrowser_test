# Changelog

## 3.5.1 (fork)
- A crashed page no longer closes the tabs; the active page reloads, the rest load when opened.
- Changing the theme or display scale keeps all tabs, also with a home page or after opening a link.
- A tab whose page failed to load keeps its real address.
- Sites show their own 403/404 pages, including sign-in and browser checks.
- Pop-ups need a tap. `tel:`, `mailto:` and `intent:` links open the matching app.
- "Back" works again after leaving the app with it.
- Tabs load only when opened; desktop mode reloads only the active tab.
- Icons load off the main thread and only from the site itself. Analytics removed.

## Unreleased
- Added new User Agent profiles (Firefox, Edge, Samsung Internet).
- Added a Custom User Agent profile with user-defined string.
