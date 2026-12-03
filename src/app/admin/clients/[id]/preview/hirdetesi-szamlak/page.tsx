import AdInvoicesPage from '@/components/pages/AdInvoicesPage';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdInvoicesPage previewId={id} />;
}
