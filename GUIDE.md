# Walkthrough

1. At the landing screen, click **Fill account details** and then **Open sample workspace**. Never use real patient data.
2. The first-visit guide opens automatically; use the **Guide** button in the top bar to replay it.
3. In **Overview**, select the date range and click **Apply dates**. The **Download appointments CSV** control exports only the filtered sample appointments.
4. Click **Appointments** in the left/sidebar or bottom navigation. Select a sample patient, clinic service, matching provider, date, start time and duration. Click **Create appointment**.
5. Click **OPD queue**. Choose **Checked in**, **In consultation**, then **Completed** on a visit card. Scheduled visits may instead be cancelled or marked no-show.
6. Click **Patients** to see anonymised sample visit history. Click **Labs & referrals** to open request tracking and **Advance status** to progress requests without any actual clinical transmission.
7. In **Billing**, use **Manual billing** to enter billed-to name, invoice number, date, payment method (Cash, UPI or Card), line descriptions, prices in INR and quantities. The clinic contact numbers and address are prefilled from the approved ELR receipt template and remain editable. Select **+ Add line item** as needed. Amounts and total calculate automatically. Click **Generate receipt**, then **Print / Save as PDF** to print just the branded A4 receipt; in the print dialog choose Save as PDF and disable browser headers/footers. The payment method is printed; Cash displays Cash Receipt, while UPI and Card display Payment Receipt. Editing invalidates the preview; generate again. Clear fields restores the clinic contact defaults but clears the customer and payment fields. Manual receipt inputs are temporary and are not stored or sent anywhere. Do not use actual patient data in this public sample. The main Billing screen only shows manual receipt entry. Expand **Visit-linked invoice records** below to access the optional separate appointment-linked ledger and existing payments.
8. In **Follow-ups**, choose a completed consultation and date, then **Add follow-up**. Mark completion explicitly.
9. Open **Inventory** to create and adjust supplies; thresholds calculate automatically.
10. Choose **Staff & payroll** in navigation and again in its card to open employee, leave, shifts and illustrative salary drafts.
11. In **Settings**, choose a generic WhatsApp draft; never add patient or staff information. To reset clinic records, click **Reset clinic sample records** and confirm. Staff sample state is separate.
12. Top-right **System / Light / Dark** toggles appearance. **Ctrl/Cmd+K** opens screen search. **Sign out** closes the sample session without deleting local records.

## Reports & exports
Open **Reports & exports**, select Appointments, Billing, Labs & referrals or Follow-ups, choose the inclusive date range (optional), status or search; select **Apply filters**. **Reset filters** restores all sample records in the first report. **Download CSV** and **Print / Save as PDF** use the displayed matching report only. Invoice amounts are integer INR paise in CSV, displayed as ₹; billing dates are the invoice visit date, not payment dates. Existing appointment snapshot CSV is unchanged. No real records should be entered.
