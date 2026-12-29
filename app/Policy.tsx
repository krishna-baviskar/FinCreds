import Link from "next/link";
export default function Policy({
  title,
  summary,
  sections,
}: {
  title: string;
  summary: string;
  sections: string[][];
}) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10 text-slate-900 sm:py-16">
      <Link className="font-bold text-teal-900 underline" href="/login/welcome">
        FinCreds home
      </Link>
      <h1 className="mt-8 text-4xl font-bold tracking-tight">{title}</h1>
      <p className="mt-3 text-sm text-slate-600">
        Last updated 30 December 2026
      </p>
      <p className="mt-6 text-lg leading-8">{summary}</p>
      {sections.map(([heading, ...paragraphs]) => (
        <section key={heading} className="mt-8">
          <h2 className="text-xl font-semibold">{heading}</h2>
          {paragraphs.map((p) => (
            <p className="mt-3 leading-7" key={p}>
              {p}
            </p>
          ))}
        </section>
      ))}
      <h2 className="mt-8 text-xl font-semibold">Contact FinCreds</h2>
      <p className="mt-3 leading-7">
        For support, complaints, privacy questions or an account deletion
        request, email{" "}
        <a
          className="break-all underline text-teal-900"
          href="mailto:krishnabaviskar40@gmail.com"
        >
          krishnabaviskar40@gmail.com
        </a>
        . Use your account email so we can verify your request. Never send
        passwords, one-time codes, card numbers or credit reports.
      </p>
    </main>
  );
}
