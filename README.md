# degoog-hardware-specs

Hardware spec cards for [degoog](https://github.com/degoog-org/degoog). CPUs first; GPUs are planned.

## What it does

- `!cpu <model>` shows a card: cores, threads, L3 cache, base and boost clocks, TDP, socket, architecture, process, release date and integrated graphics.
- The same card appears above the results when the query looks like a processor model, for example `i7 13700`, `I7-13700K`, `Ryzen 7 7800X3D` or `Xeon Gold 6230`.
- Other variants of the model are listed under the card.

## Where the data comes from

1. **Online first**: Wikipedia's processor list pages (Intel Core desktop/mobile and AMD Ryzen desktop/mobile).
2. **Local copy as a fallback**: when an online source does not know the model, fails, or does not answer within 10 seconds, the card uses `data/cpu-db.json`. It contains **2,553 records**: Intel Core desktop/mobile, AMD Ryzen desktop/mobile, and 1,309 Intel Xeon models from Pentium II Xeon to Xeon 6+. The card then says "Local copy" with its date.

Wikipedia content and the local copy are licensed under CC BY-SA 4.0. Every card links to its source page.

Intel ARK is available as an optional, per-plugin setting for Intel CPUs. Enable it only when the instance has Intel's written permission. NVIDIA GPU support is planned.

## Install

1. In Degoog, open the Store tab and add `https://github.com/OverStyleFR/degoog-hardware-specs.git`.
2. Install "CPU specs (!cpu)" and "CPU specs (automatic)".

## Development

```sh
npm install
npm test
npm run build-db   # refresh data/cpu-db.json from the live Wikipedia lists
npm run sync       # copy shared/, locales and data into the plugin folders
npm run validate-db # validate an existing local database
```

Degoog provides `cheerio` at runtime, as its official engines do. The repository lists it as a dev dependency for the build script and the tests.

## Licence

The code is MIT (see [LICENSE](LICENSE)). The local copy `data/cpu-db.json` is CC BY-SA 4.0.
