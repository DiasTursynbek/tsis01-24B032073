# TSIS #01 personal website

## Student

## Links

## Scope

## How to run

## Repository map


## Testing

Two scripts, Node 20+ and no npm packages. `node tools/check.mjs` runs the static checks S-01…S-05 on `src/` and `docs/` (translation keys, required markers, links, privacy scan, size) and exits with code 1 if one fails. `BASE_URL=http://localhost:8080 node tools/browser-tests.mjs` starts headless Google Chrome (path in `CHROME`, default is the macOS path), drives it over the DevTools Protocol and runs the browser tests B-01…B-15 against `BASE_URL` (start the local server first; use the HTTPS address to also run B-15). On Node 20 add `--experimental-websocket`. Screenshots and `results.json` are saved in `docs/evidence/auto/`.

> This repository is public. Never commit passwords, tokens, test logins or private data.
> Every hosting platform and public URL used in this project must work over HTTPS.
