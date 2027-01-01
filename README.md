# Beauty shop

A catalog site for makeup, bags, gift packs and accessories, in French, Arabic and English,
with prices in dirhams. Customers fill a bag and send it as a ready WhatsApp message. The
owner runs everything from a phone at `/admin`.

It is built to run on Cloudflare's free plan. The look and the reasons behind it are in
[docs/DESIGN.md](docs/DESIGN.md).

## Set up the shop

Sign in at `/admin` and open **Settings**. No code and no new deploy needed:

- **Shop name**
- **WhatsApp number**: `06 12 34 56 78` works, and so does a foreign number with `+`. Until it
  is saved, the bag tells customers that orders open soon.
- **Tagline and categories**, in each language

Then add your products, and delete the 12 samples. One language per product is enough:
customers see it wherever a translation is missing.

The rest of the text lives in `src/i18n`, one file per language: [fr.ts](src/i18n/fr.ts),
[ar.ts](src/i18n/ar.ts) and [en.ts](src/i18n/en.ts). Those changes need a new deploy.

## Run it on this computer

```bash
npm install
```

```bash
cp .dev.vars.example .dev.vars
```

```bash
npm run db:local
```

```bash
npm run dev
```

Open the address it prints. The admin page is at `/admin`, and its local password is in `.dev.vars`.
The server keeps running in the background; stop it with `npx astro dev stop`.

## Put it online

The database and photo storage already exist in the owner's Cloudflare account. Their IDs are
in [cloudflare.config.ts](cloudflare.config.ts).

The live shop is linked to this repository on GitHub. After changing the code, commit it and push
it to `main`:

```bash
git push
```

Cloudflare then builds and publishes the shop by itself. A green tick next to the commit on GitHub
means it is live. A red cross leads to the log of what went wrong, and the shop stays as it was.

Cloudflare's access key for this is called "beauty-shop-m build token". Don't delete it, or
publishing from GitHub stops.

Products, photos and settings saved at `/admin` appear at once, with no deploy.

### Passwords

GitHub never holds the passwords. To change the admin password, open the shop in
[Cloudflare's dashboard](https://dash.cloudflare.com/?to=/:account/workers-and-pages), go to
**Settings → Variables and Secrets**, edit `ADMIN_PASSWORD` and deploy. It works at once, and later
publishes keep it.

Put the same password in `.secrets` on your computer. Publishing with that file replaces the
password that is online. Keep the file private. Git already ignores it.

### Database changes

These go online from your own computer. Sign in there once:

```bash
npx cf auth login
```

After adding a file to `db/migrations`, update the live database before you push:

```bash
npm run db:online
```

### In another Cloudflare account

1. Run `npm run db:create`, and paste the ID it prints into `DATABASE_ID` in `cloudflare.config.ts`.
2. Run `npm run photos:create`, and paste that ID into `PHOTOS_ID`.
3. Run `npm run db:online`. Add `-- --samples` if you want the 12 sample products online too.
4. Create `.secrets` with two lines. Use a long password you use nowhere else, without a `$` in
   it. For the second value, run `openssl rand -hex 32` and paste the result.

   ```
   ADMIN_PASSWORD="your long password"
   SESSION_SECRET="the long random value"
   ```

5. Run `npm run deploy -- --secrets-file .secrets`. It prints the shop's address.
6. To publish from GitHub, open the shop in Cloudflare's dashboard and connect this repository under
   **Settings → Builds**. Don't import the repository as a new project: that makes a second shop
   without passwords. Use `npx cf build` as the build command and `npx cf deploy --prebuilt` as the
   deploy command. Turn preview builds off, because they would use the live products.

## Free limits

| | Free each day or in total |
|---|---|
| Page and photo requests | 100,000 a day |
| Database reads | 5 million rows a day |
| Photo views that Cloudflare has no copy of | 100,000 a day |
| Photo storage | 1 GB |

Going over the daily limits pauses that part of the shop until midnight UTC. It does not create
a bill on the free plan. Photos are shrunk before upload to a few hundred KB each, so 1 GB holds
about 3,000. When it is full, new uploads fail until you delete some products.

## Good to know

- `/` sends people to `/fr`, `/ar` or `/en`, based on their phone's language or their last choice.
  Share the address with the language in it to choose for them.
- Cloudflare keeps a copy of each page for about ten minutes, so visits cost almost nothing.
  Every change saved at `/admin` refreshes the copies.
- Orders are not stored. They exist only in the WhatsApp chat.
- Customers can edit the message before sending it, so check prices before you confirm.
- Prices in a bag are checked against the shop each time the bag opens.
- Five wrong passwords block sign-in from that connection for 15 minutes.
- A new password does not sign out devices that are already signed in. They stay signed in for up to
  seven days. To sign them all out, change `SESSION_SECRET` in the same place as the password.

## Checks

```bash
npm run check
```

```bash
npm test
```

```bash
npm run test:e2e
```

The last one builds the site and tests it in a real browser at six screen sizes. It needs
Playwright's browsers (`npx playwright install chromium firefox`). The tests keep their own
database, so they never touch the products you try out. Stop a running preview first with
`npx astro preview stop`.
