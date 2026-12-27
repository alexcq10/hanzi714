"""Writes daybook/data/hours.json: the days each exchange is shut or keeps short hours, this year and next.

    pip install exchange_calendars
    python daybook/tools/hours.py [outfile]

Dates come from the open-source exchange_calendars project. It does not yet have 2027 for Shanghai, Mumbai
and Singapore, so those are listed below from what each exchange or government published.
"""
import datetime as dt, json, pathlib, re, sys, warnings
import exchange_calendars as xc
import pandas as pd
warnings.filterwarnings("ignore")

CODES = dict(spx="XNYS", tsx="XTSE", ipc="XMEX", ibov="BVMF", ftse="XLON", dax="XFRA", cac="XPAR", smi="XSWX", mib="XMIL", ibex="XMAD",
             aex="XAMS", omx="XSTO", omxc="XCSE", athex="ASEX", bist="XIST", ta125="XTAE", top40="XJSE", nifty="XBOM", klci="XKLS", sti="XSES",
             jci="XIDX", hsi="XHKG", sse="XSHG", taiex="XTAI", kospi="XKRX", nikkei="XTKS", asx="XASX", nzx="XNZE")

def span(a, b, name):
    return {d.date().isoformat(): name for d in pd.bdate_range(a, b)}

BY_HAND = {
    # Shanghai Stock Exchange notice of 23 December 2026: sse.com.cn/disclosure/announcement/general/c/c_20261223_10841920.shtml
    "sse": (2027, {**span("2027-01-01", "2027-01-01", "New Year's Day"), **span("2027-02-05", "2027-02-13", "Spring Festival"), **span("2027-04-05", "2027-04-05", "Qingming Festival"),
                   **span("2027-05-03", "2027-05-05", "Labour Day"), **span("2027-06-09", "2027-06-09", "Dragon Boat Festival"), **span("2027-09-15", "2027-09-15", "Mid-Autumn Festival"),
                   **span("2027-10-01", "2027-10-07", "National Day")}, {}),
    # National Stock Exchange of India, circular CMTR/78111. The one-hour Diwali session on 29 October is not shown.
    "nifty": (2027, {"2027-01-26": "Republic Day", "2027-03-10": "Eid", "2027-03-22": "Holi", "2027-03-26": "Good Friday", "2027-04-14": "Ambedkar Jayanti", "2027-04-15": "Ram Navami",
                     "2027-04-19": "Mahavir Jayanti", "2027-05-17": "Bakri Eid", "2027-06-16": "Muharram", "2027-10-29": "Diwali"}, {}),
    # Singapore Ministry of Manpower, 18 June 2026. Trading stops at noon on the eves.
    "sti": (2027, {"2027-01-01": "New Year's Day", "2027-02-08": "Chinese New Year", "2027-03-10": "Hari Raya Puasa", "2027-03-26": "Good Friday", "2027-05-17": "Hari Raya Haji", "2027-05-20": "Vesak Day",
                   "2027-08-09": "National Day", "2027-10-28": "Deepavali"}, {"2027-02-05": 12, "2027-12-24": 12, "2027-12-31": 12}),
}

PLAIN = {"Vespera Natal": "Christmas Eve", "Natal": "Christmas", "Ano Novo": "New Year's Eve", "Dia da Confraternizacao Universal": "New Year's Day", "Carnaval Segunda": "Carnival", "Carnaval Terca": "Carnival", "Dia Trabalho": "Labour Day",
         "Dia dos Finados": "All Souls' Day", "Nossa Senhora de Aparecida": "Our Lady of Aparecida", "Proclamacao da Republica": "Republic Day", "Independencia": "Independence Day",
         "Dia Nacional de Zumbi e da Consciencia Negra": "Black Awareness Day", "Hong Kong Special Region Establishment Day": "Establishment Day", "Market Holiday": "",
         "July 4th": "Independence Day", "Queen's Birthday": "King's Birthday", "Kings's Birthday": "King's Birthday", "Dr. Martin Luther King Jr. Day": "Martin Luther King Jr. Day",
         "Juneteenth National Independence Day": "Juneteenth", "President's Day": "Presidents' Day", "Seollal": "Lunar New Year"}

def tidy(name):
    name = re.sub(r"\s*\(.*?\)|^Weekend |,? [Oo]bserved$", "", name or "").strip()
    return PLAIN.get(name, name)

def hour(t, tz):
    t = t.tz_convert(tz)
    return round(t.hour + t.minute / 60, 2)

def one(code, first, last):
    for end in (last, last.replace(year=last.year - 1)):
        try:
            c = xc.get_calendar(code, start=first.isoformat(), end=end.isoformat())
            break
        except Exception as e:
            err = e
    else:
        raise err
    names = {}
    try:
        names = {d.date().isoformat(): n for d, n in c.regular_holidays.holidays(first.isoformat(), end.isoformat(), return_name=True).items()}
    except Exception:
        pass
    open_days = {d.date().isoformat() for d in c.sessions}
    shut = {}
    for d in pd.bdate_range(first, end):
        k = d.date().isoformat()
        if k not in open_days:
            shut[k] = tidy(names.get(k))
    rows = [(d.date().isoformat(), hour(o, c.tz), hour(e, c.tz)) for d, o, e in zip(c.schedule.index, c.schedule["open"], c.schedule["close"])]
    usual = [max(set(v), key=v.count) for v in ([r[1] for r in rows], [r[2] for r in rows])]
    part = {k: [o, e] for k, o, e in rows if o - usual[0] > .1 or usual[1] - e > .1}
    return end, shut, part, usual

def main():
    year = dt.date.today().year
    first, last = dt.date(year, 1, 1), dt.date(year + 1, 12, 31)
    out = {}
    for k, code in CODES.items():
        end, shut, part, usual = one(code, first, last)
        if k in BY_HAND and end.year < BY_HAND[k][0]:
            y, s, p = BY_HAND[k]
            shut.update(s); part.update({d: [usual[0], h] for d, h in p.items()}); end = dt.date(y, 12, 31)
        out[k] = dict(until=end.isoformat(), shut=dict(sorted(shut.items())), part=dict(sorted(part.items())))
        if not 3 <= len(shut) <= 60:
            sys.exit(f"{k}: {len(shut)} closed days looks wrong")
    path = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).parent.parent / "data" / "hours.json")
    path.write_text("{\n" + ",\n".join(json.dumps(k) + ": " + json.dumps(v, ensure_ascii=False, separators=(",", ":")) for k, v in out.items()) + "\n}\n")
    print(f"{len(out)} exchanges, {sum(len(v['shut']) for v in out.values())} closed days, {sum(len(v['part']) for v in out.values())} short days")

main()
