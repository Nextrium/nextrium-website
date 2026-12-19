import StatusErrorPage from '@/components/shared/StatusErrorPage'

export default function GlobalNotFoundPage() {
  return (
    <StatusErrorPage
      code="404"
      eyebrow="Page not found"
      headlineLead="This page is"
      headlineAccent="not available."
      description="The link you opened may be outdated, unpublished, or moved. Use the links below to browse open opportunities or return to the homepage."
      primaryAction={{ href: '/', label: 'Back to homepage' }}
      secondaryActions={[
        { href: '/apply', label: 'View open opportunities' },
        { href: '/careers', label: 'Explore careers' },
      ]}
    />
  )
}
