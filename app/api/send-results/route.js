import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request) {
  try {
    const body = await request.json();

    const {
      name,
      email,
      organization,
      role,
      overallScore,
      maturity,
      sectionScores,
      executiveSummary,
    } = body;

    const displayName = name || "there";

    if (email) {
      await resend.emails.send({
        from: "Healthcare IT EQ <results@hciteq.com>",
        to: email,
        subject: "Your Healthcare IT EQ Assessment Results",
        html: `
          <h2>${displayName}, your results are in.</h2>
          <p>Thank you for completing the Healthcare IT EQ Assessment.</p>
          <h3>Overall Score: ${overallScore}/100</h3>
          <p><strong>${maturity}</strong></p>
          <p>${executiveSummary}</p>
          <h3>Domain Scores</h3>
          <ul>
            ${sectionScores
              .map((s) => `<li>${s.title}: ${s.score100}/100 — ${s.maturity}</li>`)
              .join("")}
          </ul>
          <p>This assessment is intended to identify organizational conditions that influence execution readiness, leadership alignment, and transformation success.</p>
        `,
      });
    }

    await resend.emails.send({
      from: "Healthcare IT EQ <results@hciteq.com>",
      to: process.env.ADMIN_EMAIL,
      subject: "New Healthcare IT EQ Assessment Submitted",
      html: `
        <h2>New Assessment Submitted</h2>
        <p><strong>Name:</strong> ${name || "Anonymous"}</p>
        <p><strong>Email:</strong> ${email || "Not provided"}</p>
        <p><strong>Organization:</strong> ${organization || "Not provided"}</p>
        <p><strong>Role:</strong> ${role || "Not provided"}</p>
        <p><strong>Overall Score:</strong> ${overallScore}/100</p>
        <p><strong>Maturity:</strong> ${maturity}</p>
        <h3>Domain Scores</h3>
        <ul>
          ${sectionScores
            .map((s) => `<li>${s.title}: ${s.score100}/100 — ${s.maturity}</li>`)
            .join("")}
        </ul>
      `,
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Email error:", error);
    return Response.json({ success: false, error }, { status: 500 });
  }
}