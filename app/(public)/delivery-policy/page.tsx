import PolicyPage from "@/components/public/policy-page";

export const metadata = {
  title: "Service Delivery and Fulfillment Policy | PartyFly",
  description:
    "Service locations, setup coordination and fulfillment details for PartyFly event decorations.",
};

const deliveryPolicy = `Service area
PartyFly currently provides event decoration services within Kolkata. Services outside Kolkata are not currently offered.

Booking and fulfillment
Submitting a booking request does not reserve a date. The PartyFly team confirms service availability, event address, setup plan, arrival time, any prop collection or teardown arrangements, and the final quote with you before the booking is confirmed. These timings depend on the event and venue and are agreed individually in writing.

Venue and access
Provide an accurate event address and share relevant venue access rules, permissions and setup constraints before confirming. Any special space, electricity, installation or collection requirements must be agreed in the booking confirmation.

Payments
This website currently accepts booking requests only and has no online payment checkout. Payment amount, method and due dates are confirmed directly with you in the booking terms.`;

export default function DeliveryPolicyPage() {
  return (
    <PolicyPage
      title="Service Delivery and Fulfillment Policy"
      field="delivery"
      fallbackContent={deliveryPolicy}
    />
  );
}
