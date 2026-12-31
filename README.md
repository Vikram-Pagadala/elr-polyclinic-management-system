# ELR Polyclinic · Care operations

Separate outpatient administrative sample workspace for ELR Polyclinic, Vijayawada. The interface pairs ELR’s red and indigo identity with a responsive clinic dashboard.

## Run locally

Requires Node.js 20+ for tests and Python 3 for the local static server.

```sh
npm test
npm run serve -- --bind 127.0.0.1
```

Visit http://localhost:8000. Choose **Fill account details**, then **Open sample workspace**. Use the **Guide** button for the walkthrough.

## Features

- Overview with date-range metrics, service and patient-journey charts.
- Appointment scheduling for dental care, general medicine, women & children, with provider/patient overlap and clinic hours validation.
- OPD queue with checked-in, consultation, completed, cancellation and no-show states.
- Anonymous patient directory and sample visit history.
- Administrative lab/referral request tracking.
- Illustrative consultation invoices, partial payment recording and balance validation.
- Follow-up scheduling and completion.
- Supply inventory with nonnegative stock and reorder thresholds.
- Workforce employee directory, leave requests, shifts and illustrative payroll calculation.
- CSV export; keyboard navigation; search; generic WhatsApp drafts; light, dark and system appearance.

## Scope

**Sample workspace, not the live ELR clinic system.** Browser-local sample records and illustrative calculations are intended for workflow review, not clinical documentation, booking confirmation, payment processing, secure authentication, actual care or real patient/employee data. The sample-access screen is not a security boundary. No backend, secrets, external API calls or real customer information are included. Generic WhatsApp drafts open only after a deliberate click; review and select the recipient yourself.

Source identity and clinic service structure: [ELR public website](https://elrpolycliniccom.vercel.app/). Public clinic hours are presented as planning bounds, not guaranteed doctor availability. Verify actual hours with the clinic.

See [DESIGN.md](DESIGN.md) and [GUIDE.md](GUIDE.md).

## Manual cash receipt

Open **Billing → Manual billing** to enter invoice number, date, billed-to name, payment method (Cash, UPI or Card), line descriptions, unit prices (INR) and quantities. Clinic contacts and address are prefilled and editable. Generate the branded A4 receipt and Print / Save as PDF. Amounts are calculated in integer paise. The manual editor is the primary Billing screen; expand Visit-linked invoice records to access the optional existing appointment ledger. Drafts are in memory only and separate from that ledger; no actual patient data should be used on the public sample. The official clinic wordmark, icon, and palette come from the public ELR website; no original invoice or patient details are included.

Patient phone, download and WhatsApp: the optional patient phone appears on the receipt; a valid number is required for WhatsApp controls. Direct downloadable A4 image-backed PDFs are built entirely in the browser. Share PDF via WhatsApp opens the supported OS file-share picker or downloads the file and opens the entered chat; Open patient WhatsApp opens only the selected recipient chat. The operator attaches/confirms the file and sends it in WhatsApp; no server or automatic delivery.
