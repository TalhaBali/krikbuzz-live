
import { Suspense } from 'react';
import MatchDashboard from './MatchDashboard';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

async function MatchPageContent({ params }: PageProps) {
  const { id } = await params;

  return <MatchDashboard matchId={id} />;
}

export default function MatchPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#080d19] text-white">
          Loading match...
        </main>
      }
    >
      <MatchPageContent params={params} />
    </Suspense>
  );
}
