# Huggybear TCG

Static GitHub Pages site for [huggybeartcg.com](https://huggybeartcg.com).

## Pages

- `index.html` — shop, live, and sell overview
- `sell.html` — bulk rates, payout calculator, collection CSV estimator, and offer form

## Update buy rates

Edit the `BUY_RATES` object in `js/config.js`. Tables, the calculator, and the CSV estimator all read from that one object.

## Optional automatic email

The offer form works on GitHub Pages with no backend: it creates an `HBG-YYYYMMDD-XXXX` reference, then lets the seller copy a summary or open a pre-filled email to `hello@huggybeartcg.com`.

To deliver submissions automatically, paste a Formspree form URL into `FORMSPREE_ENDPOINT` in `js/config.js`.

## Local preview

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/`.
