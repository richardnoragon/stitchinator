# Developer alpha handoff

The owner-authorized developer test handoff is separate from a public release.
It packages the current application version plus the exact source commit under a
unique `stitchinator:alpha-test-<commit>` image tag. It does not reuse an older
versioned image or change the application schema/version for a packaging update.

From a clean committed checkout with Docker available:

```sh
python3 scripts/package_developer.py
```

The script builds Linux amd64 with the source commit in the image revision label,
exports a compressed Docker image, and writes an ignored `dist/` ZIP and external
SHA-256 checksum. `BUILD.json` records the source commit, image ID and tool versions.
No live data, photos, stock, backups, credentials or Git history are bundled.
The source templates are in `packaging/developer/`.

Give the fellow developer the ZIP and its `.zip.sha256` file. They extract the ZIP
and run `sh start.sh`, or `powershell -ExecutionPolicy Bypass -File .\start.ps1`.
Both scripts verify internal checksums before loading the image. The package uses
only its bundled image, with pull disabled, and binds to `127.0.0.1:8080`. Set
`STITCHINATOR_PORT` to use another local port. Docker itself must be installed
beforehand. Running the loaded app needs no internet access.

A short-lived root initialization service prepares the separate named backup
volume and marker. The application runs as UID 10001. The Compose project is
`stitchinator-alpha`, with fresh named project and backup volumes. There are no
host-specific backup permissions or `/etc/localtime` mounts; backup times are UTC.
Stop scripts retain both volumes. Download project files for portable copies;
backups inside Docker are not a substitute for copies outside Docker.

Validate a generated package with a separate Compose project and port so the
maintainer's current app is unaffected. Verify image loading, health, current
studio assets, fresh startup, editing/autosave, exports, packaged OCR tools,
automatic/manual backups, and restart persistence. For an empty disposable instance on a port other than 8080, run
`STITCHINATOR_HANDOFF_URL=http://127.0.0.1:18098 npm run test:handoff`.
The check refuses port 8080 and nonempty project collections. Afterward, restart
the container and verify the saved project remains. The package README contains a
short think-aloud review task and troubleshooting commands.

Linux amd64 is the tested platform. Windows/macOS scripts and ARM emulation are
provided without claiming host verification. Technical smoke tests do not establish
physical craft accuracy, calibrated amigurumi consumption or public release approval.
Artifacts remain outside Git; GitHub receives the matching source and packaging tools.
