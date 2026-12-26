# AA Browser (Web)

A React + TypeScript + Vite rewrite of **AA Browser**, preserving its Material 3 Expressive design and core browser workflows in the browser.

## Features

- **Dynamic Start Page**: Search/address bar, 6 draggable quick-link slots with bookmark assignment, custom background image upload, and Photo-only view.
- **Browser Controls Menu**: Floating action button (configurable corner position and auto-hide) opening a bottom sheet with address bar, back/forward/reload, 6-button quick-actions grid, and Desktop mode / Fullscreen toggles.
- **Multi-Tab Management**: Open up to 8 tabs, switch, drag to reorder, close tabs, and persist tab sessions in `localStorage`.
- **Bookmarks Manager**: Add current page, drag to reorder, pin bookmarks to Start Page slots, set as home page, and delete bookmarks.
- **Share via QR Code**: Live QR code generation for the active URL with one-tap copy and external launch.
- **Settings**: Auto/Light/Dark theme, Display scale slider (40%–200% + presets), Home page & launch restore options, floating button controls, Start Page background picker, User Agent profile picker (including Custom UA), DRM Widevine L3 toggle, site permission/HTTP host/data resets, and standard GPLv3 & open-source licenses.

## Web Limitations

- Embedded websites run inside an `<iframe>`; sites that send `X-Frame-Options` or strict CSP headers cannot be rendered inline and can be opened via the **Open External** button.
- User Agent profile selection, DRM Widevine L3 enforcement, and microphone/location permission prompts are stored as preferences because browsers restrict overriding them for cross-origin iframes.
- Native Android Auto projection and `FreeDroidWarn` are not applicable on the web.

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## License

Licensed under the [GNU General Public License v3.0](LICENSE). Original Android project: <https://github.com/kododake/AABrowser>.
