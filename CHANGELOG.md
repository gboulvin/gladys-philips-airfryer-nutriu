# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-06

### Added

- Local control of a connected Philips Airfryer (NutriU): power and cooking switches, temperature, remaining time, drawer sensor and state, read over the home network (HTTPS, Philips-Condor challenge), no cloud.
- Scene triggers `cooking_started` and `cooking_finished`, scene actions to start, pause, stop and power off, an "Airfryer" dashboard widget and a "Test the connection" button.
- Manifest texts and documentation in English, French, German and Spanish.

### Changed

- `@gladysassistant/integration-sdk` checked against the latest release (0.16.1).

### Removed

- The template demo devices, weather provider, scene entries and widget.

[Unreleased]: https://github.com/gboulvin/gladys-philips-airfryer-nutriu/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-philips-airfryer-nutriu/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-philips-airfryer-nutriu/releases/tag/v1.1.0
