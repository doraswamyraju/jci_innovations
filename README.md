# JCI Tirupati Innovations – Digital Ecosystem

Official digital portal for **JCI Tirupati Innovations** (Zone XXVI (26) • JCI India).

- **Production Domain:** `https://jcitirupatiinnovations.com` (`www.jcitirupatiinnovations.com`)
- **Legacy Redirect:** `https://innovations.sriddha.com` (301 redirect)
- **Companion Portal (JCI LEAD360):** `https://lead.jcitirupatiinnovations.com`
- **VPS Server IP:** `147.93.107.21` (Nginx Reverse Proxy + PM2)

---

## Core Platform Capabilities

- **4-Role Access Control & Workspace (`JayceeDashboard.jsx`)**: Workflows for Super Admin, Admin (Chapter President), Officers (Secretary, Treasurer, VPs, Directors), and Members.
- **4-Step Member Onboarding (`MemberOnboardingModal.jsx`)**: Google OAuth (`firebase/auth`) + Email login with chapter-locked onboarding (`JCI Tirupati Innovations`), Date of Birth & conditional Wedding Anniversary + Spouse Photo upload, **mandatory Aadhaar KYC copy upload**, Payment QR + Receipt/UTR verification, Business profile, and Offerings setup.
- **Admin Acceptance Queue & Complete Member Inspector**: Live VPS-synced queue displaying personal details, Aadhaar KYC preview, payment screenshot + UTR, spouse photo, business profile, and all submitted offerings before **Approve & Go Live**.
- **Member Documents & Resources Vault (`Member Documents` tab)**: Admin-only centralized vault to search, filter, preview, and download every member's uploaded Aadhaar copy, payment receipt, profile/spouse photos, product images, and business documents.
- **My Profile & Business Self-Service Editor**: Dedicated dashboard tab allowing members to update personal/family details, Aadhaar KYC, business details, and uploaded documents with instant VPS sync.
- **Dedicated Member Multi-Page Websites**: Public URLs at `/#profile/<id>`, `/#profile/<id>/products`, and `/#profile/<id>/products/<slug>` featuring Price vs. Enquiry button toggles, vCard download, and B2B referral tracking.
- **Super Admin Governance & Settings**: Dynamic Member Types & Inner Portfolios builder (`memberHierarchy.js`), customizable Chapter Payment QR / UPI / Fee config, and Referral Desk vs. Live Business Metrics toggle.
- **Content Protection**: Right-click, image dragging, and inspect shortcuts disabled globally for visitors and non-admin users, enabled exclusively for `Admin (President)` and `Super Admin`.

---

## Tech Stack

- **Frontend:** React 19, Vite, Lucide Icons, Canvas Confetti, Google Authentication (`firebase/auth`)
- **Backend & Storage Service:** Node.js microservice (`server/mailServer.js` on port `4050`, PM2 process `jci-mail`) storing shared state in `server/data/store.json` + SMTP transactional invite/approval emails (`/api/send-invite`, `/api/site-settings`, `/api/members`, `/api/member-types`, `/api/connects`).

---

## VPS Deployment & Operations (`/var/www/innovations`)

### Deploy Updates
```bash
cd /var/www/innovations && git pull origin main && npm run build
```

### Start / Restart Backend API (`jci-mail` on Port `4050`)
```bash
pm2 restart jci-mail || pm2 start server/mailServer.js --name jci-mail
pm2 save
curl -s https://jcitirupatiinnovations.com/api/health && echo ""
```

### Nginx Config (`/etc/nginx/sites-available/jcitirupatiinnovations.com`)
- Serves `/var/www/innovations/dist` with `Cache-Control: no-cache` on `index.html` and 1-year caching on hashed assets.
- Proxies `/api/` to `http://127.0.0.1:4050/api/` with `client_max_body_size 20M;`.
- SSL managed by Let's Encrypt Certbot (`certbot --nginx --redirect -d jcitirupatiinnovations.com -d www.jcitirupatiinnovations.com`).

### Firebase Console Requirement
- Ensure **`jcitirupatiinnovations.com`** and **`www.jcitirupatiinnovations.com`** are listed under **Firebase Console (`innovations-25dd2`) -> Authentication -> Settings -> Authorized domains** for Google Sign-In.
