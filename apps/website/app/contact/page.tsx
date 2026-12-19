import Navbar from '@/components/public/Navbar'
import Footer from '@/components/public/Footer'
import ContactClient from './ContactClient'

export const metadata = {
  title: 'Contact',
  description:
    'Get in touch with NexTrium. Tell us what you are building and we will respond within two business days.',
}

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { subject } = await searchParams
  return (
    <>
      <Navbar />
      <ContactClient initialSubject={subject} />
      <Footer />
    </>
  )
}
