import Policy from "../Policy";
export const metadata = { title: "Privacy Policy | FinCreds" };
export default function Page() {
  return (
    <Policy
      title="Privacy Policy"
      summary="This policy covers the FinCreds website and mobile app. You can read the website and use the card calculator without creating an account."
      sections={[
        [
          "Browsing and signing in",
          "The calculator works in your browser. Its amounts are not sent to FinCreds. Vercel hosts the website and backend. Requests can include an IP address, browser information, requested page and time. Technical logs help diagnose errors and limit abuse.",
          "Supabase handles account authentication and stores account data. We use your email to sign you in and support account recovery. Session cookies keep you signed in on the website. The app stores sign-in information on your device.",
        ],
        [
          "Optional setup",
          "You can skip the questions before download. If you save answers, they are associated with your account. They can include your preferred name, financial goals, reported score, income, spending, savings, debts and due dates. You can review your answers on the download page.",
        ],
        [
          "Records on your device",
          "The app uses your entries to show spending, bills, payment history and credit plans. Credit plan records are stored on your device. The PDF score importer reads the first page on your device so you can review the result before saving. FinCreds does not automatically request a report from a credit bureau.",
          "If you allow SMS scanning on Android, the app can read messages to identify transactions. Notification permissions let the app display reminders. People who can see your lock screen may see them. You can change these permissions in your device settings.",
        ],
        [
          "When you use Finny",
          "When you send a message, the app sends the message and current date to our backend. In the updated app, turning on Personalize Finny also shares recent conversation, credit entries, monthly planning figures, spending totals and category names. This optional choice is remembered for your account on this device. The backend uses OpenRouter and its model providers or Google Gemini to generate a response. Requests may be processed outside India. Provider policies and retention practices can vary.",
          "AI explanations and reminders may also use the selected topic and goal. Do not put passwords, identity numbers or full account details in messages. Turn off Personalize Finny in chat settings to stop including that additional information in future messages. This does not recall earlier requests.",
        ],
        [
          "Storage and deletion",
          "Saved account details and setup answers can persist after sign-out. Local records can remain on the device. Clearing app storage may permanently erase local records and does not close your online account.",
          "To request access, correction, withdrawal of consent or deletion, contact us below. We may need to verify account ownership. Deletion of online records does not clear copies on your device. Some records may remain in backups or where needed for security or legal obligations.",
        ],
        [
          "Policy changes",
          "We will post revisions here with an updated date. Review this page before enabling new features or sharing additional information.",
        ],
      ]}
    />
  );
}
