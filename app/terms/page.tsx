import Policy from "../Policy";
export const metadata = { title: "Terms and Conditions | FinCreds" };
export default function Page() {
  return (
    <Policy
      title="Terms and Conditions"
      summary="These terms apply when you use the FinCreds website or mobile app. Please read them and the Privacy Policy before creating an account."
      sections={[
        [
          "What FinCreds provides",
          "The website explains the app, offers optional setup and shows available download links. Features can differ by device, version and availability. The mobile app helps you record expenses, track bills and review a credit plan.",
        ],
        [
          "Your account",
          "Use an email you control and only enter information you are authorised to use. Keep your sign-in details private. Contact us if you suspect someone else is using your account.",
        ],
        [
          "Scores and calculations",
          "FinCreds is a planning tool. It does not issue official credit scores, lend money, make lending decisions or file disputes. Scores come from details you enter or review. Check them against your original report. Calculations depend on the figures you provide and may omit fees or new charges.",
        ],
        [
          "Finny and your decisions",
          "Finny uses AI and can misunderstand questions or produce incorrect answers. Check amounts, dates and assumptions before accepting proposed changes. Guidance is educational and cannot guarantee a score increase, loan approval or a particular outcome. For personal financial advice, consult a qualified professional.",
        ],
        [
          "Payments and reminders",
          "Marking a bill paid only updates your record. Complete payments through your bank or lender and confirm receipt. Reminders may be delayed or unavailable because of device settings, permissions or service interruptions. Check due dates directly with your provider.",
        ],
        [
          "Responsible use",
          "Do not access another person’s account without permission, interfere with the service, bypass usage limits or submit unlawful content. We may restrict access to protect users or respond to misuse.",
        ],
        [
          "Availability and your rights",
          "Features may change or be unavailable during maintenance or third-party outages. Keep your own copies of important records. Nothing in these terms limits rights or remedies you have under applicable law.",
        ],
        [
          "Leaving FinCreds and updates",
          "You can stop using the service and request account deletion by email. Uninstalling the app does not delete your online account. We will publish changes to these terms on this page with a revised date.",
        ],
      ]}
    />
  );
}
