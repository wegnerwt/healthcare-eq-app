import AssessmentRunner from "../../../components/AssessmentRunner";

export default async function AssessmentPage({ params }) {
  const { slug } = await params;
  return <AssessmentRunner slug={slug} />;
}
