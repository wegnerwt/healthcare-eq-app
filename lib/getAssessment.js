import { supabase } from "./supabase";

/**
 * Loads an assessment definition (title, sections, questions) from Supabase
 * by its slug (e.g. "F-01"). This replaces hardcoded `sections` arrays in
 * page components — any assessment can be rendered by the same UI as long
 * as it exists in the assessments / assessment_sections / assessment_questions
 * tables.
 */
export async function getAssessmentBySlug(slug) {
  const { data: assessment, error: assessmentError } = await supabase
    .from("assessments")
    .select("id, slug, title, category, is_free, framework_citation")
    .eq("slug", slug)
    .single();

  if (assessmentError || !assessment) {
    throw new Error(
      assessmentError?.message || `Assessment "${slug}" was not found.`
    );
  }

  const { data: sections, error: sectionsError } = await supabase
    .from("assessment_sections")
    .select("id, title, description, sort_order, module_slug")
    .eq("assessment_id", assessment.id)
    .order("sort_order", { ascending: true });

  if (sectionsError) {
    throw new Error(sectionsError.message);
  }

  const sectionIds = sections.map((section) => section.id);

  const { data: questions, error: questionsError } = await supabase
    .from("assessment_questions")
    .select("id, section_id, prompt, reverse, sort_order")
    .in(
      "section_id",
      sectionIds.length ? sectionIds : ["00000000-0000-0000-0000-000000000000"]
    )
    .order("sort_order", { ascending: true });

  if (questionsError) {
    throw new Error(questionsError.message);
  }

  const sectionsWithQuestions = sections.map((section) => ({
    id: section.id,
    title: section.title,
    description: section.description,
    moduleSlug: section.module_slug,
    questions: questions
      .filter((question) => question.section_id === section.id)
      .map((question) => ({
        id: question.id,
        reverse: question.reverse,
        prompt: question.prompt,
      })),
  }));

  return {
    id: assessment.id,
    slug: assessment.slug,
    title: assessment.title,
    category: assessment.category,
    isFree: assessment.is_free,
    frameworkCitation: assessment.framework_citation,
    sections: sectionsWithQuestions,
  };
}
