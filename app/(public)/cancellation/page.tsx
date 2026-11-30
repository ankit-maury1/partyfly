import PolicyPage from "@/components/public/policy-page";

export const metadata = { title: "Cancellation and Refund Policy | PartyFly" };

const cancellationPolicy = `Current cancellation charges
- Cancellation within 24 hours of the event: 100% cancellation charge.
- Cancellation 48 to 72 hours before the event: 50% cancellation charge.

Rescheduling
Date changes may incur a charge of 10% of the event value. A date change is not available within 48 hours of the event.

Refund timing
Refunds are processed within 2–14 days.

The current terms do not specify a cancellation charge for the 24-to-48-hour window or cancellations more than 72 hours before the event. Before making a payment, request written confirmation of the applicable charge and refundable amount for your booking.`;

export default function CancellationPage() {
  return (
    <PolicyPage
      title="Cancellation and Refund Policy"
      field="cancellation"
      fallbackContent={cancellationPolicy}
    />
  );
}
