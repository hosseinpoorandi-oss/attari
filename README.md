# عطاری پسران حاج خلیل دست آویز — Haj Khalil Dastaviz & Sons

Windows desktop app: Electron, React, TypeScript, Vite, Tailwind CSS, Framer Motion, i18next. Persian (RTL) and English (LTR).

## Build the .exe on GitHub
1. Add your logo as `src/assets/logo-attari.png` (square PNG, 256×256 or larger; 512×512 recommended). Without it the app shows a leaf placeholder and the installer uses the default icon.
2. Create an empty GitHub repository and upload **the contents of this folder** (including the hidden `.github` folder):
   ```bash
   git init
   git add .
   git commit -m "Initial app"
   git branch -M main
   git remote add origin https://github.com/YOUR_NAME/YOUR_REPO.git
   git push -u origin main
   ```
3. Open **Actions → Build Windows EXE**. When it is green, download the **Attari-Dastaviz-Windows-Setup** artifact (a zip containing the installer).

The installer is not code-signed, so Windows SmartScreen shows a warning (**More info → Run anyway**).

After the first successful install, commit the generated `package-lock.json` (run `npm install` locally) and change `npm install` to `npm ci` in the workflow for repeatable builds.

## Run locally
Requires Node.js 22.
```bash
npm install
npm run dev     # development window
npm test        # logic tests
npm run dist    # installer in release/ (Windows)
```

## First run
The first launch offers **Sign Up / ثبت‌نام اولیه** to create the Admin. After that there is no registration: the Admin creates users under **Users** and chooses each operator's tabs. Then add tokens under **Basalam API**.

## ⚠️ Check the Basalam integration before real use
The app has not been run against a real Basalam account. All addresses are in `electron/core/basalam/endpoints.ts`:

| Marked `[seen]` in public material | Marked `[check]` (unconfirmed) |
|---|---|
| token URL, product by ID, vendor parcels, set-preparation | current user, vendor product list, customer orders, wallet balance, chats |

Also unconfirmed: the refresh-token request body (`client.ts`), the stock update body `{ stock }` (`service.ts`), and the response field names used by the tables (`Operations.tsx`). Test with a non-critical product and parcel first. Docs: https://developers.basalam.com

## Behaviour notes
- **Tabs** appear when a read token for them is saved and not rejected: Orders (`order-processing` or `customer.order.read`), Products (`vendor.product.read`), Parcels (`vendor.parcel.read`), Profile (`*.profile.read`), Wallet (`customer.wallet.read`), Chat (`customer.chat.read`).
- **Actions:** parcel confirmation needs `vendor.parcel.write`; stock update needs `vendor.product.write`. Other tabs are read-only.
- **Test connection** never writes. For most scopes it only proves Basalam accepts the token, and the card says so.
- **Online only:** checked every 15 seconds and before actions (cached up to 10 seconds).

## Security limits
- Tokens are encrypted with Electron `safeStorage` (Windows DPAPI) and are never sent back to the interface after saving.
- Data is stored **per Windows user on one PC** (`%APPDATA%\attari-dastaviz`). Another computer needs its own setup.
- Roles are enforced inside the app. Anyone with access to the same Windows account could tamper with its files or, with technical skill, decrypt tokens. For real separation, give operators a separate PC or a central server.
- There is no password recovery. Create a second Admin account as a backup. Deleting `users.json` restarts setup and wipes saved tokens.

## Structure
```
.github/workflows/build-exe.yml   CI build
electron/        main process, preload, auth, token vault, connectivity, Basalam API
shared/types.ts  types and the IPC contract
src/             React UI, translations, developer bio
scripts/         dev, main-process build, icon
tests/           logic tests
```
