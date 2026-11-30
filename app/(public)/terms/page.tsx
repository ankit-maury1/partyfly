import PolicyPage from "@/components/public/policy-page";

export const metadata = { title: "Terms and Conditions | PartyFly" };

const termsAndConditions = `1. Booking
Submitting a booking form is a request, not a confirmed booking. PartyFly will confirm availability, scope, price and the booking in writing. Services are currently offered in Kolkata.

2. Payment
The current booking terms require half of the agreed amount at booking and the balance on the event day before decoration work begins. Payment arrangements and any applicable taxes or additional charges must be confirmed in the written quote. This website currently accepts booking requests only and does not process online payments.

3. Substitution
PartyFly may substitute materials if equipment failure or circumstances beyond its reasonable control prevent the agreed materials from being used. Any material change will be communicated to the customer.

4. Changing Dates
Every effort will be made to change the event date when requested. A rescheduling charge of 10% of the event value may apply; no date change is available within 48 hours of the event.

5. Cancellation
The current cancellation charges are 100% within 24 hours of the event and 50% when cancelled 48 to 72 hours before the event. Other cancellation windows are not specified in the current terms and must be confirmed in writing before payment. Refunds are processed within 2–14 days.

6. Liability for Damage
The customer is liable for loss or damage caused by guests to lights, props or other equipment supplied for the event.`;

const termsSupplement = `PartyFly Assistant uses AI to provide planning suggestions. AI-generated prices, designs and availability are indicative and are not an offer or booking confirmation. The final scope, price, schedule and any additional costs are confirmed by the PartyFly team.

Customers should disclose venue access restrictions and obtain any venue permissions needed for the agreed setup. Any specific space, electricity, installation, collection or teardown requirements must be agreed in the booking confirmation.

These terms are governed by the laws of India. Courts with jurisdiction in Kolkata, West Bengal will have jurisdiction, subject to applicable consumer rights.`;

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms and Conditions"
      field="terms"
      fallbackContent={termsAndConditions}
      supplementalContent={termsSupplement}
    />
  );
}
