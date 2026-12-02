# The 2027 Planner — v0.11.0 (platform-connected)
Same planner, untouched inside; v0.7.0 adds ONE line to index.html that loads
whatsnew.js: a small bell (bottom-right) showing release notes + announcements
published from the Control Plane — automatically, no file edits ever needed to
show an update. Offline shows the last saved copy. Version badge: the bell's
panel/title shows v0.7.0 (static-app equivalent of a footer badge).
Deploy: upload all files in this folder to the Digital-Planner repo; Cloudflare
redeploys. SQL side lives in the ControlPlane project (sql/001-003).
Current version: 0.11.0 — also in version.json, platform.manifest.json, CHANGELOG.
