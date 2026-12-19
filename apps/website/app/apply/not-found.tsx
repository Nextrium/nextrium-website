import StatusErrorPage from '@/components/shared/StatusErrorPage'

export default function OpportunityNotFoundPage() {
  return (
    <StatusErrorPage
      code="404"
      eyebrow="Opportunities"
      headlineLead="This opportunity is"
      headlineAccent="currently unavailable."
      description="This listing may have been unpublished, closed, or paused while our team updates the scope and timeline. Explore other open opportunities below or check back later."
      primaryAction={{ href: '/apply', label: 'View open opportunities' }}
      secondaryActions={[
        { href: '/careers', label: 'Explore careers' },
        { href: '/', label: 'Back to homepage' },
      ]}
    />
  )
}
