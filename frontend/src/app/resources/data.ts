export type Area = {
  key: string; title: string; existing: string; second: string;
  endpoints: readonly [string, string];
  reference: "vehicles" | "branches" | "reviews";
  referenceTitle: string; referenceDescription: string;
  guide: readonly { title: string; text: string }[];
};

export const areas = {
  fleet: {
    key: "fleet", title: "Fleet & reservations", existing: "/fleet", second: "/dashboard",
    endpoints: ["vehicles", "reservations"], reference: "vehicles",
    referenceTitle: "Fleet availability & daily rates", referenceDescription: "Use these public rates to plan a rental. Confirm availability and final pricing in the live fleet before booking.",
    guide: [
      { title: "Choose your vehicle", text: "Browse the collection, compare categories and daily rates, and select an available vehicle." },
      { title: "Plan the dates", text: "Choose a start date no earlier than today and an end date after it. The service calculates the rental duration and total price." },
      { title: "Manage a booking", text: "Sign in to create a reservation or view existing bookings. Vehicle availability may change while you browse." },
    ],
  },
  operations: {
    key: "operations", title: "Branches & maintenance", existing: "/admin/branches", second: "/admin/maintenance",
    endpoints: ["branches", "maintenance"], reference: "branches",
    referenceTitle: "Pickup branch directory", referenceDescription: "Browse public branch locations before planning a vehicle pickup or service visit.",
    guide: [
      { title: "Choose a pickup branch", text: "Check the public branch directory for locations and active status before coordinating a pickup." },
      { title: "Report a vehicle issue", text: "Staff can open a maintenance record against an available vehicle and active branch. The vehicle is then marked as in maintenance." },
      { title: "Complete the service", text: "When maintenance is completed, the vehicle becomes available again if the operation succeeds. The operations dashboard refreshes its records periodically." },
    ],
  },
  accounts: {
    key: "accounts", title: "Customers & licenses", existing: "/admin/customers", second: "/admin/licenses",
    endpoints: ["customers", "licenses"], reference: "branches",
    referenceTitle: "Customer service locations", referenceDescription: "Find a public branch to contact about customer records or driving-license review. Private license details are never cached here.",
    guide: [
      { title: "Maintain a profile", text: "Staff maintain the customer record and can view reservation history for the associated account." },
      { title: "Register a license", text: "A driving-license reference and expiry date are recorded against the customer. The record starts pending review." },
      { title: "Review the license", text: "An administrator can approve or reject the record. A change advances its revision and is surfaced by long polling." },
    ],
  },
  billing: {
    key: "billing", title: "Payments & invoices", existing: "/admin/payments", second: "/dashboard",
    endpoints: ["payments", "invoices"], reference: "vehicles",
    referenceTitle: "Rental rate reference", referenceDescription: "Compare public EGP daily rental rates before making a reservation. These are not invoices or proof of payment.",
    guide: [
      { title: "Review the rental total", text: "The reservation service calculates the booking total from the daily rate and rental duration." },
      { title: "Confirm a simulated payment", text: "The application uses a simulated payment workflow rather than processing real payments. Administrators can confirm pending payments." },
      { title: "Invoice issuance", text: "Payment confirmation sends a signed event to the invoice service. Check the resulting invoice record and payment status in the administration screen." },
    ],
  },
  handover: {
    key: "handover", title: "Contracts & inspections", existing: "/admin/rental-contracts", second: "/admin/inspections",
    endpoints: ["rental-contracts", "inspections"], reference: "branches",
    referenceTitle: "Pickup & return locations", referenceDescription: "Check current public branch locations when coordinating vehicle handover. Contact the team to confirm your specific collection or return arrangements.",
    guide: [
      { title: "Issue the rental contract", text: "Staff issue a contract for an eligible paid reservation and activate it before pickup." },
      { title: "Inspect before pickup", text: "Record vehicle condition, mileage and any relevant notes before the customer leaves with the car." },
      { title: "Inspect on return", text: "Record return condition and mileage, then complete the contract through the rental operations screen. The contract SSE stream signals changes." },
    ],
  },
  concierge: {
    key: "concierge", title: "Support & notifications", existing: "/support", second: "/notifications",
    endpoints: ["support-tickets", "notifications"], reference: "branches",
    referenceTitle: "Concierge location directory", referenceDescription: "Use public branch information to identify the relevant location before opening a support ticket. No ticket content or notification records are cached.",
    guide: [
      { title: "Create a support request", text: "Sign in and open a ticket with a subject, message and optional booking reference." },
      { title: "Continue the conversation", text: "The support desk can reply to the ticket. Authorized participants can join its live socket room." },
      { title: "Read notifications", text: "Check your personal notification inbox for ticket creation and reply alerts, then mark them as read." },
    ],
  },
  insights: {
    key: "insights", title: "Reviews & analytics", existing: "/reviews", second: "/admin",
    endpoints: ["reviews", "analytics"], reference: "reviews",
    referenceTitle: "Guest rating snapshot", referenceDescription: "Explore the aggregate of public rental reviews. The figures are refreshed periodically and can differ from live administrative analytics.",
    guide: [
      { title: "Share your experience", text: "Use an eligible reservation to submit a vehicle rating from one to five and a comment." },
      { title: "Browse guest reviews", text: "The public review feed shows vehicle ratings and comments without exposing the associated customer or reservation identifier." },
      { title: "Review business performance", text: "Administrators can refresh an analytics snapshot that summarizes booking, fleet, payment and review activity. Server-sent events signal new snapshots." },
    ],
  },
} satisfies Record<string, Area>;
