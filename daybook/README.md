# Daybook

A world markets tracker: stocks, crypto, listed property, home prices, commodities, bonds and currencies, with a portfolio you can fill in. Plain ES modules, no build step, no outside scripts or fonts.

Open it at https://alexcq10.github.io/hanzi714/daybook/

To run it from a copy of the repository, start any static server at the top folder and open `/daybook/`:

```
python3 -m http.server 8000
```

Holdings, watchlist, alerts and settings stay in the visitor's browser. Once opened, it also works offline with the last prices seen.

## Where the figures come from

| Figures | Source | Updated |
| --- | --- | --- |
| Prices and history: `assets.json`, `ohlc-*.json`, `meta.json` | Yahoo Finance chart feed (unofficial) | daily, `tools/refresh.mjs` |
| Coin market values | CoinGecko | daily, `tools/refresh.mjs` |
| Treasury yields: `curve.json` | US Treasury | daily, `tools/official.mjs` |
| Mortgage rates since 1971: `property.json` | Freddie Mac | daily check, new on Thursdays |
| Home values and rents in 100 US metros: `property.json` | Zillow | daily check, new each month |
| Exchange holidays and half days: `hours.json` | exchange_calendars, plus three official 2027 lists | daily, `tools/hours.py` |
| Case-Shiller and Knight Frank home prices: `property.json` | named beside each figure | by hand |
| Central bank rates: `rates.json` | linked beside each figure | by hand |
| Crypto while the page is open | Binance, or CoinGecko where Binance is blocked | every 5 or 60 seconds |
| Currencies while the page is open | European Central Bank rates through Frankfurter | hourly |
| US stocks while the page is open | Finnhub, with your own free key in Settings | one name about every second |

What to track is listed in `tools/universe.mjs`. Stock market values are the price times an approximate share count from there.

## The daily update

`.github/workflows/daybook-prices.yml` runs every evening at 22:17 UTC, after New York closes.

1. It downloads everything into an empty folder. A market that fails, or comes back looking wrong, keeps its last price for up to three weeks and is listed in Settings. If fewer than 80% load, the run stops there. An official source that fails keeps its saved figures.
2. It opens every page and all the charts in a browser with the new figures.
3. It checks the files again, commits them to `main`, asks GitHub to rebuild the site, and waits until the site shows them.

If any step fails, the site keeps the last good prices and GitHub reports the failed run. To run it by hand, open Actions, Daybook prices, Run workflow. To stop it, choose Disable workflow on the same page.

GitHub pauses scheduled workflows in public repositories after 60 days with no commits. The daily commits normally prevent that.

By hand, with Node 20 or later and no keys:

```
node daybook/tools/refresh.mjs
node daybook/tools/official.mjs
pip install exchange_calendars && python3 daybook/tools/hours.py
```

Each January, `tools/hours.py` needs the new year's Shanghai, Mumbai and Singapore holidays added to `BY_HAND`.

## Tests

```
node daybook/tests/run.mjs            # everything, about 30 seconds
node daybook/tests/run.mjs -v money   # one suite, with details
```

They need Playwright 1.63 and a Chromium it can find. `daybook-tests.yml` runs them on every branch that changes Daybook, and keeps a screenshot of anything that fails.
