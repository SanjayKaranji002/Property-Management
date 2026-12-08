# Demo sign-in accounts (prototype)

Each person has their own login. Open the sign-in page for the role, enter the email and password, and type the captcha.

Sign-in pages: `/signin/admin`, `/signin/manager`, `/signin/broker`, `/signin/finance`, `/signin/landlord`, `/signin/tenant`
(for example https://property-management-cwg9.vercel.app/signin/landlord). Opening `/` while signed out shows the Administrator page; the role buttons switch between them.

| Role | Name | Email | Password |
|---|---|---|---|
| Administrator | Admin | admin@company.ae | Admin@2026 |
| Property Manager | Fatima (all properties) | fatima@company.ae | Fatima@2026 |
| Property Manager | Khalid Saeed (selected properties) | khalid.s@company.ae | Khalid@2026 |
| Broker | Yousef Karim | yousef@brokerage.ae | Yousef@2026 |
| Broker | Nadia Brokers LLC | nadia@nadiabrokers.ae | Nadia@2026 |
| Finance | Leena Das | finance@company.ae | Leena@2026 |
| Landlord | Ahmed Al Mansoori | ahmed.m@example.ae | Ahmed@2026 |
| Landlord | Priya Raman | priya.r@example.com | Priya@2026 |
| Tenant | Omar Haddad | omar.h@example.com | Omar@2026 |
| Tenant | Rahul Mehta | rahul.m@example.com | Rahul@2026 |

The Administrator can add more logins in **Credentials → Add new user**, and reset passwords or disable accounts there.

## Prototype notes
- These are test values for the demo build only. Change them before any real use.
- In this prototype, accounts and passwords are kept in the browser (localStorage), so a login added on one computer does not exist on another, and clearing site data restores the list above.
- The captcha is drawn in the browser. In the real system, sign-in, password hashing and the captcha check (e.g. Google reCAPTCHA or Cloudflare Turnstile) happen on the server.
