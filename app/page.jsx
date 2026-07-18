import AssessmentRunner from "../components/AssessmentRunner";

// F-01 stays at the root URL since it's the public, no-login lead magnet.
// Every other assessment lives at /assessment/[slug] and needs no page
// file of its own — see components/AssessmentRunner.jsx.
export default function Home() {
  return <AssessmentRunner slug="F-01" />;
}
