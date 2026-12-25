# slimmerikz
Website voor Slimmerikz — zakelijke informatie, aanmelden en bijlesafspraken boeken.

## Starten

Open `index.html` rechtstreeks in een browser, of start een lokale server:

```bash
python3 -m http.server 4173
```

De website opent vervolgens op `http://localhost:4173`.

## Functies

- Zakelijke, responsive homepage
- Vakkeuze en beschikbare dag/tijd-stippen
- Keuze tussen middelbare school (niveau/vakken) en basisschool (groep/vakken)
- Leerlingverhaal, stockfoto's en een enkel lettertype
- Afspraakformulier met lokale bevestiging
- Beheer onderaan de pagina
- Lokale opslag voor demo-afspraken, -tijdstippen en -pincode

Voor productie is de huidige lokale opslag een frontend-demo. Voor echt private afspraken, beveiligde logins en gedeelde beschikbaarheid moet een backend worden toegevoegd, bijvoorbeeld Supabase.

## Publiceren op GitHub Pages

Het repository bevat een `CNAME`-bestand voor `slimmerikz.nl`. Na een push kan GitHub Pages worden ingeschakeld via **Settings → Pages → Deploy from a branch → main → / (root)**.

Bij Strato moeten daarna de domein-DNS-instellingen naar GitHub Pages worden ingesteld:

- Een `A`-record voor `@` naar elk van: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- Een `CNAME`-record voor `www` naar `ss-working.github.io`
