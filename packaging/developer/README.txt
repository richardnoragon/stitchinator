STITCHINATOR — DEVELOPER ALPHA TEST

This package contains a Linux amd64 Docker image, not a production release.
No personal projects, photos, stock, credentials or backups are included.
BUILD.json identifies the exact source commit, image ID and build platform.

REQUIREMENTS
Docker Engine + Compose v2 on Linux, or Docker Desktop running Linux containers.
The package is validated on Linux amd64. Windows/macOS launch scripts and ARM
emulation have not been verified. Install Docker first; that installation needs
internet. After loading this package the application and local OCR work offline.

START
Extract the entire ZIP into one folder. Start Docker.
Linux/macOS terminal in that folder:
  sh start.sh
Windows PowerShell in that folder:
  powershell -ExecutionPolicy Bypass -File .\start.ps1
The scripts verify SHA-256 checksums, load the bundled image, prepare backups,
and start the app. Open http://127.0.0.1:8080 in your browser.
If that port is occupied, use:
  STITCHINATOR_PORT=8081 sh start.sh
or in PowerShell:
  $env:STITCHINATOR_PORT='8081'; .\start.ps1
The service is restricted to this computer's loopback interface.

STOP / RESTART
  sh stop.sh                     (Linux/macOS)
  .\stop.ps1                     (PowerShell)
Run start again to resume. Project and backup data persist in Docker named
volumes, separately from this folder. Do not use 'docker compose down -v' unless
you intentionally want to delete ALL test projects AND their backups.
This package uses Compose project 'stitchinator-alpha', independent of the
maintainer's normal source checkout. Avoid running multiple copies of the same
package simultaneously with that same project name.

QUICK REVIEW — please think aloud and record where you hesitate
1. Choose Create a chart. Choose a stitch and paint several cells.
2. Check the project/piece heading and Saved locally message.
3. Preview a different chart size. Switch to Yarn, then follow the pending
   chart-size link back to Design. Apply or cancel the preview.
4. In Patterns, add a shared sample to the project. Under This project, choose
   Fill chart. Check that you return to the chart with the repeated sample.
5. In Export, preview and download a PNG. Review warnings before acknowledging.
6. Stop/start the app and confirm the project is still available.
Also try Make, Help and an amigurumi import if those are relevant to your work.
Report what you expected, what happened, and which control/view was confusing.
Help > Report Problem can download a local report for manual sharing. Review it
before sending. This package does not automatically contact anyone.

BACKUPS AND TRANSFER
Backups use a separate Docker named volume and the container's UTC clock.
Settings shows backup status and restore points. Download project in the header
saves a portable editable project file. Keep important copies outside Docker.
Deleting Docker Desktop's data can delete both projects and backup volumes.

TROUBLESHOOTING
  docker compose -f compose.yaml ps -a
  docker compose -f compose.yaml logs --tail 100
If the page looks outdated, refresh the browser. No extra source checkout,
Node, Rust, Poppler or Tesseract installation is needed to run this package.

LIMITS
Approximate 3D geometry and synthetic software checks do not establish physical
craft accuracy. Amigurumi yarn consumption is not calibrated. This is an alpha
for developer feedback. The source repository's license status remains
undecided; this handoff does not add a license grant or public release approval.
Source: https://github.com/richardnoragon/stitchinator
