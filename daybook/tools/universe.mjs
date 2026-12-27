// Everything Daybook tracks. `y` is the Yahoo Finance symbol, `cg` the CoinGecko id, `bn` the Binance pair.
// `sh` is shares outstanding in billions, approximate, as at 1 January 2026; later splits are applied by refresh.mjs.
// Riyadh, Bangkok and the US 2-year yield are left out: the feed has their latest value but no history.

const idx = (id, y, name, city, lat, lon, tz, hours, ccy, extra = {}) =>
  ({ id, y, sym: extra.sym || y.replace('^', ''), name, cls: 'index', ccy, mkt: { city, lat, lon, tz, hours, days: extra.days || [1, 2, 3, 4, 5] } });
const NY = 'America/New_York';

export const indices = [
  idx('spx', '^GSPC', 'S&P 500', 'New York', 40.71, -74.01, NY, [[9.5, 16]], 'USD', { sym: 'SPX' }),
  idx('ndx', '^IXIC', 'Nasdaq Composite', null, 0, 0, NY, [[9.5, 16]], 'USD', { sym: 'IXIC' }),
  idx('dji', '^DJI', 'Dow Jones Industrial Average', null, 0, 0, NY, [[9.5, 16]], 'USD', { sym: 'DJI' }),
  idx('rut', '^RUT', 'Russell 2000', null, 0, 0, NY, [[9.5, 16]], 'USD', { sym: 'RUT' }),
  idx('tsx', '^GSPTSE', 'S&P/TSX Composite', 'Toronto', 43.65, -79.38, 'America/Toronto', [[9.5, 16]], 'CAD', { sym: 'TSX' }),
  idx('ipc', '^MXX', 'S&P/BMV IPC', 'Mexico City', 19.43, -99.13, NY, [[9.5, 16]], 'MXN', { sym: 'IPC' }),
  idx('ibov', '^BVSP', 'Ibovespa', 'São Paulo', -23.55, -46.63, 'America/Sao_Paulo', [[10, 18]], 'BRL', { sym: 'IBOV' }),
  idx('ftse', '^FTSE', 'FTSE 100', 'London', 51.51, -0.13, 'Europe/London', [[8, 16.5]], 'GBP', { sym: 'UKX' }),
  idx('dax', '^GDAXI', 'DAX', 'Frankfurt', 50.11, 8.68, 'Europe/Berlin', [[9, 17.5]], 'EUR', { sym: 'DAX' }),
  idx('cac', '^FCHI', 'CAC 40', 'Paris', 48.86, 2.35, 'Europe/Paris', [[9, 17.5]], 'EUR', { sym: 'CAC' }),
  idx('smi', '^SSMI', 'Swiss Market Index', 'Zurich', 47.38, 8.54, 'Europe/Zurich', [[9, 17.5]], 'CHF', { sym: 'SMI' }),
  idx('mib', 'FTSEMIB.MI', 'FTSE MIB', 'Milan', 45.46, 9.19, 'Europe/Rome', [[9, 17.5]], 'EUR', { sym: 'MIB' }),
  idx('ibex', '^IBEX', 'IBEX 35', 'Madrid', 40.42, -3.7, 'Europe/Madrid', [[9, 17.5]], 'EUR', { sym: 'IBEX' }),
  idx('aex', '^AEX', 'AEX', 'Amsterdam', 52.37, 4.9, 'Europe/Amsterdam', [[9, 17.5]], 'EUR', { sym: 'AEX' }),
  idx('omx', '^OMX', 'OMX Stockholm 30', 'Stockholm', 59.33, 18.07, 'Europe/Stockholm', [[9, 17.5]], 'SEK', { sym: 'OMX' }),
  idx('omxc', '^OMXC25', 'OMX Copenhagen 25', 'Copenhagen', 55.68, 12.57, 'Europe/Copenhagen', [[9, 17]], 'DKK', { sym: 'OMXC25' }),
  idx('athex', 'GD.AT', 'Athens Composite', 'Athens', 37.98, 23.73, 'Europe/Athens', [[10.25, 17.2]], 'EUR', { sym: 'ATHEX' }),
  idx('bist', 'XU100.IS', 'BIST 100', 'Istanbul', 41.01, 28.98, 'Europe/Istanbul', [[10, 18]], 'TRY', { sym: 'XU100' }),
  idx('ta125', '^TA125.TA', 'TA-125', 'Tel Aviv', 32.09, 34.78, 'Asia/Jerusalem', [[10, 17.25]], 'ILS', { sym: 'TA125' }),
  idx('top40', '^J200.JO', 'FTSE/JSE Top 40', 'Johannesburg', -26.2, 28.05, 'Africa/Johannesburg', [[9, 17]], 'ZAR', { sym: 'J200' }),
  idx('nifty', '^NSEI', 'Nifty 50', 'Mumbai', 19.08, 72.88, 'Asia/Kolkata', [[9.25, 15.5]], 'INR', { sym: 'NIFTY' }),
  idx('klci', '^KLSE', 'FTSE Bursa KLCI', 'Kuala Lumpur', 3.14, 101.69, 'Asia/Kuala_Lumpur', [[9, 12.5], [14.5, 17]], 'MYR', { sym: 'KLCI' }),
  idx('sti', '^STI', 'Straits Times Index', 'Singapore', 1.35, 103.82, 'Asia/Singapore', [[9, 12], [13, 17]], 'SGD', { sym: 'STI' }),
  idx('jci', '^JKSE', 'Jakarta Composite', 'Jakarta', -6.21, 106.85, 'Asia/Jakarta', [[9, 12], [13.5, 16]], 'IDR', { sym: 'JCI' }),
  idx('hsi', '^HSI', 'Hang Seng Index', 'Hong Kong', 22.32, 114.17, 'Asia/Hong_Kong', [[9.5, 12], [13, 16]], 'HKD', { sym: 'HSI' }),
  idx('sse', '000001.SS', 'SSE Composite', 'Shanghai', 31.23, 121.47, 'Asia/Shanghai', [[9.5, 11.5], [13, 15]], 'CNY', { sym: 'SSE' }),
  idx('taiex', '^TWII', 'TAIEX', 'Taipei', 25.03, 121.57, 'Asia/Taipei', [[9, 13.5]], 'TWD', { sym: 'TAIEX' }),
  idx('kospi', '^KS11', 'KOSPI', 'Seoul', 37.57, 126.98, 'Asia/Seoul', [[9, 15.5]], 'KRW', { sym: 'KOSPI' }),
  idx('nikkei', '^N225', 'Nikkei 225', 'Tokyo', 35.68, 139.69, 'Asia/Tokyo', [[9, 11.5], [12.5, 15.5]], 'JPY', { sym: 'N225' }),
  idx('asx', '^AXJO', 'S&P/ASX 200', 'Sydney', -33.87, 151.21, 'Australia/Sydney', [[10, 16]], 'AUD', { sym: 'XJO' }),
  idx('nzx', '^NZ50', 'S&P/NZX 50', 'Wellington', -41.29, 174.78, 'Pacific/Auckland', [[10, 16.75]], 'NZD', { sym: 'NZ50' }),
];

const stk = (rows, sec, cls = 'stock') => rows.trim().split('\n').map(r => {
  const [y, sh, ...n] = r.trim().split(' ');
  return { id: y.toLowerCase(), y, sym: y.replace('-', '.'), name: n.join(' '), cls, sec, ccy: 'USD', ...(+sh ? { sh: +sh } : {}) };
});
export const stocks = [
  ...stk(`NVDA 24.3 NVIDIA
AAPL 14.77 Apple
MSFT 7.43 Microsoft
AVGO 4.74 Broadcom
TSM 5.186 TSMC
ORCL 2.85 Oracle
ASML 0.388 ASML
PLTR 2.38 Palantir
AMD 1.63 AMD
SAP 1.166 SAP
CSCO 3.95 Cisco
IBM 0.935 IBM
CRM 0.945 Salesforce
INTC 4.77 Intel
QCOM 1.07 Qualcomm
ADBE 0.419 Adobe`, 'Technology'),
  ...stk(`GOOGL 12.07 Alphabet
META 2.52 Meta
NFLX 4.24 Netflix
DIS 1.78 Disney
T 7.1 AT&T
VZ 4.22 Verizon`, 'Communication'),
  ...stk(`AMZN 10.7 Amazon
TSLA 3.33 Tesla
BABA 2.39 Alibaba
HD 0.995 Home Depot
TM 1.303 Toyota
MCD 0.712 McDonald's
NKE 1.48 Nike
SBUX 1.137 Starbucks`, 'Consumer'),
  ...stk(`WMT 7.97 Walmart
COST 0.443 Costco
PG 2.34 Procter & Gamble
KO 4.3 Coca-Cola
PEP 1.367 PepsiCo`, 'Staples'),
  ...stk(`BRK-B 2.157 Berkshire Hathaway
JPM 2.72 JPMorgan Chase
V 1.92 Visa
MA 0.9 Mastercard
BAC 7.3 Bank of America
WFC 3.14 Wells Fargo
MS 1.59 Morgan Stanley
GS 0.3 Goldman Sachs
AXP 0.689 American Express
HSBC 3.44 HSBC`, 'Financials'),
  ...stk(`LLY 0.945 Eli Lilly
JNJ 2.41 Johnson & Johnson
ABBV 1.77 AbbVie
UNH 0.906 UnitedHealth
NVS 1.91 Novartis
MRK 2.48 Merck
NVO 4.44 Novo Nordisk
PFE 5.69 Pfizer
TMO 0.376 Thermo Fisher`, 'Health care'),
  ...stk(`XOM 4.22 ExxonMobil
CVX 2 Chevron
SHEL 2.88 Shell
COP 1.236 ConocoPhillips`, 'Energy'),
  ...stk(`GE 1.055 GE Aerospace
CAT 0.468 Caterpillar
RTX 1.34 RTX
BA 0.76 Boeing
LIN 0.467 Linde
NEE 2.08 NextEra Energy
UPS 0.848 UPS`, 'Industry'),
];
export const property = [
  ...stk(`WELL 0.67 Welltower
PLD 0.929 Prologis
AMT 0.468 American Tower
EQIX 0.098 Equinix
SPG 0.326 Simon Property
DLR 0.343 Digital Realty
O 0.914 Realty Income
PSA 0.1755 Public Storage
VMRK 0.777 Vivmark Residential
DHI 0.295 D.R. Horton
LEN 0.256 Lennar`, 'Listed property', 'property'),
  ...stk(`VNQ 0 Vanguard US Real Estate ETF
VNQI 0 Vanguard Global ex-US Real Estate ETF
ITB 0 iShares US Home Construction ETF`, 'Property funds', 'property'),
];

export const crypto = `BTC BTC-USD bitcoin Bitcoin
ETH ETH-USD ethereum Ethereum
XRP XRP-USD ripple XRP
BNB BNB-USD binancecoin BNB
SOL SOL-USD solana Solana
DOGE DOGE-USD dogecoin Dogecoin
TRX TRX-USD tron TRON
ADA ADA-USD cardano Cardano
HYPE HYPE32196-USD hyperliquid Hyperliquid
LINK LINK-USD chainlink Chainlink
BCH BCH-USD bitcoin-cash Bitcoin Cash
XLM XLM-USD stellar Stellar
SUI SUI20947-USD sui Sui
AVAX AVAX-USD avalanche-2 Avalanche
LTC LTC-USD litecoin Litecoin
HBAR HBAR-USD hedera-hashgraph Hedera
DOT DOT-USD polkadot Polkadot
UNI UNI7083-USD uniswap Uniswap
AAVE AAVE-USD aave Aave
NEAR NEAR-USD near NEAR Protocol`.split('\n').map(r => {
  const [sym, y, cg, ...n] = r.split(' ');
  return { id: sym.toLowerCase() + '-usd', y, sym, name: n.join(' '), cls: 'crypto', sec: 'Crypto', ccy: 'USD', cg, bn: sym + 'USDT' };
});

export const commodities = `gold GC=F Gold oz
silver SI=F Silver oz
platinum PL=F Platinum oz
copper HG=F Copper lb
brent BZ=F Brent crude bbl
wti CL=F WTI crude bbl
natgas NG=F Natural gas MMBtu
wheat ZW=F Wheat bu
corn ZC=F Corn bu
coffee KC=F Coffee lb
sugar SB=F Sugar lb`.split('\n').map(r => {
  const p = r.split(' ');
  return { id: p[0], y: p[1], sym: p[1].replace('=F', ''), name: p.slice(2, -1).join(' '), cls: 'commodity', sec: 'Commodities', ccy: 'USD', unit: p.at(-1) };
});

// Treasury yields; Yahoo quotes them in percent. `yr` is the maturity on the curve.
export const rates = [
  { id: 'us3m', y: '^IRX', sym: 'US3M', name: 'US 3-month bill yield', yr: 0.25 },
  { id: 'us5y', y: '^FVX', sym: 'US5Y', name: 'US 5-year yield', yr: 5 },
  { id: 'us10y', y: '^TNX', sym: 'US10Y', name: 'US 10-year yield', yr: 10 },
  { id: 'us30y', y: '^TYX', sym: 'US30Y', name: 'US 30-year yield', yr: 30 },
].map(r => ({ ...r, cls: 'rate', sec: 'Treasury yields', ccy: '%' }));

// `inv` marks pairs quoted as foreign currency per dollar.
export const fx = `EUR EURUSD=X Euro 0
GBP GBPUSD=X Pound sterling 0
JPY JPY=X Japanese yen 1
CNY CNY=X Chinese yuan 1
CHF CHF=X Swiss franc 1
CAD CAD=X Canadian dollar 1
AUD AUDUSD=X Australian dollar 0
INR INR=X Indian rupee 1
KRW KRW=X South Korean won 1
BRL BRL=X Brazilian real 1
MXN MXN=X Mexican peso 1
SGD SGD=X Singapore dollar 1
HKD HKD=X Hong Kong dollar 1`.split('\n').map(r => {
  const p = r.split(' '), c = p[0], inv = +p.at(-1);
  return { id: 'fx-' + c.toLowerCase(), y: p[1], sym: inv ? 'USD/' + c : c + '/USD', name: p.slice(2, -1).join(' '), cls: 'fx', sec: 'Currencies', ccy: inv ? c : 'USD', cur: c, inv };
});
export const other = [
  { id: 'dxy', y: 'DX-Y.NYB', sym: 'DXY', name: 'US dollar index', cls: 'fx', sec: 'Currencies', ccy: '' },
  { id: 'vix', y: '^VIX', sym: 'VIX', name: 'VIX volatility index', cls: 'gauge', sec: 'Gauges', ccy: '' },
];
export const universe = [...indices, ...stocks, ...crypto, ...property, ...commodities, ...rates, ...fx, ...other];
