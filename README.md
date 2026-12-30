# متن‌یار فارسی — tinyasr offline Persian PWA

A minimal, installable, offline-first Persian speech-to-text web app built on
[tinyasr](https://github.com/dkaraush/tinyasr) (Apache-2.0). It reuses tinyasr's own
WebAssembly engine and web-worker logic, with the Persian model (`fa.tzf`) precached
by a service worker. After the first load it works with no internet connection,
including airplane mode.

Open the GitHub Pages site on Android Chrome or iOS Safari, wait for the offline
cache to finish (about 40 MB), then use **Record**, **Choose audio file**, or the
built-in Persian sample. Use the browser menu (Android) or Share → Add to Home Screen
(iOS) to install it as a home-screen app.
