# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-01

### Added

- Local copy of **1,309 Intel Xeon SKUs**, from Pentium II Xeon to Xeon 6+ (Clearwater Forest), covering every Xeon generation page available on English Wikipedia.
- Query support for Xeon Scalable/Max branding, separate `Processor family` + `SKU` tables, and model names ending in `+` (`Xeon 6+ 6990E+`).
- Unit tests for the four Xeon table schemas, duplicate ranking, and no-JS support.
- No-JS integration: both plugins set `supportsNojs: true` and inline their stylesheet on `/nojs`, where `/api/plugins/styles.css` is not loaded.

### Changed

- `README.md` and `AGENTS.md` now document the real coverage: desktop Core i3/i5/i7/i9 from 1st to 14th gen plus Core Ultra 200, AMD Ryzen Zen 2–5, and all Xeon generations. Mobile Core and Core 2 are explicitly listed as out of scope.
- The package and both plugin manifests were bumped to `1.1.0`.

### Fixed

- Sapphire Rapids and Emerald Rapids rows no longer display `Release MSRP (USD)` as the release date; the date is left empty instead of guessed.

## [1.0.0] - 2026-12-01

### Added

- Initial release: `!cpu <model>` command plugin and automatic CPU card above search results.
- Online-first Wikipedia lookup with a 10-second timeout and a local JSON fallback.
- English and French card translations.
- Local copy with 416 Intel Core desktop and 172 AMD Ryzen SKUs.
