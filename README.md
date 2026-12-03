# My web design portfolio

```
portfolio/
├── index.html            ← your portfolio (the page you send to clients)
├── restaurant/index.html ← sample 1: café QR menu
├── salon/index.html      ← sample 2: salon booking
└── shop/index.html       ← sample 3: Instagram shop with cart
```

## 1. Put your info in (10 min)
Open each file in VS Code and search for `EDIT`:
- `index.html`: `MY_WHATSAPP`, `MY_NAME`, `PRICES`. Also replace every "Your Name", the Instagram link and the email.
- Each sample: replace "Your Name" in the footer. Keep `WHATSAPP` as your own number for now so you can test the orders.

WhatsApp number format: `961` + number with no `+`, no spaces and no leading 0. Example: 70 123 456 → `96170123456`.

## 2. Test locally
Open `index.html` in Chrome. Press F12, then Ctrl+Shift+M to see it as a phone.

## 3. Put it online for free (GitHub Pages)
1. Create a GitHub account → **New repository** → name it `portfolio` → Public → Create.
2. Click **uploading an existing file** and drag in the *contents* of this folder (index.html + the 3 folders). Commit.
3. Go to **Settings → Pages**, set Source to "Deploy from a branch", choose Branch `main` / `root`, and Save.
4. After about 1 minute your site is live at `https://YOUR-USERNAME.github.io/portfolio/`

## 4. Make a QR code for the restaurant demo
Use any free QR generator with the link `https://YOUR-USERNAME.github.io/portfolio/restaurant/`. Print it or show it on your phone when you pitch a café.

## 5. Turn a sample into a real client site
Copy the sample folder and change only the EDIT section (name, menu or services, prices, hours, number) and the colors in `:root`. Swap the emojis for real photos when the client sends them.
