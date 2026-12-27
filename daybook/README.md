# Daybook

A world markets tracker: stocks, crypto, listed property, home prices, commodities, bonds and currencies, with a portfolio you can fill in. Plain ES modules, no build step.

Run it: serve the repository with any static server and open `/daybook/`.

```
python3 -m http.server 8000
```

Refresh the prices (Node 20 or later, no keys, about 20 seconds):

```
node daybook/tools/refresh.mjs
```

If fewer than 80% of the series load, the script leaves the existing data alone.

| Data | Source | Updates |
| --- | --- | --- |
| Prices and history, `data/assets.json`, `data/ohlc-*.json` | Yahoo Finance chart feed | `refresh.mjs` |
| Coin market values | CoinGecko | `refresh.mjs` |
| Crypto while the page is open | Binance, or CoinGecko where Binance is blocked | every 5 or 60 seconds |
| Currencies while the page is open | European Central Bank rates through Frankfurter | hourly |
| US stocks while the page is open | Finnhub, with your own free key in Settings | one name about every second |
| Home values, rents, mortgages, policy rates, `data/property.json`, `data/rates.json` | Named beside each figure | by hand |

What to track is listed in `tools/universe.mjs`. Stock market values are the price times an approximate share count from there.

Holdings, watchlist and alerts stay in the visitor's browser.
