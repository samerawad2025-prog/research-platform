import AdminReview from '../../../../components/admin/AdminReview'
export default async function Page({ params }) {
  const { id } = await params
  // Keyed, so moving from one submission to the next starts from a clean screen.
  return <AdminReview key={id} paperId={id} knowledgeEnabled={process.env.RESEARCH_KNOWLEDGE === 'enabled'} />
}
