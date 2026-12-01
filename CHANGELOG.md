# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.0] - 2026-12-01

### Added

- Intel Core mobile coverage: **535 models** including U, P, H, HX and Core Ultra mobile SKUs.
- A deterministic/minified database pipeline with `npm run validate-db`, strict structural and numeric checks, and idempotent synchronization reporting.
- Plugin contract tests and additional no-JS robustness checks.

### Changed

- Local database grows to **2,553 processors** and is sorted/minified for a smaller deployment.
- Query ranking caches parsed candidate names, reducing repeated work over the full local database.
- Cards use semantic accessible markup and omit unavailable fields instead of displaying empty dashes.
- Local DB loading is lazy; caches are bounded and stale entries are cleaned up.

### Fixed

- Xeon group headings and ratio lists are no longer treated as CPU records.
- Implausible Xeon clock values are discarded; Xeon E5-2690 v4 no longer reports a false 6.0 GHz boost.
- Intel ARK links are accepted by the card URL policy.
- Plugin execution errors no longer propagate into Degoog search pages.

## [1.2.0] - 2026-12-01

### Added

- AMD Ryzen mobile processors from the `Mobile processors` tables of English Wikipedia: **144 records**, from Ryzen 5000 H/HX/U through Ryzen 9000 HX. Mobile architecture comes from the section heading, and the integrated GPU is included.
- Bare modern Intel model detection: `13700`, `12700`, `14700`, `14900`, `12400`, `13600` and similar five-digit desktop SKUs now trigger the automatic card without a suffix.
- Base Ryzen family matching: `Ryzen 5800H` and `AMD Ryzen 5800H` now resolve to `AMD Ryzen 7 5800H`; `Ryzen 7` remains limited to Ryzen 7.

### Changed

- Local copy grows from 1,897 to **2,018 processors** (416 Intel Core desktop, 293 AMD Ryzen desktop and mobile, 1,309 Intel Xeon).
- README and AGENTS now document AMD mobile coverage and its remaining gaps (Ryzen AI, handheld Z1/Z2).

### Fixed

- AMD mobile tables no longer use the `GPU model` column as the CPU model. This removes 37 bogus records and restores 14 desktop APU records that were previously discarded.
- Mobile Ryzen `socket` and `process` stay empty instead of borrowing incorrect desktop values.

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
